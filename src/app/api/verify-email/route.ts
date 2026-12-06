import { NextResponse } from "next/server";
import { getStartupById } from "@/data/startups";
import {
  calculateVerificationEconomics,
  verifyFounderEmailDomain,
} from "@/lib/email-finder/verifier";
import { VerifyEmailRequestSchema } from "@/lib/schemas";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = VerifyEmailRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid verification request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const founder = getStartupById(parsed.data.founderId);
    if (!founder) {
      return NextResponse.json({ error: "Founder not found" }, { status: 404 });
    }

    const report = await verifyFounderEmailDomain(founder);
    const economics = calculateVerificationEconomics(1000);

    return NextResponse.json({ report, economics });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Verification failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
