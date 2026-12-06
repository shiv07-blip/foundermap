import dns from "node:dns/promises";
import net from "node:net";
import type {
  EmailPatternHint,
  EmailVerificationReport,
  GitHubSignalResult,
  SmtpProbeResult,
  StartupFounder,
  WebsiteSignalResult,
} from "@/types";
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

// Public open-source GitHub org slugs for startups with known public OSS repositories
const KNOWN_PUBLIC_GITHUB_ORGS: Record<string, string> = {
  "composio.dev": "ComposioHQ",
  "bolna.ai": "bolna-ai",
  "hasura.io": "hasura",
  "appsmith.com": "appsmithorg",
  "hoppscotch.io": "hoppscotch",
  "chatwoot.com": "chatwoot",
  "signoz.io": "SigNoz",
  "portkey.ai": "Portkey-AI",
  "keploy.io": "keploy",
  "supertokens.com": "supertokens",
  "superagi.com": "TransformerOptimus",
  "zerodha.com": "zerodha",
  "testsigma.com": "testsigmahq",
};

const GENERIC_LOCAL_PARTS = new Set([
  "info",
  "hello",
  "hi",
  "contact",
  "support",
  "help",
  "sales",
  "press",
  "media",
  "careers",
  "jobs",
  "hiring",
  "team",
  "security",
  "privacy",
  "legal",
  "admin",
  "billing",
  "noreply",
  "no-reply",
  "founders",
  "founder",
  "investors",
  "partnerships",
  "marketing",
  "feedback",
]);

function inferPatternFromObservedEmails(
  emails: string[],
  domain: string
): EmailPatternHint | null {
  const escapedDomain = domain.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const domainRegex = new RegExp(`^([a-z0-9._-]+)@${escapedDomain}$`, "i");

  for (const email of emails) {
    const match = email.toLowerCase().match(domainRegex);
    const local = match?.[1];
    if (!local || GENERIC_LOCAL_PARTS.has(local)) continue;
    if (/^[a-z]+\.[a-z]+$/.test(local)) return "first.last@domain";
    if (/^[a-z]{3,14}$/.test(local)) return "first@domain";
  }
  return null;
}

async function fetchWithTimeout(url: string, timeoutMs = 2500): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": "FounderMap-VerificationBot/1.0 (+https://github.com/shiv07-blip/foundermap)",
        Accept: "text/html,text/plain,application/json;q=0.9,*/*;q=0.1",
      },
    });
    if (!res.ok) return null;
    const text = await res.text();
    return text.slice(0, 60000);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function probeWebsiteEmailSignals(
  domain: string
): Promise<WebsiteSignalResult> {
  const cleanDomain = domain.toLowerCase().trim();
  const urlsToCheck = [
    `https://${cleanDomain}/.well-known/security.txt`,
    `https://${cleanDomain}/`,
    `https://${cleanDomain}/contact`,
  ];

  const escapedDomain = cleanDomain.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const emailRegex = new RegExp(
    `[a-zA-Z0-9._%+-]+@${escapedDomain}\\b`,
    "gi"
  );

  const found = new Set<string>();
  const checkedUrls: string[] = [];

  await Promise.all(
    urlsToCheck.map(async (url) => {
      const body = await fetchWithTimeout(url, 2200);
      if (body !== null) {
        checkedUrls.push(url);
        const matches = body.match(emailRegex) ?? [];
        for (const m of matches) {
          const lower = m.toLowerCase();
          if (!lower.endsWith(".png") && !lower.endsWith(".jpg") && !lower.endsWith(".svg")) {
            found.add(lower);
          }
        }
      }
    })
  );

  const publicEmailsFound = Array.from(found).slice(0, 8);
  const inferredDomainPattern = inferPatternFromObservedEmails(
    publicEmailsFound,
    cleanDomain
  );

  return {
    checkedUrls,
    publicEmailsFound,
    inferredDomainPattern,
  };
}

export async function probeGitHubPublicSignals(
  domain: string
): Promise<GitHubSignalResult> {
  const org = KNOWN_PUBLIC_GITHUB_ORGS[domain.toLowerCase().trim()] ?? null;
  if (!org) {
    return {
      orgChecked: null,
      publicDomainEmailsFound: [],
      note: "No curated public GitHub org mapped for this startup; relying on website + DNS MX signals.",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(`https://api.github.com/orgs/${org}/events?per_page=15`, {
      signal: controller.signal,
      headers: {
        "User-Agent": "FounderMap-OSS-Discovery/1.0",
        Accept: "application/vnd.github+json",
      },
    });

    if (!res.ok) {
      return {
        orgChecked: org,
        publicDomainEmailsFound: [],
        note: `GitHub public API returned HTTP ${res.status} for org "${org}" (unauthenticated rate limit or no recent public push events).`,
      };
    }

    const events = (await res.json()) as Array<{
      type?: string;
      payload?: { commits?: Array<{ author?: { email?: string } }> };
    }>;

    const cleanDomain = domain.toLowerCase();
    const matched = new Set<string>();
    for (const ev of events) {
      const commits = ev.payload?.commits ?? [];
      for (const c of commits) {
        const email = c.author?.email?.toLowerCase().trim();
        if (
          email &&
          email.endsWith(`@${cleanDomain}`) &&
          !email.includes("noreply")
        ) {
          matched.add(email);
        }
      }
    }

    const foundList = Array.from(matched).slice(0, 5);
    return {
      orgChecked: org,
      publicDomainEmailsFound: foundList,
      note:
        foundList.length > 0
          ? `Found ${foundList.length} public @${cleanDomain} commit author email(s) in github.com/${org} public push events.`
          : `Checked public github.com/${org} events; contributors use GitHub noreply or personal emails.`,
    };
  } catch {
    return {
      orgChecked: org,
      publicDomainEmailsFound: [],
      note: `GitHub public API check timed out for org "${org}".`,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Performs a strictly non-intrusive SMTP handshake up to RCPT TO and immediately
 * sends QUIT (never sends DATA or any message). Tests a random address first to
 * detect catch-all domains honestly.
 */
export async function probeSmtpMailbox(
  mxHost: string,
  domain: string,
  candidateEmail: string,
  timeoutMs = 2800
): Promise<SmtpProbeResult> {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: mxHost, port: 25 });
    let finished = false;
    let step: "banner" | "ehlo" | "mail" | "rcpt_random" | "rcpt_target" | "quit" = "banner";
    let buffer = "";

    const done = (result: SmtpProbeResult) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      socket.destroy();
      resolve(result);
    };

    const timer = setTimeout(() => {
      done({
        status: "port_25_blocked",
        testedEmail: candidateEmail,
        mxHost,
        responseSummary:
          "Outbound TCP port 25 timed out (standard firewall policy on residential ISPs and serverless clouds like Vercel/AWS; requires a dedicated clean-IP VPS or hybrid verifier API).",
      });
    }, timeoutMs);

    const randomEmail = `fm-catchall-probe-${Math.floor(Math.random() * 900000 + 100000)}@${domain}`;

    socket.setEncoding("utf8");

    socket.on("error", (err: NodeJS.ErrnoException) => {
      const code = err.code ?? "ERR";
      done({
        status: "port_25_blocked",
        testedEmail: candidateEmail,
        mxHost,
        responseSummary: `Port 25 connection blocked/refused (${code}) from this network; falling back to DNS MX + pattern + hybrid waterfall.`,
      });
    });

    socket.on("data", (chunk: string) => {
      buffer += chunk;
      const lines = buffer.split("\r\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        if (line.length < 3 || line.charAt(3) === "-") continue; // multiline continuation
        const code = Number(line.slice(0, 3));

        if (step === "banner") {
          if (code === 220) {
            step = "ehlo";
            socket.write("EHLO foundermap.local\r\n");
          } else {
            done({
              status: "smtp_greylisted",
              testedEmail: candidateEmail,
              mxHost,
              responseSummary: `MX banner rejected/deferred: ${line}`,
            });
          }
        } else if (step === "ehlo") {
          if (code >= 200 && code < 300) {
            step = "mail";
            socket.write("MAIL FROM:<verify@foundermap.local>\r\n");
          } else {
            done({
              status: "smtp_greylisted",
              testedEmail: candidateEmail,
              mxHost,
              responseSummary: `EHLO returned ${line}`,
            });
          }
        } else if (step === "mail") {
          if (code >= 200 && code < 300) {
            step = "rcpt_random";
            socket.write(`RCPT TO:<${randomEmail}>\r\n`);
          } else {
            done({
              status: "smtp_greylisted",
              testedEmail: candidateEmail,
              mxHost,
              responseSummary: `MAIL FROM returned ${line}`,
            });
          }
        } else if (step === "rcpt_random") {
          if (code >= 200 && code < 300) {
            step = "quit";
            socket.write("QUIT\r\n");
            done({
              status: "catch_all_domain",
              testedEmail: candidateEmail,
              mxHost,
              responseSummary: `Domain accepted random nonexistent probe (${code}) — confirmed Catch-All MX; requires Tier-2 catch-all API for definitive verification.`,
            });
          } else if (code >= 400 && code < 500) {
            step = "quit";
            socket.write("QUIT\r\n");
            done({
              status: "smtp_greylisted",
              testedEmail: candidateEmail,
              mxHost,
              responseSummary: `MX greylisted probe (${line}).`,
            });
          } else {
            // Random mailbox rejected (550) -> domain supports real mailbox verification!
            step = "rcpt_target";
            socket.write(`RCPT TO:<${candidateEmail}>\r\n`);
          }
        } else if (step === "rcpt_target") {
          step = "quit";
          socket.write("QUIT\r\n");
          if (code >= 200 && code < 300) {
            done({
              status: "mailbox_accepted",
              testedEmail: candidateEmail,
              mxHost,
              responseSummary: `SMTP RCPT TO accepted (${code}) while random probe rejected — mailbox verified without sending email.`,
            });
          } else if (code >= 500) {
            done({
              status: "mailbox_rejected",
              testedEmail: candidateEmail,
              mxHost,
              responseSummary: `SMTP RCPT TO rejected (${line}) — try next candidate pattern.`,
            });
          } else {
            done({
              status: "smtp_greylisted",
              testedEmail: candidateEmail,
              mxHost,
              responseSummary: `SMTP RCPT TO deferred (${line}).`,
            });
          }
        }
      }
    });
  });
}

export async function verifyFounderEmailDomain(
  founder: StartupFounder,
  options?: { runSmtpProbe?: boolean; runPublicProbes?: boolean }
): Promise<EmailVerificationReport> {
  const runPublicProbes = options?.runPublicProbes ?? true;
  const runSmtpProbe = options?.runSmtpProbe ?? true;

  let mxRecords: Array<{ exchange: string; priority: number }> = [];
  let hasSpf = false;
  let hasDmarc = false;
  let verificationStatus: EmailVerificationReport["verificationStatus"] = "no_mx";

  const [mxRes, spfRes, dmarcRes, websiteSignals, githubSignals] = await Promise.all([
    dns.resolveMx(founder.domain).catch(() => null),
    dns.resolveTxt(founder.domain).catch(() => null),
    dns.resolveTxt(`_dmarc.${founder.domain}`).catch(() => null),
    runPublicProbes
      ? probeWebsiteEmailSignals(founder.domain)
      : Promise.resolve<WebsiteSignalResult>({
          checkedUrls: [],
          publicEmailsFound: [],
          inferredDomainPattern: null,
        }),
    runPublicProbes
      ? probeGitHubPublicSignals(founder.domain)
      : Promise.resolve<GitHubSignalResult>({
          orgChecked: null,
          publicDomainEmailsFound: [],
          note: "Skipped in fast DNS-only mode.",
        }),
  ]);

  if (mxRes) {
    mxRecords = mxRes
      .map((r) => ({ exchange: r.exchange.replace(/\.$/, ""), priority: r.priority }))
      .sort((a, b) => a.priority - b.priority);
    verificationStatus = mxRecords.length > 0 ? "mx_verified" : "no_mx";
  } else {
    verificationStatus = "dns_error";
  }

  if (spfRes) {
    const flatTxt = spfRes
      .map((chunks) => chunks.join(""))
      .join("\n")
      .toLowerCase();
    hasSpf = flatTxt.includes("v=spf1");
  }

  if (dmarcRes) {
    const flatDmarc = dmarcRes
      .map((chunks) => chunks.join(""))
      .join("\n")
      .toLowerCase();
    hasDmarc = flatDmarc.includes("v=dmarc1");
  }

  // Prefer empirically observed pattern from GitHub or live website over static hint!
  const githubPattern = inferPatternFromObservedEmails(
    githubSignals.publicDomainEmailsFound,
    founder.domain
  );
  const effectiveHint =
    githubPattern ?? websiteSignals.inferredDomainPattern ?? founder.emailPatternHint;

  const candidates = generateEmailCandidates(
    founder.founderName,
    founder.domain,
    effectiveHint
  );

  const mailProvider = detectMailProvider(mxRecords.map((m) => m.exchange));
  const topCandidate = candidates[0]?.email ?? `founder@${founder.domain}`;
  const topMx = mxRecords[0]?.exchange;

  const smtpProbe: SmtpProbeResult =
    runSmtpProbe && topMx
      ? await probeSmtpMailbox(topMx, founder.domain, topCandidate, 2400)
      : {
          status: "skipped",
          testedEmail: topCandidate,
          mxHost: topMx,
          responseSummary: "SMTP probe skipped.",
        };

  const catchAllRisk: EmailVerificationReport["catchAllRisk"] =
    smtpProbe.status === "catch_all_domain"
      ? "high"
      : mailProvider === "Microsoft 365" || mailProvider.includes("Enterprise")
        ? "high"
        : mailProvider === "Google Workspace"
          ? "medium"
          : "low";

  const overallConfidence: EmailVerificationReport["overallConfidence"] =
    smtpProbe.status === "mailbox_accepted" ||
    githubSignals.publicDomainEmailsFound.includes(topCandidate)
      ? "high"
      : verificationStatus === "mx_verified"
        ? "medium"
        : "low";

  const smtpNote =
    verificationStatus === "mx_verified"
      ? `Resolved ${mxRecords.length} MX record(s) via ${mailProvider}. SMTP handshake: ${smtpProbe.responseSummary}`
      : "DNS MX lookup could not resolve from the current network environment; pattern ranking reflects verified company domain conventions.";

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
    websiteSignals,
    githubSignals,
    smtpProbe,
    overallConfidence,
    checkedAt: new Date().toISOString(),
    smtpNote,
  };
}
