import { ApifyClient } from "apify-client";
import type {
  LinkedInProfile,
  LinkedInExperience,
  LinkedInEducation,
  LinkedInActivity,
  ScrapedRawProfile,
} from "@/types";

const client = new ApifyClient({
  token: process.env.APIFY_API_TOKEN,
});

// Supports swapping actors via env — default is a widely-used profile scraper
const ACTOR_ID =
  process.env.APIFY_ACTOR_ID || "curious_coder/linkedin-profile-scraper";

export async function scrapeLinkedInProfile(
  profileUrl: string
): Promise<LinkedInProfile> {
  const cleanUrl = normalizeLinkedInUrl(profileUrl);

  const run = await client.actor(ACTOR_ID).call(
    {
      profileUrls: [cleanUrl],
      proxy: { useApifyProxy: true, apifyProxyGroups: ["RESIDENTIAL"] },
    },
    { waitSecs: 120 }
  );

  const { items } = await client.dataset(run.defaultDatasetId).listItems();

  if (!items || items.length === 0) {
    throw new Error(
      `No LinkedIn data returned for ${cleanUrl}. The profile may be private or the URL is invalid.`
    );
  }

  return normalizeProfile(items[0] as ScrapedRawProfile, cleanUrl);
}

function normalizeLinkedInUrl(url: string): string {
  // Accept: full URL, /in/username, or just username
  if (url.startsWith("http")) return url.split("?")[0].replace(/\/$/, "");
  if (url.startsWith("/in/"))
    return `https://www.linkedin.com${url}`.replace(/\/$/, "");
  return `https://www.linkedin.com/in/${url}`.replace(/\/$/, "");
}

function str(v: unknown): string {
  if (!v) return "";
  return String(v).trim();
}

function arr<T>(v: unknown): T[] {
  return Array.isArray(v) ? v : [];
}

function normalizeProfile(
  raw: ScrapedRawProfile,
  profileUrl: string
): LinkedInProfile {
  const firstName = str(raw.firstName || raw.first_name);
  const lastName = str(raw.lastName || raw.last_name);
  const fullName =
    str(raw.fullName || raw.name) || `${firstName} ${lastName}`.trim();

  const experiences: LinkedInExperience[] = arr<Record<string, unknown>>(
    raw.experiences || raw.positions || raw.workExperiences
  ).map((e) => ({
    title: str(e.title || e.position),
    company: str(e.company || e.companyName || e.organization),
    startDate: str(e.startDate || e.start),
    endDate: str(e.endDate || e.end) || "Present",
    description: str(e.description || e.summary),
    location: str(e.location),
  }));

  const education: LinkedInEducation[] = arr<Record<string, unknown>>(
    raw.educations || raw.education || raw.schools
  ).map((e) => ({
    school: str(e.school || e.schoolName || e.institution),
    degree: str(e.degree || e.degreeName),
    field: str(e.field || e.fieldOfStudy || e.major),
    startDate: str(e.startDate || e.start),
    endDate: str(e.endDate || e.end),
  }));

  const skills: string[] = arr<unknown>(raw.skills || raw.skillEndorsements)
    .map((s) =>
      typeof s === "string" ? s : str((s as Record<string, unknown>).name || (s as Record<string, unknown>).skill)
    )
    .filter(Boolean);

  const recentActivity: LinkedInActivity[] = arr<Record<string, unknown>>(
    raw.posts || raw.activities || raw.updates
  )
    .slice(0, 5)
    .map((p) => ({
      type: (str(p.type) as LinkedInActivity["type"]) || "post",
      content: str(p.text || p.content || p.commentary || p.description),
      date: str(p.date || p.publishedAt || p.createdAt),
      engagement: Number(p.likes || p.reactions || 0),
    }))
    .filter((a) => a.content.length > 0);

  const currentExp = experiences[0] ?? {
    title: "",
    company: "",
    startDate: "",
    endDate: "Present",
    description: "",
  };

  return {
    name: fullName,
    firstName,
    lastName,
    headline: str(raw.headline || raw.title),
    location: str(raw.location || raw.geoLocation || raw.locationName),
    about: str(raw.about || raw.summary || raw.description),
    profileUrl,
    currentPosition: {
      title: currentExp.title,
      company: currentExp.company,
      startDate: currentExp.startDate,
      description: currentExp.description,
    },
    experience: experiences,
    education,
    skills,
    recentActivity,
    connections: Number(raw.connections || raw.connectionsCount || 0),
    followers: Number(raw.followers || raw.followersCount || 0),
    languages: arr<Record<string, unknown>>(raw.languages).map((l) =>
      str(l.name || l)
    ),
    certifications: arr<Record<string, unknown>>(
      raw.certifications || raw.licenses
    ).map((c) => str(c.name || c.title)),
    volunteering: arr<Record<string, unknown>>(
      raw.volunteerExperiences || raw.volunteering
    ).map((v) => str(v.role || v.title || v.organization)),
  };
}
