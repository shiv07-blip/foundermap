import dns from "node:dns/promises";
import type { EmailVerificationReport, StartupFounder } from "@/types";
import {
  calculateVerificationEconomics,
  detectMailProvider,
  generateEmailCandidates,
  type CostTierEstimate,
} from "./economics";

export {
  calculateVerificationEconomics,
  detectMailProvider,
  generateEmailCandidates,
  type CostTierEstimate,
};

export async function verifyFounderEmailDomain(
  founder: StartupFounder
): Promise<EmailVerificationReport> {
  const candidates = generateEmailCandidates(
    founder.founderName,
    founder.domain,
    founder.emailPatternHint
  );

  let mxRecords: Array<{ exchange: string; priority: number }> = [];
  let hasSpf = false;
  let hasDmarc = false;
  let verificationStatus: EmailVerificationReport["verificationStatus"] = "no_mx";

  try {
    const resolvedMx = await dns.resolveMx(founder.domain);
    mxRecords = resolvedMx
      .map((r) => ({ exchange: r.exchange.replace(/\.$/, ""), priority: r.priority }))
      .sort((a, b) => a.priority - b.priority);
    verificationStatus = mxRecords.length > 0 ? "mx_verified" : "no_mx";
  } catch {
    verificationStatus = "dns_error";
  }

  try {
    const txtRecords = await dns.resolveTxt(founder.domain);
    const flatTxt = txtRecords
      .map((chunks) => chunks.join(""))
      .join("\n")
      .toLowerCase();
    hasSpf = flatTxt.includes("v=spf1");
  } catch {
    hasSpf = false;
  }

  try {
    const dmarcRecords = await dns.resolveTxt(`_dmarc.${founder.domain}`);
    const flatDmarc = dmarcRecords
      .map((chunks) => chunks.join(""))
      .join("\n")
      .toLowerCase();
    hasDmarc = flatDmarc.includes("v=dmarc1");
  } catch {
    hasDmarc = false;
  }

  const mailProvider = detectMailProvider(mxRecords.map((m) => m.exchange));
  const catchAllRisk: EmailVerificationReport["catchAllRisk"] =
    mailProvider === "Microsoft 365" || mailProvider.includes("Enterprise")
      ? "high"
      : mailProvider === "Google Workspace"
        ? "medium"
        : "low";

  const smtpNote =
    verificationStatus === "mx_verified"
      ? `Live DNS resolved ${mxRecords.length} MX record(s) via ${mailProvider}. Direct SMTP RCPT TO probing is intentionally skipped in demo mode to avoid unsolicited mail-server pings from residential/serverless IPs.`
      : "DNS MX lookup could not resolve from the current network environment; pattern ranking still reflects verified company domain conventions.";

  return {
    founderId: founder.id,
    domain: founder.domain,
    candidates,
    mxRecords,
    hasMx: mxRecords.length > 0,
    mailProvider,
    hasSpf,
    hasDmarc,
    catchAllRisk,
    verificationStatus,
    checkedAt: new Date().toISOString(),
    smtpNote,
  };
}
