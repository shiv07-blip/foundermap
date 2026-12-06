import type { EmailAngle, EmailDraft, RankedMatch, UserProfile } from "@/types";
import { countWords } from "@/lib/utils";

function getFirstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? fullName;
}

function buildGroundedEmail(
  profile: UserProfile,
  match: RankedMatch,
  angle: EmailAngle
): { subject: string; body: string; groundingFacts: string[] } {
  const founder = match.founder;
  const founderFirst = getFirstName(founder.founderName);
  const userFirst = getFirstName(profile.fullName);

  const eduSignal = match.signals.find((s) => s.type === "education");
  const techSignal = match.signals.find((s) => s.type === "tech_stack");
  const citySignal = match.signals.find((s) => s.type === "city");
  const interestSignal = match.signals.find((s) => s.type === "interest");

  const topProject = profile.projects[0];
  const topExperience = profile.pastExperience[0];
  const targetRole = profile.targetRoles[0] ?? "Full-Stack Engineering Intern";
  const topSharedSkills = founder.techStack
    .filter((t) =>
      profile.skills.some((s) => s.toLowerCase() === t.toLowerCase())
    )
    .slice(0, 3);

  const groundingFacts: string[] = [];
  if (eduSignal) groundingFacts.push(eduSignal.detail);
  if (techSignal) groundingFacts.push(techSignal.detail);
  if (citySignal) groundingFacts.push(citySignal.detail);
  if (interestSignal) groundingFacts.push(interestSignal.detail);
  if (topProject) groundingFacts.push(`Your project: ${topProject.name}`);
  groundingFacts.push(`${founder.startupName} milestone: ${founder.recentMilestone}`);

  const introLine = profile.education.institution
    ? `I'm ${profile.fullName}, a ${profile.education.degree}${profile.education.fieldOfStudy ? ` ${profile.education.fieldOfStudy}` : ""} student at ${profile.education.institution}.`
    : `I'm ${profile.fullName}, a full-stack builder based in ${profile.currentCity || "India"}.`;

  const proofLine = topProject
    ? `Recently I shipped ${topProject.name} (${topProject.description.replace(/\.$/, "")})`
    : topExperience
      ? `Most recently I worked as ${topExperience.role} at ${topExperience.company}`
      : `I build full-stack web products with ${profile.skills.slice(0, 3).join(", ")}`;

  let subject = "";
  let body = "";

  if (angle === "shared_background") {
    const connectionHook = eduSignal
      ? `I noticed you also come from ${eduSignal.label} and have been following how you're scaling ${founder.startupName}.`
      : interestSignal
        ? `I've been following ${founder.startupName}'s work in ${founder.sector.toLowerCase()}—especially your focus on ${interestSignal.label.toLowerCase()}.`
        : citySignal
          ? `I'm based in ${founder.city} and have been following ${founder.startupName} closely.`
          : `I've been following ${founder.startupName}'s journey in ${founder.sector} closely.`;

    const subjectTag = eduSignal
      ? eduSignal.label
      : techSignal
        ? techSignal.label
        : founder.sector;

    subject = `${subjectTag} | ${targetRole} interested in ${founder.startupName}`;

    body = [
      `Hi ${founderFirst},`,
      "",
      `${introLine} ${connectionHook}`,
      "",
      `What caught my eye recently was ${founder.recentMilestone.charAt(0).toLowerCase()}${founder.recentMilestone.slice(1)} ${proofLine}${topSharedSkills.length > 0 ? ` using ${topSharedSkills.join(", ")}` : ""}.`,
      "",
      `I'd love to contribute as a ${targetRole} on the ${founder.startupName} team. Would you be open to a quick 15-minute chat next week, or could I share a short product idea I put together?`,
      "",
      `I've attached my resume for context.`,
      "",
      `Best,`,
      `${userFirst}`,
    ].join("\n");
  } else if (angle === "builder_pitch") {
    const stackText =
      topSharedSkills.length > 0
        ? topSharedSkills.join(", ")
        : profile.skills.slice(0, 3).join(", ");

    subject = `Shipping fast in ${stackText} — ${targetRole} for ${founder.startupName}`;

    body = [
      `Hi ${founderFirst},`,
      "",
      `${introLine} I've been digging into ${founder.startupName} (${founder.tagline.replace(/\.$/, "")}) and love how fast your team is shipping.`,
      "",
      `${proofLine}. Because I already work daily with ${stackText}, I could ramp up quickly and help ship high-ownership features from week one.`,
      "",
      `If you're open to bringing on a hungry ${targetRole}, I'd love 15 minutes to show you what I've shipped and learn what's highest priority on your roadmap.`,
      "",
      `Attached my resume for reference.`,
      "",
      `Best,`,
      `${userFirst}`,
    ].join("\n");
  } else {
    // product_insight
    subject = `Quick thought on ${founder.startupName} (${founder.sector})`;

    body = [
      `Hi ${founderFirst},`,
      "",
      `Congrats on the momentum at ${founder.startupName}—saw that ${founder.recentMilestone.charAt(0).toLowerCase()}${founder.recentMilestone.slice(1)}`,
      "",
      `${introLine} ${proofLine}. I'm particularly excited about ${founder.whyWorkHere.charAt(0).toLowerCase()}${founder.whyWorkHere.slice(1)}`,
      "",
      `I'd love to explore joining ${founder.startupName} as a ${targetRole} and help build what's next. Open to a brief 15-minute call next week?`,
      "",
      `Resume attached for context.`,
      "",
      `Best,`,
      `${userFirst}`,
    ].join("\n");
  }

  return { subject, body, groundingFacts: groundingFacts.slice(0, 5) };
}

async function tryGenerateWithOllama(
  profile: UserProfile,
  match: RankedMatch,
  angle: EmailAngle,
  model: string
): Promise<{ subject: string; body: string } | null> {
  const baseUrl = process.env.OLLAMA_BASE_URL ?? "http://localhost:11434";
  const founder = match.founder;

  const prompt = [
    "You are an expert startup career outreach assistant. Write a concise, truthful cold email (95-130 words) from a student/engineer to an Indian startup founder.",
    "STRICT RULES:",
    "- Use ONLY the verified facts below. Never invent shared schools, companies, or achievements.",
    "- Avoid clichés like 'I hope this email finds you well' or 'passionate rockstar'.",
    "- Return ONLY valid JSON with keys: {\"subject\": \"...\", \"body\": \"...\"}.",
    "",
    `ANGLE: ${angle}`,
    `CANDIDATE: ${profile.fullName}, ${profile.education.degree} ${profile.education.fieldOfStudy ?? ""} at ${profile.education.institution}, City: ${profile.currentCity}, Skills: ${profile.skills.join(", ")}, Target role: ${profile.targetRoles.join(", ")}`,
    `CANDIDATE TOP PROJECT: ${profile.projects[0] ? `${profile.projects[0].name} - ${profile.projects[0].description}` : "N/A"}`,
    `FOUNDER: ${founder.founderName}, ${founder.founderRole} at ${founder.startupName} (${founder.city}, ${founder.sector}, ${founder.stage})`,
    `STARTUP SUMMARY: ${founder.productSummary}`,
    `RECENT MILESTONE: ${founder.recentMilestone}`,
    `VERIFIED SHARED SIGNALS: ${match.signals.map((s) => s.detail).join(" | ")}`,
  ].join("\n");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(`${baseUrl}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        prompt,
        stream: false,
        format: "json",
        options: { temperature: 0.4, num_predict: 350 },
      }),
      signal: controller.signal,
    });

    if (!res.ok) return null;
    const data = (await res.json()) as { response?: string };
    if (!data.response) return null;

    const parsed = JSON.parse(data.response) as { subject?: unknown; body?: unknown };
    if (typeof parsed.subject === "string" && typeof parsed.body === "string") {
      return { subject: parsed.subject.trim(), body: parsed.body.trim() };
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function buildProofOfWorkPitch(profile: UserProfile, match: RankedMatch): string[] {
  const { founder } = match;
  const sharedStack = founder.techStack.filter((t) =>
    profile.skills.some((s) => s.toLowerCase() === t.toLowerCase())
  );
  const stackStr =
    sharedStack.length > 0
      ? sharedStack.slice(0, 3).join("/")
      : profile.skills.slice(0, 3).join("/");
  const topProject = profile.projects[0];

  return [
    `Ship a focused Week-1 prototype or PR aligned with ${founder.startupName}'s ${founder.hiringFocus[0]?.toLowerCase() ?? "product engineering"} roadmap using ${stackStr}.`,
    `Run a 48-hour UX & latency teardown on ${founder.domain} onboarding flows and share 3 concrete, code-ready improvements before any formal interview.`,
    topProject
      ? `Bring hands-on lessons from building ${topProject.name} directly into ${founder.startupName}'s ${founder.sector} workflow.`
      : `Own end-to-end delivery across frontend, APIs, and observability so the core team ships faster without hand-holding.`,
  ];
}

export async function generatePersonalizedEmail(params: {
  profile: UserProfile;
  match: RankedMatch;
  angle: EmailAngle;
  preferOllama?: boolean;
  ollamaModel?: string;
}): Promise<EmailDraft> {
  const { profile, match, angle, preferOllama = false } = params;
  const requestedModel = params.ollamaModel ?? process.env.OLLAMA_MODEL ?? "llama3.2";

  const grounded = buildGroundedEmail(profile, match, angle);
  const proofOfWorkPitch = buildProofOfWorkPitch(profile, match);
  let subject = grounded.subject;
  let body = grounded.body;
  let generatorMode: EmailDraft["generatorMode"] = "grounded_nlg";
  let modelName = "FounderMap Grounded-NLG v1 (Zero-Key Open Source)";

  if (preferOllama) {
    const ollamaResult = await tryGenerateWithOllama(profile, match, angle, requestedModel);
    if (ollamaResult && ollamaResult.subject.length >= 5 && ollamaResult.body.length >= 40) {
      subject = ollamaResult.subject;
      body = ollamaResult.body;
      generatorMode = "ollama";
      modelName = `Ollama (${requestedModel})`;
    }
  }

  const now = new Date().toISOString();
  return {
    id: `draft_${match.founder.id}_${Date.now()}`,
    founderId: match.founder.id,
    subject,
    body,
    angle,
    generatorMode,
    modelName,
    groundingFacts: grounded.groundingFacts,
    proofOfWorkPitch,
    wordCount: countWords(body),
    createdAt: now,
    updatedAt: now,
  };
}
