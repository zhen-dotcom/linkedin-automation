import { NextRequest, NextResponse } from "next/server";
import { scrapeLinkedInProfile } from "@/lib/apify";

export const maxDuration = 120;

// Standalone scrape endpoint — useful for inspecting raw scraped data
export async function POST(req: NextRequest) {
  try {
    const { linkedinUrl } = await req.json();

    if (!linkedinUrl) {
      return NextResponse.json(
        { error: "linkedinUrl is required" },
        { status: 400 }
      );
    }

    const profile = await scrapeLinkedInProfile(linkedinUrl);
    return NextResponse.json({ profile });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
