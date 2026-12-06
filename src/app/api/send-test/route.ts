import { NextResponse } from "next/server";
import { getStartupById } from "@/data/startups";
import { sendSafeTestEmail } from "@/lib/mailer/test-mailer";
import { SendTestEmailRequestSchema } from "@/lib/schemas";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = SendTestEmailRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid test send request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const founder = getStartupById(parsed.data.founderId);
    if (!founder) {
      return NextResponse.json({ error: "Founder not found" }, { status: 404 });
    }

    const result = await sendSafeTestEmail({
      founder,
      testRecipient: parsed.data.testRecipient,
      subject: parsed.data.subject,
      body: parsed.data.body,
      senderName: parsed.data.senderName,
      resumeFileName: parsed.data.resumeFileName,
    });

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Test send failed";
    const status = message.includes("Safety guardrail") ? 403 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
