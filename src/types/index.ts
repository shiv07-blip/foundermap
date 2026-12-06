export type IndianCity =
  | "Bengaluru"
  | "Delhi NCR"
  | "Mumbai"
  | "Hyderabad"
  | "Pune"
  | "Chennai"
  | "Remote (India)";

export type StartupSector =
  | "AI & LLMs"
  | "Developer Tools"
  | "Consumer Tech"
  | "Fintech"
  | "B2B SaaS"
  | "DeepTech & Space"
  | "Climate & Mobility"
  | "HealthTech";

export type FundingStage =
  | "Pre-Seed"
  | "Seed"
  | "Series A"
  | "Series B"
  | "Growth / Bootstrapped";

export type EmailPatternHint =
  | "first@domain"
  | "first.last@domain"
  | "f@domain"
  | "firstlast@domain";

export interface EducationEntry {
  institution: string;
  degree: string;
  fieldOfStudy?: string;
  years?: string;
}

export interface ExperienceEntry {
  role: string;
  company: string;
  period: string;
  description?: string;
}

export interface ProjectEntry {
  name: string;
  description: string;
  techStack: string[];
}

export interface UserProfile {
  fullName: string;
  email: string;
  resumeFileName?: string;
  resumeRawText?: string;
  education: EducationEntry;
  hometown: string;
  currentCity: string;
  pastExperience: ExperienceEntry[];
  projects: ProjectEntry[];
  skills: string[];
  interests: string[];
  outsideActivities: string[];
  targetRoles: string[];
  targetSectors: StartupSector[];
  bioSummary: string;
}

export interface StartupFounder {
  id: string;
  founderName: string;
  founderRole: string;
  startupName: string;
  domain: string;
  website: string;
  city: IndianCity;
  sector: StartupSector;
  stage: FundingStage;
  teamSize: string;
  investors: string[];
  tagline: string;
  productSummary: string;
  whyWorkHere: string;
  hiringFocus: string[];
  techStack: string[];
  founderEducation: EducationEntry[];
  founderExperience: ExperienceEntry[];
  founderInterests: string[];
  recentMilestone: string;
  emailPatternHint: EmailPatternHint;
  sourceNote: string;
  linkedinUrl: string;
  twitterHandle?: string;
}

export type MatchSignalType =
  | "education"
  | "city"
  | "sector"
  | "tech_stack"
  | "role_fit"
  | "interest"
  | "semantic";

export interface MatchSignal {
  type: MatchSignalType;
  label: string;
  detail: string;
  weight: number;
}

export interface RankedMatch {
  founder: StartupFounder;
  rank: number;
  score: number;
  primaryConnection: MatchSignal;
  signals: MatchSignal[];
  scoreBreakdown: {
    structured: number;
    semantic: number;
    hiringFit: number;
  };
}

export type EmailAngle = "shared_background" | "builder_pitch" | "product_insight";

export type GeneratorMode = "grounded_nlg" | "ollama";

export interface EmailDraft {
  id: string;
  founderId: string;
  subject: string;
  body: string;
  angle: EmailAngle;
  generatorMode: GeneratorMode;
  modelName: string;
  groundingFacts: string[];
  proofOfWorkPitch: string[];
  wordCount: number;
  createdAt: string;
  updatedAt: string;
}

export type OutreachStatus =
  | "drafted"
  | "test_sent"
  | "replied"
  | "call_scheduled"
  | "follow_up"
  | "archived";

export type DeliveryMode = "ethereal_smtp" | "custom_smtp" | "simulated_rfc822";

export interface OutreachRecord {
  founderId: string;
  status: OutreachStatus;
  draft: EmailDraft;
  testRecipient?: string;
  sentAt?: string;
  previewUrl?: string;
  deliveryMode?: DeliveryMode;
  rawMime?: string;
  followUpDate?: string;
  notes: string;
  updatedAt: string;
}

export interface EmailCandidate {
  email: string;
  pattern: EmailPatternHint;
  probability: number;
  recommended: boolean;
}

export type SmtpProbeStatus =
  | "mailbox_accepted"
  | "catch_all_domain"
  | "mailbox_rejected"
  | "port_25_blocked"
  | "smtp_greylisted"
  | "skipped";

export interface SmtpProbeResult {
  status: SmtpProbeStatus;
  testedEmail: string;
  mxHost?: string;
  responseSummary: string;
}

export interface WebsiteSignalResult {
  checkedUrls: string[];
  publicEmailsFound: string[];
  inferredDomainPattern: EmailPatternHint | null;
}

export interface GitHubSignalResult {
  orgChecked: string | null;
  publicDomainEmailsFound: string[];
  note: string;
}

export interface EmailVerificationReport {
  founderId: string;
  domain: string;
  candidates: EmailCandidate[];
  mxRecords: Array<{ exchange: string; priority: number }>;
  hasMx: boolean;
  mailProvider: string;
  hasSpf: boolean;
  hasDmarc: boolean;
  catchAllRisk: "low" | "medium" | "high";
  verificationStatus: "mx_verified" | "no_mx" | "dns_error";
  websiteSignals: WebsiteSignalResult;
  githubSignals: GitHubSignalResult;
  smtpProbe: SmtpProbeResult;
  overallConfidence: "high" | "medium" | "low";
  checkedAt: string;
  smtpNote: string;
}
