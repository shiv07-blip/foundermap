import { NextResponse } from "next/server";
import { getAllStartups, getStartupById } from "@/data/startups";
import { generatePersonalizedEmail } from "@/lib/generator/email-generator";
import { rankFoundersForProfile } from "@/lib/matching/engine";
import { GenerateEmailRequestSchema } from "@/lib/schemas";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = GenerateEmailRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid email generation request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const founder = getStartupById(parsed.data.founderId);
    if (!founder) {
      return NextResponse.json({ error: "Founder not found" }, { status: 404 });
    }

    const allRanked = rankFoundersForProfile(parsed.data.profile, getAllStartups());
    const match = allRanked.find((m) => m.founder.id === founder.id);
    if (!match) {
      return NextResponse.json({ error: "Match ranking unavailable" }, { status: 404 });
    }

    const draft = await generatePersonalizedEmail({
      profile: parsed.data.profile,
      match,
      angle: parsed.data.angle,
      preferOllama: parsed.data.preferOllama,
      ollamaModel: parsed.data.ollamaModel,
    });

    return NextResponse.json({ draft, match });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Email generation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
