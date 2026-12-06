/* eslint-disable no-console */
import fs from "node:fs";
import path from "node:path";
import { getAllStartups } from "../src/data/startups";
import { verifyFounderEmailDomain } from "../src/lib/email-finder/verifier";

const BENCHMARK_IDS = [
  "sarvam-ai-vivek-raghavan",
  "composio-soham-ganatra",
  "bolna-prateek-sachan",
  "hasura-tanmai-gopal",
  "appsmith-abhishek-nayak",
  "hoppscotch-liyas-thomas",
  "chatwoot-pranav-raj",
  "signoz-pranay-prateek",
  "portkey-rohit-agarwal",
  "keploy-neha-gupta",
  "zerodha-kailash-nadh",
  "razorpay-harshil-mathur",
  "peerlist-yogini-bende",
  "neysa-sharad-sanghi",
  "pixxel-awais-ahmed",
];

async function main(): Promise<void> {
  const all = getAllStartups();
  const sample = BENCHMARK_IDS.map((id) => all.find((s) => s.id === id)).filter(
    (s): s is NonNullable<typeof s> => Boolean(s)
  );

  console.log(`Running live multi-signal discovery & verification benchmark on ${sample.length} Indian startups...\n`);

  const results = [];
  for (const founder of sample) {
    const report = await verifyFounderEmailDomain(founder, {
      runPublicProbes: true,
      runSmtpProbe: true,
    });
    results.push({
      founderId: founder.id,
      founderName: founder.founderName,
      startupName: founder.startupName,
      domain: founder.domain,
      stage: founder.stage,
      topCandidate: report.candidates[0]?.email ?? "",
      topProbability: report.candidates[0]?.probability ?? 0,
      hasMx: report.hasMx,
      mailProvider: report.mailProvider,
      hasSpf: report.hasSpf,
      hasDmarc: report.hasDmarc,
      publicWebsiteEmails: report.websiteSignals.publicEmailsFound,
      githubOrg: report.githubSignals.orgChecked,
      githubDomainEmails: report.githubSignals.publicDomainEmailsFound,
      smtpStatus: report.smtpProbe.status,
      overallConfidence: report.overallConfidence,
    });

    console.log(
      `${founder.startupName.padEnd(14)} | MX:${report.hasMx ? "Y" : "N"} | ${report.mailProvider.padEnd(16)} | Web:${report.websiteSignals.publicEmailsFound.length} | GH:${report.githubSignals.publicDomainEmailsFound.length} | SMTP:${report.smtpProbe.status.padEnd(16)} | ${report.candidates[0]?.email}`
    );
  }

  const summary = {
    generatedAt: new Date().toISOString(),
    sampleSize: results.length,
    mxVerifiedCount: results.filter((r) => r.hasMx).length,
    spfConfiguredCount: results.filter((r) => r.hasSpf).length,
    dmarcConfiguredCount: results.filter((r) => r.hasDmarc).length,
    websiteSignalsFoundCount: results.filter((r) => r.publicWebsiteEmails.length > 0).length,
    githubSignalsFoundCount: results.filter((r) => r.githubDomainEmails.length > 0).length,
    smtpOutcomes: results.reduce<Record<string, number>>((acc, r) => {
      acc[r.smtpStatus] = (acc[r.smtpStatus] ?? 0) + 1;
      return acc;
    }, {}),
    providers: results.reduce<Record<string, number>>((acc, r) => {
      acc[r.mailProvider] = (acc[r.mailProvider] ?? 0) + 1;
      return acc;
    }, {}),
    results,
  };

  const outPath = path.resolve(process.cwd(), "src/data/verification-benchmark.json");
  fs.writeFileSync(outPath, JSON.stringify(summary, null, 2) + "\n", "utf-8");
  console.log("\nSaved empirical benchmark to src/data/verification-benchmark.json");
  console.log("Summary:", {
    sampleSize: summary.sampleSize,
    mxVerifiedCount: summary.mxVerifiedCount,
    spfConfiguredCount: summary.spfConfiguredCount,
    dmarcConfiguredCount: summary.dmarcConfiguredCount,
    websiteSignalsFoundCount: summary.websiteSignalsFoundCount,
    githubSignalsFoundCount: summary.githubSignalsFoundCount,
    smtpOutcomes: summary.smtpOutcomes,
    providers: summary.providers,
  });
}

void main();
