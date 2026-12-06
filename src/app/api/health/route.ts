import { NextResponse } from "next/server";
import { getAllStartups } from "@/data/startups";

export async function GET(): Promise<NextResponse> {
  const startups = getAllStartups();
  const ollamaBaseUrl = process.env.OLLAMA_BASE_URL ?? "http://localhost:11434";
  let ollamaAvailable = false;
  let ollamaModels: string[] = [];

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1200);
    const res = await fetch(`${ollamaBaseUrl}/api/tags`, { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const json = (await res.json()) as { models?: Array<{ name: string }> };
      ollamaAvailable = true;
      ollamaModels = (json.models ?? []).map((m) => m.name);
    }
  } catch {
    ollamaAvailable = false;
  }

  return NextResponse.json({
    status: "ok",
    startupsCount: startups.length,
    zeroApiKeysRequired: true,
    ollamaAvailable,
    ollamaModels,
    smtpConfigured: Boolean(
      process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
    ),
  });
}
