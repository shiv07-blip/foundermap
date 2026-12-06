import { z } from "zod";

export const IndianCitySchema = z.enum([
  "Bengaluru",
  "Delhi NCR",
  "Mumbai",
  "Hyderabad",
  "Pune",
  "Chennai",
  "Remote (India)",
]);

export const StartupSectorSchema = z.enum([
  "AI & LLMs",
  "Developer Tools",
  "Consumer Tech",
  "Fintech",
  "B2B SaaS",
  "DeepTech & Space",
  "Climate & Mobility",
  "HealthTech",
]);

export const FundingStageSchema = z.enum([
  "Pre-Seed",
  "Seed",
  "Series A",
  "Series B",
  "Growth / Bootstrapped",
]);

export const EmailPatternHintSchema = z.enum([
  "first@domain",
  "first.last@domain",
  "f@domain",
  "firstlast@domain",
]);

export const EducationEntrySchema = z.object({
  institution: z.string().min(1),
  degree: z.string().min(1),
  fieldOfStudy: z.string().optional(),
  years: z.string().optional(),
});

export const ExperienceEntrySchema = z.object({
  role: z.string().min(1),
  company: z.string().min(1),
  period: z.string().min(1),
  description: z.string().optional(),
});

export const ProjectEntrySchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
  techStack: z.array(z.string()),
});

export const UserProfileSchema = z.object({
  fullName: z.string().min(1),
  email: z.string().email().or(z.literal("")),
  resumeFileName: z.string().optional(),
  resumeRawText: z.string().optional(),
  education: EducationEntrySchema,
  hometown: z.string(),
  currentCity: z.string(),
  pastExperience: z.array(ExperienceEntrySchema),
  projects: z.array(ProjectEntrySchema),
  skills: z.array(z.string()),
  interests: z.array(z.string()),
  outsideActivities: z.array(z.string()),
  targetRoles: z.array(z.string()),
  targetSectors: z.array(StartupSectorSchema),
  bioSummary: z.string(),
});

export const StartupFounderSchema = z.object({
  id: z.string().min(2),
  founderName: z.string().min(2),
  founderRole: z.string().min(2),
  startupName: z.string().min(2),
  domain: z.string().regex(/^[a-z0-9.-]+\.[a-z]{2,}$/i),
  website: z.string().url(),
  city: IndianCitySchema,
  sector: StartupSectorSchema,
  stage: FundingStageSchema,
  teamSize: z.string().min(1),
  investors: z.array(z.string()).min(1),
  tagline: z.string().min(5),
  productSummary: z.string().min(15),
  whyWorkHere: z.string().min(15),
  hiringFocus: z.array(z.string()).min(1),
  techStack: z.array(z.string()).min(1),
  founderEducation: z.array(EducationEntrySchema).min(1),
  founderExperience: z.array(ExperienceEntrySchema).min(1),
  founderInterests: z.array(z.string()).min(1),
  recentMilestone: z.string().min(10),
  emailPatternHint: EmailPatternHintSchema,
  sourceNote: z.string().min(5),
  linkedinUrl: z.string().url(),
  twitterHandle: z.string().optional(),
});

export const MatchRequestSchema = z.object({
  profile: UserProfileSchema,
  sector: StartupSectorSchema.optional(),
  city: IndianCitySchema.optional(),
  stage: FundingStageSchema.optional(),
  query: z.string().optional(),
});

export const GenerateEmailRequestSchema = z.object({
  profile: UserProfileSchema,
  founderId: z.string().min(1),
  angle: z.enum(["shared_background", "builder_pitch", "product_insight"]).default("shared_background"),
  preferOllama: z.boolean().default(false),
  ollamaModel: z.string().optional(),
});

export const VerifyEmailRequestSchema = z.object({
  founderId: z.string().min(1),
});

export const SendTestEmailRequestSchema = z.object({
  founderId: z.string().min(1),
  testRecipient: z.string().email(),
  subject: z.string().min(3).max(200),
  body: z.string().min(20).max(5000),
  senderName: z.string().min(1).max(120),
  resumeFileName: z.string().optional(),
});
