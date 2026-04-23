export interface LinkedInExperience {
  title: string;
  company: string;
  startDate: string;
  endDate: string;
  description: string;
  location?: string;
}

export interface LinkedInEducation {
  school: string;
  degree: string;
  field: string;
  startDate: string;
  endDate: string;
}

export interface LinkedInActivity {
  type: "post" | "article" | "share" | "comment";
  content: string;
  date: string;
  engagement?: number;
}

export interface LinkedInProfile {
  name: string;
  firstName: string;
  lastName: string;
  headline: string;
  location: string;
  about: string;
  profileUrl: string;
  currentPosition: {
    title: string;
    company: string;
    startDate: string;
    description: string;
  };
  experience: LinkedInExperience[];
  education: LinkedInEducation[];
  skills: string[];
  recentActivity: LinkedInActivity[];
  connections: number;
  followers?: number;
  languages?: string[];
  certifications?: string[];
  volunteering?: string[];
}

export interface InstitutionResearch {
  name: string;
  type: "university" | "company" | "other";
  summary: string;
  keyInsights: string[];
  challenges: string[];
  // University-specific
  ranking?: string;
  enrollment?: number;
  edtechInitiatives?: string[];
  lmsInUse?: string;
  programs?: string[];
  // Company-specific
  industry?: string;
  companySize?: string;
  lndBudget?: string;
  // Common
  recentDevelopments?: string[];
  techStack?: string[];
}

export interface GeneratedEmail {
  subject: string;
  body: string;
  personalizationHooks: string[];
  researchSources: string[];
  confidenceScore: number;
}

export interface EmailGenerationRequest {
  linkedinUrl: string;
  senderName?: string;
  senderTitle?: string;
  senderCompany?: string;
}

export interface EmailGenerationResult {
  profile: LinkedInProfile;
  institution: InstitutionResearch;
  email: GeneratedEmail;
  generatedAt: string;
}

export interface ScrapedRawProfile {
  // Apify actor returns vary — we normalise everything in lib/apify.ts
  [key: string]: unknown;
}
