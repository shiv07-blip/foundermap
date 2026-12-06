import { NextResponse } from "next/server";
import { getAllStartups } from "@/data/startups";
import { rankFoundersForProfile } from "@/lib/matching/engine";
import { MatchRequestSchema } from "@/lib/schemas";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = MatchRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid match request payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const startups = getAllStartups();
    const matches = rankFoundersForProfile(parsed.data.profile, startups, {
      sector: parsed.data.sector,
      city: parsed.data.city,
      stage: parsed.data.stage,
      query: parsed.data.query,
    });

    return NextResponse.json({
      totalStartups: startups.length,
      matchedCount: matches.length,
      matches,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Matching failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
