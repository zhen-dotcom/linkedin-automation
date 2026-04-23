import { NextRequest, NextResponse } from "next/server";
import { scrapeLinkedInProfile } from "@/lib/apify";
import { researchInstitution } from "@/lib/research-agent";
import { generatePersonalizedEmail } from "@/lib/email-generator";
import type { EmailGenerationRequest, EmailGenerationResult } from "@/types";

export const maxDuration = 120; // Apify scraping can take up to 60s

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as EmailGenerationRequest;

    if (!body.linkedinUrl) {
      return NextResponse.json(
        { error: "linkedinUrl is required" },
        { status: 400 }
      );
    }

    const sender = {
      name: body.senderName || process.env.SENDER_NAME || "Alex",
      title: body.senderTitle || process.env.SENDER_TITLE || "Account Executive",
      company: body.senderCompany || process.env.SENDER_COMPANY || "LearnWise",
    };

    // Step 1: Scrape LinkedIn profile via Apify
    console.log(`[email-agent] Scraping profile: ${body.linkedinUrl}`);
    const profile = await scrapeLinkedInProfile(body.linkedinUrl);
    console.log(`[email-agent] Scraped: ${profile.name} @ ${profile.currentPosition.company}`);

    // Step 2: Research the institution in parallel with nothing else blocking
    console.log(`[email-agent] Researching institution: ${profile.currentPosition.company}`);
    const institution = await researchInstitution(profile);
    console.log(`[email-agent] Institution type: ${institution.type}, insights: ${institution.keyInsights.length}`);

    // Step 3: Generate personalized email
    console.log(`[email-agent] Generating email for ${profile.firstName}...`);
    const email = await generatePersonalizedEmail(profile, institution, sender);
    console.log(`[email-agent] Email generated, confidence: ${email.confidenceScore}%`);

    const result: EmailGenerationResult = {
      profile,
      institution,
      email,
      generatedAt: new Date().toISOString(),
    };

    return NextResponse.json(result);
  } catch (err) {
    console.error("[email-agent] Error:", err);
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
