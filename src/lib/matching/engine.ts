import type {
  FundingStage,
  IndianCity,
  MatchSignal,
  RankedMatch,
  StartupFounder,
  StartupSector,
  UserProfile,
} from "@/types";
import { normalizeString } from "@/lib/utils";

const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "into",
  "across",
  "built",
  "building",
  "india",
  "indian",
  "startup",
  "startups",
  "team",
  "using",
  "platform",
  "modern",
  "first",
  "over",
  "more",
  "your",
  "their",
  "have",
  "has",
  "are",
  "was",
  "were",
  "who",
  "what",
  "where",
  "work",
  "working",
]);

function tokenize(text: string): string[] {
  return normalizeString(text)
    .split(/[^a-z0-9+#.]+/)
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token));
}

function buildTfIdfVectors(documents: string[]): Array<Map<string, number>> {
  const tokenizedDocs = documents.map(tokenize);
  const docCount = tokenizedDocs.length;
  const df = new Map<string, number>();

  for (const tokens of tokenizedDocs) {
    const unique = new Set(tokens);
    for (const token of unique) {
      df.set(token, (df.get(token) ?? 0) + 1);
    }
  }

  return tokenizedDocs.map((tokens) => {
    const tf = new Map<string, number>();
    for (const token of tokens) {
      tf.set(token, (tf.get(token) ?? 0) + 1);
    }
    const vec = new Map<string, number>();
    const total = Math.max(tokens.length, 1);
    for (const [term, count] of tf.entries()) {
      const termFreq = count / total;
      const invDocFreq = Math.log((docCount + 1) / ((df.get(term) ?? 0) + 1)) + 1;
      vec.set(term, termFreq * invDocFreq);
    }
    return vec;
  });
}

function cosineSimilarity(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const val of a.values()) {
    normA += val * val;
  }
  for (const val of b.values()) {
    normB += val * val;
  }
  if (normA === 0 || normB === 0) return 0;

  for (const [term, valA] of a.entries()) {
    const valB = b.get(term);
    if (valB !== undefined) {
      dot += valA * valB;
    }
  }

  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function extractCollegeGroup(institution: string): string | null {
  const lower = institution.toLowerCase();
  if (/\biit\b|indian institute of technology/.test(lower)) return "IIT";
  if (/\biiit\b|international institute of information technology/.test(lower)) return "IIIT";
  if (/\bnit\b|national institute of technology/.test(lower)) return "NIT";
  if (/\bbits\b|birla institute/.test(lower)) return "BITS";
  return null;
}

function profileToDocument(profile: UserProfile): string {
  return [
    profile.bioSummary,
    profile.education.institution,
    profile.education.fieldOfStudy ?? "",
    profile.skills.join(" "),
    profile.interests.join(" "),
    profile.outsideActivities.join(" "),
    profile.targetRoles.join(" "),
    profile.targetSectors.join(" "),
    profile.projects.map((p) => `${p.name} ${p.description} ${p.techStack.join(" ")}`).join(" "),
    profile.pastExperience
      .map((e) => `${e.role} ${e.company} ${e.description ?? ""}`)
      .join(" "),
  ].join(" ");
}

function founderToDocument(founder: StartupFounder): string {
  return [
    founder.startupName,
    founder.sector,
    founder.tagline,
    founder.productSummary,
    founder.whyWorkHere,
    founder.recentMilestone,
    founder.techStack.join(" "),
    founder.hiringFocus.join(" "),
    founder.founderInterests.join(" "),
    founder.founderEducation.map((e) => `${e.institution} ${e.degree}`).join(" "),
    founder.founderExperience.map((e) => `${e.role} ${e.company} ${e.description ?? ""}`).join(" "),
  ].join(" ");
}

export interface MatchFilterOptions {
  sector?: StartupSector;
  city?: IndianCity;
  stage?: FundingStage;
  query?: string;
}

export function rankFoundersForProfile(
  profile: UserProfile,
  founders: StartupFounder[],
  filters?: MatchFilterOptions
): RankedMatch[] {
  const userDoc = profileToDocument(profile);
  const corpusDocs = [userDoc, ...founders.map(founderToDocument)];
  const vectors = buildTfIdfVectors(corpusDocs);
  const userVector = vectors[0] ?? new Map<string, number>();

  const userInstitutionNorm = normalizeString(profile.education.institution);
  const userCollegeGroup = extractCollegeGroup(profile.education.institution);
  const userCities = new Set(
    [profile.currentCity, profile.hometown]
      .filter(Boolean)
      .map((c) => normalizeString(c))
  );
  const userSkillsLower = new Map(
    profile.skills.map((s) => [normalizeString(s), s])
  );
  const userInterestsCombined = normalizeString(
    [...profile.interests, ...profile.outsideActivities, profile.bioSummary].join(" ")
  );
  const userRolesLower = profile.targetRoles.map(normalizeString);

  const scored: RankedMatch[] = founders.map((founder, idx) => {
    const signals: MatchSignal[] = [];
    let structuredPts = 0;
    let hiringFitPts = 0;

    // 1. Alma Mater / Education overlap
    let exactAlmaMater = false;
    let sameNetwork = false;
    let matchedInst = "";

    for (const edu of founder.founderEducation) {
      const fInstNorm = normalizeString(edu.institution);
      if (
        userInstitutionNorm.length >= 4 &&
        (fInstNorm.includes(userInstitutionNorm) || userInstitutionNorm.includes(fInstNorm))
      ) {
        exactAlmaMater = true;
        matchedInst = edu.institution;
        break;
      }
      const fGroup = extractCollegeGroup(edu.institution);
      if (userCollegeGroup && fGroup && userCollegeGroup === fGroup) {
        sameNetwork = true;
        matchedInst = edu.institution;
      }
    }

    if (exactAlmaMater) {
      structuredPts += 24;
      signals.push({
        type: "education",
        label: matchedInst,
        detail: `Shared alma mater: both attended ${matchedInst}`,
        weight: 24,
      });
    } else if (sameNetwork && userCollegeGroup) {
      structuredPts += 9;
      signals.push({
        type: "education",
        label: `${userCollegeGroup} Alumni Network`,
        detail: `Shared ${userCollegeGroup} alumni background (${matchedInst})`,
        weight: 9,
      });
    }

    // 2. City / Geography overlap
    const founderCityNorm = normalizeString(founder.city);
    if (userCities.has(founderCityNorm)) {
      structuredPts += 11;
      signals.push({
        type: "city",
        label: founder.city,
        detail: `Same ecosystem hub: ${founder.city}`,
        weight: 11,
      });
    } else if (founder.city === "Remote (India)") {
      structuredPts += 7;
      signals.push({
        type: "city",
        label: "Remote-First India",
        detail: "Remote-first async culture open across India",
        weight: 7,
      });
    }

    // 3. Sector alignment
    if (profile.targetSectors.includes(founder.sector)) {
      structuredPts += 11;
      signals.push({
        type: "sector",
        label: founder.sector,
        detail: `Matches your target sector (${founder.sector})`,
        weight: 11,
      });
    }

    // 4. Tech stack overlap
    const sharedTech: string[] = [];
    for (const tech of founder.techStack) {
      const normTech = normalizeString(tech);
      if (userSkillsLower.has(normTech)) {
        sharedTech.push(tech);
      }
    }
    if (sharedTech.length > 0) {
      const techWeight = Math.min(16, sharedTech.length * 4);
      structuredPts += techWeight;
      signals.push({
        type: "tech_stack",
        label: sharedTech.slice(0, 2).join(" + "),
        detail: `Shared production stack: ${sharedTech.join(", ")}`,
        weight: techWeight,
      });
    }

    // 5. Shared interests & themes
    const sharedInterests = founder.founderInterests.filter((interest) => {
      const tokens = tokenize(interest);
      return tokens.some((tok) => userInterestsCombined.includes(tok));
    });
    if (sharedInterests.length > 0) {
      const interestWeight = Math.min(12, sharedInterests.length * 5);
      structuredPts += interestWeight;
      signals.push({
        type: "interest",
        label: sharedInterests[0] ?? "Shared Focus",
        detail: `Common builder theme: ${sharedInterests.slice(0, 2).join(" & ")}`,
        weight: interestWeight,
      });
    }

    // 6. Hiring & Stage responsiveness fit
    const matchingRoles = founder.hiringFocus.filter((focus) => {
      const normFocus = normalizeString(focus);
      return userRolesLower.some(
        (role) =>
          normFocus.includes(role) ||
          role.includes(normFocus) ||
          (role.includes("full") && normFocus.includes("full")) ||
          (role.includes("ai") && normFocus.includes("ai"))
      );
    });
    if (matchingRoles.length > 0) {
      const rolePts = Math.min(14, 8 + matchingRoles.length * 3);
      hiringFitPts += rolePts;
      signals.push({
        type: "role_fit",
        label: `${matchingRoles[0]} Fit`,
        detail: `Actively hires for ${matchingRoles.join(", ")}`,
        weight: rolePts,
      });
    }

    // Early-stage founder cold-email responsiveness boost
    if (founder.stage === "Pre-Seed" || founder.stage === "Seed") {
      hiringFitPts += 6;
    } else if (founder.stage === "Series A") {
      hiringFitPts += 4;
    } else {
      hiringFitPts += 2;
    }

    // 7. TF-IDF Semantic Similarity
    const founderVector = vectors[idx + 1] ?? new Map<string, number>();
    const rawCosine = cosineSimilarity(userVector, founderVector);
    const semanticPts = Math.min(25, Math.round(rawCosine * 85));

    if (semanticPts >= 8) {
      signals.push({
        type: "semantic",
        label: "High Profile Affinity",
        detail: `Strong semantic overlap between your projects/bio and ${founder.startupName}'s product`,
        weight: semanticPts,
      });
    }

    const cappedStructured = Math.min(55, structuredPts);
    const cappedHiring = Math.min(20, hiringFitPts);
    const totalScore = Math.min(99, Math.max(24, cappedStructured + cappedHiring + semanticPts));

    signals.sort((a, b) => b.weight - a.weight);

    const primaryConnection: MatchSignal = signals[0] ?? {
      type: "sector",
      label: founder.sector,
      detail: `Curated high-growth Indian ${founder.sector} startup`,
      weight: 5,
    };

    return {
      founder,
      rank: 0,
      score: totalScore,
      primaryConnection,
      signals,
      scoreBreakdown: {
        structured: cappedStructured,
        semantic: semanticPts,
        hiringFit: cappedHiring,
      },
    };
  });

  // Sort deterministically: score desc, then structured desc, then startup name asc
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.scoreBreakdown.structured !== a.scoreBreakdown.structured) {
      return b.scoreBreakdown.structured - a.scoreBreakdown.structured;
    }
    return a.founder.startupName.localeCompare(b.founder.startupName);
  });

  // Assign global rank before applying optional UI filters so ranks remain meaningful
  const globallyRanked = scored.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));

  if (!filters) return globallyRanked;

  const queryLower = filters.query?.trim().toLowerCase() ?? "";
  return globallyRanked.filter((match) => {
    const f = match.founder;
    if (filters.sector && f.sector !== filters.sector) return false;
    if (filters.city && f.city !== filters.city) return false;
    if (filters.stage && f.stage !== filters.stage) return false;
    if (queryLower) {
      const searchable = [
        f.founderName,
        f.startupName,
        f.sector,
        f.city,
        f.tagline,
        f.techStack.join(" "),
        match.signals.map((s) => s.label).join(" "),
      ]
        .join(" ")
        .toLowerCase();
      if (!searchable.includes(queryLower)) return false;
    }
    return true;
  });
}
