import type { EmailCandidate, EmailPatternHint } from "@/types";

function cleanNameParts(fullName: string): { first: string; last: string } {
  const parts = fullName
    .toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const first = parts[0] ?? "founder";
  const last = parts.length > 1 ? (parts[parts.length - 1] ?? "") : "";
  return { first, last };
}

export function generateEmailCandidates(
  founderName: string,
  domain: string,
  hint: EmailPatternHint
): EmailCandidate[] {
  const { first, last } = cleanNameParts(founderName);
  const cleanDomain = domain.toLowerCase().trim();

  const rawMap: Array<{ pattern: EmailPatternHint; email: string; baseWeight: number }> = [
    { pattern: "first@domain", email: `${first}@${cleanDomain}`, baseWeight: 0.52 },
    {
      pattern: "first.last@domain",
      email: last ? `${first}.${last}@${cleanDomain}` : `${first}@${cleanDomain}`,
      baseWeight: 0.28,
    },
    { pattern: "f@domain", email: `${first.charAt(0)}@${cleanDomain}`, baseWeight: 0.1 },
    {
      pattern: "firstlast@domain",
      email: last ? `${first}${last}@${cleanDomain}` : `${first}@${cleanDomain}`,
      baseWeight: 0.1,
    },
  ];

  const adjusted = rawMap.map((item) => ({
    ...item,
    weight: item.pattern === hint ? item.baseWeight + 0.35 : item.baseWeight,
  }));

  const deduped = new Map<string, { pattern: EmailPatternHint; email: string; weight: number }>();
  for (const item of adjusted) {
    const existing = deduped.get(item.email);
    if (!existing || item.weight > existing.weight) {
      deduped.set(item.email, item);
    }
  }

  const list = Array.from(deduped.values()).sort((a, b) => b.weight - a.weight);
  const totalWeight = list.reduce((sum, item) => sum + item.weight, 0);

  return list.map((item, idx) => ({
    email: item.email,
    pattern: item.pattern,
    probability: Math.round((item.weight / totalWeight) * 100),
    recommended: idx === 0,
  }));
}

export function detectMailProvider(exchanges: string[]): string {
  const joined = exchanges.join(" ").toLowerCase();
  if (joined.includes("google") || joined.includes("aspmx")) return "Google Workspace";
  if (joined.includes("outlook") || joined.includes("protection.outlook")) return "Microsoft 365";
  if (joined.includes("zoho")) return "Zoho Mail";
  if (joined.includes("protonmail") || joined.includes("proton")) return "Proton Mail";
  if (joined.includes("fastmail")) return "Fastmail";
  if (joined.includes("mimecast") || joined.includes("pphosted")) {
    return "Enterprise Gateway (Proofpoint/Mimecast)";
  }
  if (joined.includes("improvmx") || joined.includes("cloudflare")) {
    return "Cloudflare / Forwarding MX";
  }
  return exchanges.length > 0 ? "Custom SMTP / Self-Hosted" : "None Detected";
}

export interface CostTierEstimate {
  name: string;
  costPer1000Usd: number;
  costForRequestedUsd: number;
  expectedDeliverablePct: number;
  estimatedBouncePct: number;
  stackSummary: string;
  tradeoff: string;
}

export function calculateVerificationEconomics(founderCount: number): CostTierEstimate[] {
  const scale = Math.max(1, founderCount) / 1000;

  return [
    {
      name: "Tier 1 — 100% Open-Source Self-Hosted",
      costPer1000Usd: 1.2,
      costForRequestedUsd: Number((1.2 * scale).toFixed(2)),
      expectedDeliverablePct: 68,
      estimatedBouncePct: 6.5,
      stackSummary:
        "Pattern generator + GitHub commit/public-page check + Node/Go DNS MX + self-hosted SMTP RCPT TO probe (Reacher/Aftership open-source) on a ₹400/mo VPS with clean rDNS.",
      tradeoff:
        "Virtually free, but ~25–30% of Indian startup domains (Google Workspace / M365) run catch-all or block port-25 probes.",
    },
    {
      name: "Tier 2 — Recommended Frugal Hybrid Waterfall",
      costPer1000Usd: 6.4,
      costForRequestedUsd: Number((6.4 * scale).toFixed(2)),
      expectedDeliverablePct: 91,
      estimatedBouncePct: 1.8,
      stackSummary:
        "Step 1: Free public-source + DNS/MX + SMTP check resolves ~55% at $0. Step 2: Only ambiguous/catch-all candidates (~450/1k) hit bulk API verifier (MillionVerifier ~$0.0037/check + BounceBan catch-all on top targets).",
      tradeoff:
        "Best cost-to-deliverability ratio: protects sender domain reputation (<2% bounce) while staying 85% cheaper than commercial databases.",
    },
    {
      name: "Tier 3 — Commercial SaaS Enrichment (Baseline)",
      costPer1000Usd: 49.0,
      costForRequestedUsd: Number((49.0 * scale).toFixed(2)),
      expectedDeliverablePct: 86,
      estimatedBouncePct: 3.2,
      stackSummary:
        "Paid seats on Apollo / Hunter / Clay enrichment waterfall ($49–$99/mo per 1k credits).",
      tradeoff:
        "Fast to set up, but expensive at scale and often stale for newly funded Indian Seed/Pre-Seed startups.",
    },
  ];
}
