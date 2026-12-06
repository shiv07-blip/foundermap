/* eslint-disable no-console */
import { getAllStartups } from "../src/data/startups";
import { verifyFounderEmailDomain } from "../src/lib/email-finder/verifier";

async function main(): Promise<void> {
  const startups = getAllStartups();
  const ids = new Set<string>();
  const domains = new Set<string>();
  const sectorCounts: Record<string, number> = {};
  const cityCounts: Record<string, number> = {};

  for (const s of startups) {
    if (ids.has(s.id)) throw new Error(`Duplicate ID: ${s.id}`);
    if (domains.has(s.domain)) throw new Error(`Duplicate domain: ${s.domain}`);
    ids.add(s.id);
    domains.add(s.domain);
    sectorCounts[s.sector] = (sectorCounts[s.sector] ?? 0) + 1;
    cityCounts[s.city] = (cityCounts[s.city] ?? 0) + 1;
  }

  console.log(`Dataset schema valid: ${startups.length} unique Indian startups & founders.`);
  console.log("Sectors:", sectorCounts);
  console.log("Cities:", cityCounts);

  if (process.argv.includes("--dns")) {
    console.log("\nRunning live DNS/MX verification on sample of 10 domains...");
    let verified = 0;
    const providerCounts: Record<string, number> = {};
    for (const s of startups.slice(0, 10)) {
      const report = await verifyFounderEmailDomain(s);
      if (report.hasMx) verified++;
      providerCounts[report.mailProvider] = (providerCounts[report.mailProvider] ?? 0) + 1;
      console.log(
        `  ${report.hasMx ? "PASS" : "WARN"} ${s.domain.padEnd(20)} | ${report.mailProvider.padEnd(20)} | Top guess: ${report.candidates[0]?.email ?? "n/a"}`
      );
    }
    console.log(`\nLive MX verified: ${verified}/10 | Providers:`, providerCounts);
  }
}

void main();
