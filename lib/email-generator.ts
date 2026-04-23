import Anthropic from "@anthropic-ai/sdk";
import type {
  LinkedInProfile,
  InstitutionResearch,
  GeneratedEmail,
} from "@/types";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are an elite BDR (Business Development Representative) for LearnWise.ai. Your cold emails consistently achieve 40%+ open rates and 15%+ reply rates because they are hyper-specific, human, and never sound like a template.

LEARNWISE.AI — WHAT WE DO:
LearnWise.ai is an AI-powered learning platform that helps universities and organizations:
• Deploy personalized learning pathways that adapt in real-time to each learner's pace and performance
• Reduce student dropout and disengagement rates by an average of 35%
• Give instructors live dashboards showing who's falling behind — before they drop out
• Automate compliance, accreditation, and curriculum reporting
• Layer on top of existing LMS (Canvas, Blackboard, Moodle) — no rip-and-replace
• Cut curriculum development time by 40% through AI-assisted course design

PROVEN RESULTS:
• University of Michigan: 28% improvement in course completion rates in first semester
• Northeastern Online: Reduced advisor intervention time by 52%
• 120+ university partners globally

YOUR EMAIL WRITING PHILOSOPHY:
1. NEVER start with "I hope this finds you well" or "My name is X and I work at Y"
2. Open with a specific observation about THEM — their work, their institution, their recent activity
3. Connect that observation to a real pain point they likely feel
4. Show how LearnWise solves that exact pain point (one specific stat or outcome)
5. End with a low-friction ask — a 15-minute call, not "schedule a demo"
6. Total length: 120–180 words. Shorter is better.
7. Subject line: curiosity-driven or outcome-driven, max 7 words, no clickbait

PERSONALIZATION HIERARCHY (most powerful → least):
1. Something from their recent LinkedIn post/activity
2. Their specific role and what that role cares about
3. Something specific about their institution
4. Their career background / academic field
5. Generic industry challenge (last resort)

Return a JSON object. No markdown fences. No extra text outside the JSON.`;

interface SenderInfo {
  name: string;
  title: string;
  company: string;
}

export async function generatePersonalizedEmail(
  profile: LinkedInProfile,
  institution: InstitutionResearch,
  sender: SenderInfo
): Promise<GeneratedEmail> {
  const prompt = buildEmailPrompt(profile, institution, sender);

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1200,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: prompt }],
  });

  const text =
    response.content[0].type === "text" ? response.content[0].text : "";

  return parseEmailResponse(text);
}

function buildEmailPrompt(
  profile: LinkedInProfile,
  institution: InstitutionResearch,
  sender: SenderInfo
): string {
  const recentActivity = profile.recentActivity
    .slice(0, 3)
    .map(
      (a, i) =>
        `  [Activity ${i + 1}] ${a.type.toUpperCase()} (${a.date}): "${a.content.slice(0, 300)}"`
    )
    .join("\n");

  const experienceSummary = profile.experience
    .slice(0, 4)
    .map((e) => `  • ${e.title} @ ${e.company} (${e.startDate}–${e.endDate})`)
    .join("\n");

  const educationSummary = profile.education
    .map((e) => `  • ${e.degree} in ${e.field}, ${e.school}`)
    .join("\n");

  const institutionBlock =
    institution.type === "university"
      ? `
  Type: University
  Ranking: ${institution.ranking || "not ranked / regional"}
  Enrollment: ${institution.enrollment ? institution.enrollment.toLocaleString() + " students" : "unknown"}
  Current LMS: ${institution.lmsInUse || "unknown"}
  EdTech Initiatives: ${institution.edtechInitiatives?.join(", ") || "none identified"}
  Key Challenges: ${institution.challenges.join(" | ")}
  Key Insights: ${institution.keyInsights.join(" | ")}
  Recent Developments: ${institution.recentDevelopments?.join(", ") || "none"}
  Summary: ${institution.summary}`
      : `
  Type: Company / Organization
  Industry: ${institution.industry || "unknown"}
  Size: ${institution.companySize || "unknown"}
  Key Challenges: ${institution.challenges.join(" | ")}
  Key Insights: ${institution.keyInsights.join(" | ")}
  Recent Developments: ${institution.recentDevelopments?.join(", ") || "none"}
  Summary: ${institution.summary}`;

  return `Write a personalized cold outreach email from ${sender.name} (${sender.title} at ${sender.company}) to the following prospect.

══ PROSPECT ══
Name: ${profile.name}
Current Role: ${profile.currentPosition.title} at ${profile.currentPosition.company}
Headline: ${profile.headline}
Location: ${profile.location}
About section: ${profile.about.slice(0, 500) || "(empty)"}

Career History:
${experienceSummary || "  (not available)"}

Education:
${educationSummary || "  (not available)"}

Skills: ${profile.skills.slice(0, 12).join(", ") || "(none listed)"}

LinkedIn Activity (most recent first):
${recentActivity || "  (no public activity found)"}

══ INSTITUTION RESEARCH ══
Institution: ${institution.name}
${institutionBlock}

══ INSTRUCTIONS ══
• If there is recent LinkedIn activity, open the email with a reference to it — this is the strongest personalization signal
• If the prospect is at a university, lean into student outcomes, engagement, or accreditation pressures
• If no activity is available, use their role + institution insights as the hook
• The email should feel like it was written specifically for ${profile.firstName}, not a template
• Match the tone to their seniority: C-suite = strategic/outcome-focused; operational roles = practical/tactical

Return exactly this JSON (no markdown, no extra text):
{
  "subject": "email subject line (max 7 words)",
  "body": "full email body text — use \\n for line breaks. Include greeting and sign-off. Sign off as ${sender.name}, ${sender.title} at ${sender.company}.",
  "personalizationHooks": [
    "describe hook 1 used (e.g. 'Referenced their Jan 2024 post about AI in education')",
    "describe hook 2 used",
    "describe hook 3 used"
  ],
  "researchSources": [
    "source of institution insight 1 (e.g. 'QS ranking data', 'Known Canvas LMS user')",
    "source 2"
  ],
  "confidenceScore": 85
}`;
}

function parseEmailResponse(text: string): GeneratedEmail {
  const cleaned = text
    .replace(/```json\n?/g, "")
    .replace(/```\n?/g, "")
    .trim();

  try {
    const parsed = JSON.parse(cleaned);
    return {
      subject: parsed.subject || "(No subject generated)",
      body: parsed.body || text,
      personalizationHooks: Array.isArray(parsed.personalizationHooks)
        ? parsed.personalizationHooks
        : [],
      researchSources: Array.isArray(parsed.researchSources)
        ? parsed.researchSources
        : [],
      confidenceScore:
        typeof parsed.confidenceScore === "number"
          ? parsed.confidenceScore
          : 70,
    };
  } catch {
    return {
      subject: "(Parse error — raw output below)",
      body: text,
      personalizationHooks: [],
      researchSources: [],
      confidenceScore: 0,
    };
  }
}
