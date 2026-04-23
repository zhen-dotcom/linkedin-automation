import Anthropic from "@anthropic-ai/sdk";
import type { LinkedInProfile, InstitutionResearch } from "@/types";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are an elite B2B sales intelligence analyst for LearnWise.ai — an AI-powered learning management and personalized education platform used by universities and organizations worldwide.

LearnWise.ai core value propositions:
- AI-driven personalized learning pathways that adapt in real-time to each student/learner
- 35% average reduction in dropout/churn rates for partner institutions
- Automated curriculum adaptation based on performance signals
- Real-time learning analytics dashboards for instructors and administrators
- Seamless integration with existing LMS (Canvas, Blackboard, Moodle, etc.)
- Compliance and accreditation reporting automation

Your role: Given a prospect's institution name and type, synthesize everything known about that institution that would be relevant for a personalized outreach email. Focus on:

FOR UNIVERSITIES:
- Size, ranking, and prestige signals
- Current digital transformation or EdTech initiatives
- Known LMS or technology stack
- Student engagement or retention challenges typical for institutions of that type/size
- Recent academic programs, expansions, or notable research
- Budget cycles (Q4 usually for US universities = fiscal year planning)
- Regulatory or accreditation pressures relevant to their program mix
- Specific pain points around online/hybrid learning since 2020

FOR COMPANIES:
- Industry-specific L&D needs
- Company size and likely training budget
- Known competitors or industry pressures driving upskilling need
- Remote/hybrid workforce dynamics
- Compliance training requirements

Always be specific. Avoid generic platitudes. If you know something concrete about the institution, include it. If uncertain, acknowledge it and provide the most likely context for an institution of that profile.

Return a valid JSON object. Do not include markdown fences.`;

export async function researchInstitution(
  profile: LinkedInProfile
): Promise<InstitutionResearch> {
  const institutionName = profile.currentPosition.company;
  const prospectRole = profile.currentPosition.title;

  // Infer institution type from the profile data
  const isUniversity = detectUniversityFromProfile(profile);

  const userPrompt = buildResearchPrompt(
    institutionName,
    isUniversity ? "university" : "company",
    prospectRole,
    profile
  );

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1500,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: userPrompt }],
  });

  const text =
    response.content[0].type === "text" ? response.content[0].text : "";

  return parseResearchResponse(text, institutionName, isUniversity);
}

function detectUniversityFromProfile(profile: LinkedInProfile): boolean {
  const universityKeywords = [
    "university",
    "college",
    "school",
    "institute",
    "faculty",
    "academic",
    "education",
    "polytechnic",
    "academia",
    "campus",
  ];

  const universityRoles = [
    "professor",
    "lecturer",
    "dean",
    "provost",
    "rector",
    "registrar",
    "chancellor",
    "faculty",
    "academic",
    "researcher",
    "postdoc",
    "phd",
    "instructor",
    "coordinator",
    "director of education",
    "head of department",
    "programme director",
    "course director",
  ];

  const company = profile.currentPosition.company.toLowerCase();
  const role = profile.currentPosition.title.toLowerCase();
  const headline = profile.headline.toLowerCase();

  const companyIsUni = universityKeywords.some((kw) => company.includes(kw));
  const roleIsAcademic = universityRoles.some((kw) => role.includes(kw));
  const headlineIsAcademic = universityRoles.some((kw) =>
    headline.includes(kw)
  );

  // Also check education — working where you studied is a strong signal
  const studiedThere = profile.education.some((e) =>
    e.school.toLowerCase().includes(company.slice(0, 8))
  );

  return companyIsUni || (roleIsAcademic && !companyIsUni) || headlineIsAcademic || studiedThere;
}

function buildResearchPrompt(
  institutionName: string,
  type: string,
  prospectRole: string,
  profile: LinkedInProfile
): string {
  const educationContext = profile.education
    .map((e) => `${e.degree} in ${e.field} from ${e.school}`)
    .join("; ");

  const recentActivitySnippet = profile.recentActivity
    .slice(0, 2)
    .map((a) => a.content.slice(0, 200))
    .join(" || ");

  return `Research this institution and return a JSON object with the following structure:

INSTITUTION: ${institutionName}
TYPE: ${type}
PROSPECT ROLE: ${prospectRole}
PROSPECT EDUCATION BACKGROUND: ${educationContext || "not specified"}
PROSPECT RECENT LINKEDIN ACTIVITY: ${recentActivitySnippet || "no recent activity found"}
PROSPECT SKILLS: ${profile.skills.slice(0, 8).join(", ") || "not specified"}

Return exactly this JSON structure (no markdown, no fences, no extra text):
{
  "name": "official institution name",
  "type": "${type}",
  "summary": "2-3 sentence factual overview of the institution relevant to EdTech or L&D",
  "keyInsights": [
    "specific insight 1 that connects to LearnWise value proposition",
    "specific insight 2",
    "specific insight 3"
  ],
  "challenges": [
    "specific challenge this institution likely faces that LearnWise solves",
    "second challenge"
  ],
  "edtechInitiatives": ["known or likely EdTech initiative 1", "initiative 2"],
  "lmsInUse": "known or likely LMS (e.g. Canvas, Blackboard, Moodle, or 'unknown')",
  "ranking": "ranking info if university (e.g. 'QS Top 200', 'US News #47', or 'Regional Teaching University')",
  "enrollment": 15000,
  "recentDevelopments": ["notable recent news or development about this institution"],
  "techStack": ["relevant known or inferred technologies"]
}`;
}

function parseResearchResponse(
  text: string,
  institutionName: string,
  isUniversity: boolean
): InstitutionResearch {
  // Strip any accidental markdown fences
  const cleaned = text
    .replace(/```json\n?/g, "")
    .replace(/```\n?/g, "")
    .trim();

  try {
    const parsed = JSON.parse(cleaned);
    return {
      name: parsed.name || institutionName,
      type: parsed.type || (isUniversity ? "university" : "company"),
      summary: parsed.summary || "",
      keyInsights: Array.isArray(parsed.keyInsights) ? parsed.keyInsights : [],
      challenges: Array.isArray(parsed.challenges) ? parsed.challenges : [],
      edtechInitiatives: Array.isArray(parsed.edtechInitiatives)
        ? parsed.edtechInitiatives
        : [],
      lmsInUse: parsed.lmsInUse,
      ranking: parsed.ranking,
      enrollment: parsed.enrollment ? Number(parsed.enrollment) : undefined,
      recentDevelopments: Array.isArray(parsed.recentDevelopments)
        ? parsed.recentDevelopments
        : [],
      techStack: Array.isArray(parsed.techStack) ? parsed.techStack : [],
    };
  } catch {
    // Graceful fallback if JSON parse fails
    return {
      name: institutionName,
      type: isUniversity ? "university" : "company",
      summary: text.slice(0, 300),
      keyInsights: [],
      challenges: [],
    };
  }
}
