import { describe, expect, it } from "vitest";
import { getAllStartups, getStartupById } from "@/data/startups";
import { SAMPLE_USER_PROFILE } from "@/data/sample-profile";
import { extractStructuredFactsFromResume } from "@/lib/resume/parser";
import { rankFoundersForProfile } from "@/lib/matching/engine";
import {
  calculateVerificationEconomics,
  detectMailProvider,
  generateEmailCandidates,
} from "@/lib/email-finder/verifier";
import { generatePersonalizedEmail } from "@/lib/generator/email-generator";
import { assertSafeTestRecipient } from "@/lib/mailer/test-mailer";

describe("Startup Database Integrity", () => {
  it("loads all curated Indian startups with unique IDs and domains", () => {
    const startups = getAllStartups();
    expect(startups.length).toBeGreaterThanOrEqual(50);

    const ids = new Set(startups.map((s) => s.id));
    const domains = new Set(startups.map((s) => s.domain));
    expect(ids.size).toBe(startups.length);
    expect(domains.size).toBe(startups.length);
  });
});

describe("Resume Parser", () => {
  it("extracts name, email, college, skills, and city from plain text", () => {
    const rawResume = `
      Shivangi Sharma
      shivangi@example.com | Bengaluru, India

      Education
      IIT Roorkee — B.Tech in Computer Science & Engineering (2023 - 2027)

      Experience
      Full-Stack Engineering Intern | Acme AI
      May 2025 - Aug 2025
      Built Next.js, TypeScript, FastAPI, and PostgreSQL dashboards.

      Projects
      FounderMap
      Open-source AI cold-emailing tool using React and Docker.
    `;

    const extracted = extractStructuredFactsFromResume(rawResume, "resume.pdf");
    expect(extracted.fullName).toBe("Shivangi Sharma");
    expect(extracted.email).toBe("shivangi@example.com");
    expect(extracted.education?.institution).toBe("IIT Roorkee");
    expect(extracted.currentCity).toBe("Bengaluru");
    expect(extracted.skills).toEqual(
      expect.arrayContaining(["Next.js", "TypeScript", "FastAPI", "PostgreSQL", "React", "Docker"])
    );
    expect(extracted.projects?.length).toBeGreaterThan(0);
  });
});

describe("Hybrid Matching & Ranking Engine", () => {
  it("ranks founders deterministically and rewards exact alma mater matches", () => {
    const startups = getAllStartups();
    const ranked = rankFoundersForProfile(SAMPLE_USER_PROFILE, startups);

    expect(ranked.length).toBe(startups.length);
    expect(ranked[0]?.rank).toBe(1);

    // Scores should be non-increasing
    for (let i = 1; i < ranked.length; i++) {
      const prev = ranked[i - 1];
      const curr = ranked[i];
      expect(prev && curr && prev.score >= curr.score).toBe(true);
    }

    // IIT Roorkee founder should include an exact alma mater education signal
    const soket = ranked.find((r) => r.founder.id === "soket-ai-abhishek-upperwal");
    expect(soket).toBeDefined();
    expect(soket?.signals.some((s) => s.type === "education" && s.label === "IIT Roorkee")).toBe(
      true
    );
  });

  it("applies sector and city filters cleanly while preserving global ranks", () => {
    const startups = getAllStartups();
    const filtered = rankFoundersForProfile(SAMPLE_USER_PROFILE, startups, {
      sector: "Developer Tools",
      city: "Bengaluru",
    });

    expect(filtered.length).toBeGreaterThan(0);
    for (const match of filtered) {
      expect(match.founder.sector).toBe("Developer Tools");
      expect(match.founder.city).toBe("Bengaluru");
    }
  });
});

describe("Email Finder & Economics", () => {
  it("generates ranked pattern candidates favoring the company hint", () => {
    const candidates = generateEmailCandidates("Vivek Raghavan", "sarvam.ai", "first@domain");
    expect(candidates[0]?.email).toBe("vivek@sarvam.ai");
    expect(candidates[0]?.recommended).toBe(true);
    expect(candidates.some((c) => c.email === "vivek.raghavan@sarvam.ai")).toBe(true);

    const totalProb = candidates.reduce((acc, c) => acc + c.probability, 0);
    expect(totalProb).toBeGreaterThanOrEqual(98);
    expect(totalProb).toBeLessThanOrEqual(102);
  });

  it("identifies common enterprise mail providers from MX hostnames", () => {
    expect(detectMailProvider(["aspmx.l.google.com"])).toBe("Google Workspace");
    expect(detectMailProvider(["example-com.mail.protection.outlook.com"])).toBe("Microsoft 365");
    expect(detectMailProvider(["mx.zoho.in"])).toBe("Zoho Mail");
  });

  it("scales cost per 1,000 founders linearly", () => {
    const at1k = calculateVerificationEconomics(1000);
    const at5k = calculateVerificationEconomics(5000);
    expect(at1k).toHaveLength(3);
    expect(at5k[1]?.costForRequestedUsd).toBeCloseTo((at1k[1]?.costPer1000Usd ?? 0) * 5, 1);
  });
});

describe("Grounded Cold Email Generator", () => {
  it("generates concise, grounded drafts across all three angles without API keys", async () => {
    const startups = getAllStartups();
    const ranked = rankFoundersForProfile(SAMPLE_USER_PROFILE, startups);
    const topMatch = ranked[0];
    expect(topMatch).toBeDefined();
    if (!topMatch) return;

    for (const angle of ["shared_background", "builder_pitch", "product_insight"] as const) {
      const draft = await generatePersonalizedEmail({
        profile: SAMPLE_USER_PROFILE,
        match: topMatch,
        angle,
        preferOllama: false,
      });

      expect(draft.subject.length).toBeGreaterThan(10);
      expect(draft.wordCount).toBeGreaterThanOrEqual(60);
      expect(draft.wordCount).toBeLessThanOrEqual(185);
      expect(draft.groundingFacts.length).toBeGreaterThan(0);
      expect(draft.proofOfWorkPitch.length).toBeGreaterThanOrEqual(3);
      expect(draft.body).toContain(topMatch.founder.startupName);
    }
  });
});

describe("Safe Test-Send Guardrail", () => {
  it("blocks sending to any address on the founder's company domain", () => {
    const sarvam = getStartupById("sarvam-ai-vivek-raghavan");
    expect(sarvam).toBeDefined();
    if (!sarvam) return;

    expect(() => assertSafeTestRecipient("vivek@sarvam.ai", sarvam)).toThrow(/Safety guardrail/i);
    expect(() => assertSafeTestRecipient("shivangi.test@gmail.com", sarvam)).not.toThrow();
  });
});
