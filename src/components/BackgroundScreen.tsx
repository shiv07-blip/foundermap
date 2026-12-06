"use client";

import React, { useRef, useState } from "react";
import {
  ArrowRight,
  Briefcase,
  Check,
  CheckCircle2,
  FileText,
  GraduationCap,
  MapPin,
  Plus,
  RotateCcw,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { SAMPLE_USER_PROFILE } from "@/data/sample-profile";
import type { StartupSector, UserProfile } from "@/types";
import { useApp } from "./AppProvider";
import { cn } from "@/lib/utils";

const ALL_SECTORS: StartupSector[] = [
  "AI & LLMs",
  "Developer Tools",
  "Consumer Tech",
  "Fintech",
  "B2B SaaS",
  "DeepTech & Space",
  "Climate & Mobility",
  "HealthTech",
];

const CITIES = [
  "Bengaluru",
  "Delhi NCR",
  "Mumbai",
  "Hyderabad",
  "Pune",
  "Chennai",
  "Remote (India)",
];

export function BackgroundScreen() {
  const {
    profile,
    setProfile,
    setHasCompletedOnboarding,
    refreshMatches,
    setActiveTab,
    isRanking,
    resetDemoState,
  } = useApp();

  const [step, setStep] = useState<number>(0);
  const [uploadStatus, setUploadStatus] = useState<string>("");
  const [uploadError, setUploadError] = useState<string>("");
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [pasteMode, setPasteMode] = useState<boolean>(false);
  const [pastedText, setPastedText] = useState<string>("");
  const [newSkill, setNewSkill] = useState<string>("");
  const [newInterest, setNewInterest] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const steps = [
    { num: 1, label: "Resume" },
    { num: 2, label: "Background" },
    { num: 3, label: "Interests" },
    { num: 4, label: "What we read" },
  ];

  async function handleFileUpload(file: File) {
    setUploadError("");
    setUploadStatus("");
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/parse-resume", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json()) as {
        extracted?: Partial<UserProfile>;
        charactersParsed?: number;
        error?: string;
      };
      if (!res.ok || !json.extracted) {
        setUploadError(json.error ?? "Failed to parse resume file.");
        return;
      }
      mergeExtractedProfile(json.extracted);
      setUploadStatus(
        `Parsed ${file.name} (${json.charactersParsed ?? 0} chars) locally with zero API keys.`
      );
    } catch {
      setUploadError("Could not parse file. Try a text-selectable PDF or .txt file.");
    } finally {
      setIsUploading(false);
    }
  }

  async function handlePasteExtract() {
    if (pastedText.trim().length < 25) {
      setUploadError("Please paste at least a short resume or bio snippet.");
      return;
    }
    setUploadError("");
    setIsUploading(true);
    try {
      const res = await fetch("/api/parse-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: pastedText, fileName: "pasted-resume.txt" }),
      });
      const json = (await res.json()) as {
        extracted?: Partial<UserProfile>;
        error?: string;
      };
      if (!res.ok || !json.extracted) {
        setUploadError(json.error ?? "Failed to extract facts.");
        return;
      }
      mergeExtractedProfile(json.extracted);
      setUploadStatus("Extracted structured facts from pasted text.");
      setPasteMode(false);
    } finally {
      setIsUploading(false);
    }
  }

  function mergeExtractedProfile(extracted: Partial<UserProfile>) {
    setProfile((prev) => ({
      ...prev,
      ...extracted,
      education: extracted.education ?? prev.education,
      skills: extracted.skills && extracted.skills.length > 0 ? extracted.skills : prev.skills,
      pastExperience:
        extracted.pastExperience && extracted.pastExperience.length > 0
          ? extracted.pastExperience
          : prev.pastExperience,
      projects:
        extracted.projects && extracted.projects.length > 0 ? extracted.projects : prev.projects,
      targetSectors:
        extracted.targetSectors && extracted.targetSectors.length > 0
          ? extracted.targetSectors
          : prev.targetSectors,
      targetRoles:
        extracted.targetRoles && extracted.targetRoles.length > 0
          ? extracted.targetRoles
          : prev.targetRoles,
    }));
  }

  function toggleSector(sector: StartupSector) {
    setProfile((prev) => {
      const exists = prev.targetSectors.includes(sector);
      const next = exists
        ? prev.targetSectors.filter((s) => s !== sector)
        : [...prev.targetSectors, sector];
      return {
        ...prev,
        targetSectors: next.length > 0 ? next : [sector],
      };
    });
  }

  function addSkill() {
    const trimmed = newSkill.trim();
    if (!trimmed) return;
    setProfile((prev) => ({
      ...prev,
      skills: prev.skills.includes(trimmed) ? prev.skills : [...prev.skills, trimmed],
    }));
    setNewSkill("");
  }

  function removeSkill(skill: string) {
    setProfile((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skill),
    }));
  }

  function addInterest() {
    const trimmed = newInterest.trim();
    if (!trimmed) return;
    setProfile((prev) => ({
      ...prev,
      interests: prev.interests.includes(trimmed) ? prev.interests : [...prev.interests, trimmed],
    }));
    setNewInterest("");
  }

  function removeInterest(interest: string) {
    setProfile((prev) => ({
      ...prev,
      interests: prev.interests.filter((item) => item !== interest),
    }));
  }

  async function handleFinishAndRank() {
    setHasCompletedOnboarding(true);
    await refreshMatches(profile);
    setActiveTab("people");
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Mapped-style clean hero header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
            <Sparkles className="h-3.5 w-3.5" />
            Step 1 of 5 · Mapped-inspired onboarding
          </span>
          <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Add your background
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Upload your CV and answer a few quick prompts. FounderMap extracts verified facts to
            rank Indian startup founders and draft honest cold emails—with zero hallucinations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setProfile(SAMPLE_USER_PROFILE);
              setUploadStatus("Loaded sample Founding Full-Stack Intern profile.");
              setStep(3);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-brand-600" />
            Load Sample Profile
          </button>
          <button
            type="button"
            onClick={resetDemoState}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-700"
            title="Reset saved profile and drafts"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Stepper track */}
      <div className="card-surface p-4 sm:p-6">
        <div className="mb-6 flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
          {steps.map((s, idx) => {
            const isCurrent = step === idx;
            const isDone = step > idx;
            return (
              <button
                key={s.label}
                type="button"
                onClick={() => setStep(idx)}
                className="group flex flex-1 items-center gap-2 text-left"
              >
                <span
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                    isCurrent
                      ? "bg-slate-900 text-white"
                      : isDone
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 text-slate-500 group-hover:bg-slate-200"
                  )}
                >
                  {isDone ? <Check className="h-3.5 w-3.5" /> : s.num}
                </span>
                <span
                  className={cn(
                    "hidden text-xs font-medium sm:inline",
                    isCurrent ? "text-slate-900" : "text-slate-500"
                  )}
                >
                  {s.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* STEP 0: Resume Upload */}
        {step === 0 && (
          <div className="mx-auto max-w-2xl space-y-5 py-2">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Hey, upload your resume.</h2>
              <p className="mt-1 text-sm text-slate-500">
                Parsed 100% locally via open-source <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-xs">unpdf</code>—nothing leaves your server or touches paid APIs.
              </p>
            </div>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const dropped = e.dataTransfer.files[0];
                if (dropped) void handleFileUpload(dropped);
              }}
              onClick={() => fileInputRef.current?.click()}
              className="group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-6 py-10 text-center transition hover:border-brand-500 hover:bg-brand-50/30"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.md"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFileUpload(file);
                }}
              />
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-brand-600 shadow-sm ring-1 ring-slate-200 transition group-hover:scale-105">
                {profile.resumeFileName ? (
                  <FileText className="h-6 w-6" />
                ) : (
                  <Upload className="h-6 w-6" />
                )}
              </span>
              <p className="mt-3 text-sm font-semibold text-slate-900">
                {isUploading
                  ? "Extracting structured facts..."
                  : profile.resumeFileName
                    ? profile.resumeFileName
                    : "Drag and drop your resume PDF, or click to browse"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Supports .pdf, .txt, .md (up to 5 MB)
              </p>
            </div>

            {uploadStatus && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{uploadStatus}</span>
              </div>
            )}

            {uploadError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {uploadError}
              </div>
            )}

            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setPasteMode((prev) => !prev)}
                className="text-xs font-medium text-brand-600 hover:text-brand-700"
              >
                {pasteMode ? "Hide text paste box" : "Or paste plain-text resume instead"}
              </button>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
              >
                Continue
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {pasteMode && (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <textarea
                  rows={5}
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  placeholder="Paste your resume text here (education, internships, projects, skills)..."
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-brand-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handlePasteExtract()}
                  disabled={isUploading}
                  className="rounded-lg bg-brand-600 px-4 py-2 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-50"
                >
                  Extract Facts from Text
                </button>
              </div>
            )}
          </div>
        )}

        {/* STEP 1: Education, City & Role */}
        {step === 1 && (
          <div className="mx-auto max-w-2xl space-y-5 py-2">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Where did you study, and where are you based?
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Shared alma maters and ecosystem hubs (Bengaluru, Delhi NCR, Mumbai) are the
                strongest warm hooks in Indian startup cold outreach.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Full Name
                </label>
                <input
                  type="text"
                  value={profile.fullName}
                  onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Your Test Email (for safe test sends)
                </label>
                <input
                  type="email"
                  value={profile.email}
                  onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                  placeholder="you@gmail.com"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  College / University
                </label>
                <input
                  type="text"
                  value={profile.education.institution}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      education: { ...profile.education, institution: e.target.value },
                    })
                  }
                  placeholder="e.g. IIT Roorkee, BITS Pilani, NIT Trichy"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Degree & Major
                </label>
                <input
                  type="text"
                  value={`${profile.education.degree}${profile.education.fieldOfStudy ? `, ${profile.education.fieldOfStudy}` : ""}`}
                  onChange={(e) => {
                    const [deg, ...rest] = e.target.value.split(",");
                    setProfile({
                      ...profile,
                      education: {
                        ...profile.education,
                        degree: deg?.trim() || "B.Tech",
                        fieldOfStudy: rest.join(",").trim() || undefined,
                      },
                    });
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Preferred Startup Hub
                </label>
                <select
                  value={profile.currentCity}
                  onChange={(e) => setProfile({ ...profile, currentCity: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                >
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Hometown
                </label>
                <input
                  type="text"
                  value={profile.hometown}
                  onChange={(e) => setProfile({ ...profile, hometown: e.target.value })}
                  placeholder="e.g. Delhi NCR, Pune, Jaipur"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setStep(0)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
              >
                Continue
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Sectors, Roles & What You Spend Real Time On */}
        {step === 2 && (
          <div className="mx-auto max-w-2xl space-y-5 py-2">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                What do you build and care about outside classes or work?
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Pick the Indian startup sectors you want to target and tell us what you genuinely
                love building.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-slate-700">
                Target Startup Sectors
              </label>
              <div className="flex flex-wrap gap-2">
                {ALL_SECTORS.map((sector) => {
                  const active = profile.targetSectors.includes(sector);
                  return (
                    <button
                      key={sector}
                      type="button"
                      onClick={() => toggleSector(sector)}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-xs font-medium transition",
                        active
                          ? "border-brand-600 bg-brand-50 text-brand-700"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                      )}
                    >
                      {sector}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Target Roles (comma separated)
              </label>
              <input
                type="text"
                value={profile.targetRoles.join(", ")}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    targetRoles: e.target.value
                      .split(",")
                      .map((r) => r.trim())
                      .filter(Boolean),
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Short Builder Bio & Outside Interests
              </label>
              <textarea
                rows={4}
                value={profile.bioSummary}
                onChange={(e) => setProfile({ ...profile, bioSummary: e.target.value })}
                placeholder="Tell founders what you love shipping, hackathons, open-source contributions, or product obsessions..."
                className="w-full rounded-xl border border-slate-200 p-3.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
              >
                Review What We Read
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Mapped's signature "What FounderMap read" review screen */}
        {step === 3 && (
          <div className="space-y-6 py-1">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">What FounderMap read</h2>
                <p className="text-sm text-slate-500">
                  Every match score and personalized cold email is grounded strictly in these
                  verified facts. Edit anything before ranking founders.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Zero-Hallucination Grounding Active
              </span>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {/* Left: From your resume */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  From your resume
                </p>
                <div className="mt-4 space-y-4">
                  <div className="flex items-start gap-3">
                    <GraduationCap className="mt-0.5 h-4 w-4 text-brand-600" />
                    <div>
                      <p className="text-xs text-slate-500">School & Major</p>
                      <p className="text-sm font-semibold text-slate-900">
                        {profile.education.institution}
                      </p>
                      <p className="text-xs text-slate-600">
                        {profile.education.degree}
                        {profile.education.fieldOfStudy
                          ? ` · ${profile.education.fieldOfStudy}`
                          : ""}
                        {profile.education.years ? ` (${profile.education.years})` : ""}
                      </p>
                    </div>
                  </div>

                  {profile.projects.length > 0 && (
                    <div className="flex items-start gap-3">
                      <Sparkles className="mt-0.5 h-4 w-4 text-brand-600" />
                      <div className="space-y-1.5">
                        <p className="text-xs text-slate-500">Featured Shipped Projects</p>
                        {profile.projects.map((p) => (
                          <div key={p.name} className="rounded-xl bg-white p-2.5 ring-1 ring-slate-200/80">
                            <p className="text-xs font-semibold text-slate-900">{p.name}</p>
                            <p className="mt-0.5 text-xs text-slate-600">{p.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {profile.pastExperience.length > 0 && (
                    <div className="flex items-start gap-3">
                      <Briefcase className="mt-0.5 h-4 w-4 text-brand-600" />
                      <div className="space-y-1.5">
                        <p className="text-xs text-slate-500">Past Experience</p>
                        {profile.pastExperience.map((exp) => (
                          <p key={`${exp.role}-${exp.company}`} className="text-xs text-slate-700">
                            <span className="font-semibold text-slate-900">{exp.role}</span> at{" "}
                            {exp.company}{" "}
                            <span className="text-slate-400">({exp.period})</span>
                          </p>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="mb-2 text-xs text-slate-500">Technical Skills</p>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.skills.map((skill) => (
                        <span
                          key={skill}
                          className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200"
                        >
                          {skill}
                          <button
                            type="button"
                            onClick={() => removeSkill(skill)}
                            aria-label={`Remove ${skill}`}
                            className="text-slate-400 hover:text-rose-500"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="mt-2.5 flex gap-1.5">
                      <input
                        type="text"
                        value={newSkill}
                        onChange={(e) => setNewSkill(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addSkill();
                          }
                        }}
                        placeholder="Add skill (e.g. Go, Rust, PyTorch)..."
                        className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={addSkill}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                      >
                        <Plus className="h-3 w-3" />
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: From your answers */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  From your answers
                </p>
                <div className="mt-4 space-y-4">
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 text-brand-600" />
                    <div>
                      <p className="text-xs text-slate-500">Location & Hub</p>
                      <p className="text-sm font-semibold text-slate-900">
                        {profile.currentCity}
                        {profile.hometown && profile.hometown !== profile.currentCity
                          ? ` · Hometown: ${profile.hometown}`
                          : ""}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 text-xs text-slate-500">Target Roles</p>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.targetRoles.map((role) => (
                        <span
                          key={role}
                          className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700"
                        >
                          {role}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 text-xs text-slate-500">Target Startup Sectors</p>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.targetSectors.map((sector) => (
                        <span
                          key={sector}
                          className="rounded-full bg-slate-900 px-2.5 py-1 text-xs font-medium text-white"
                        >
                          {sector}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-xs text-slate-500">Builder Interests & Themes</p>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.interests.map((interest) => (
                        <span
                          key={interest}
                          className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200"
                        >
                          {interest}
                          <button
                            type="button"
                            onClick={() => removeInterest(interest)}
                            aria-label={`Remove ${interest}`}
                            className="text-slate-400 hover:text-rose-500"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="mt-2.5 flex gap-1.5">
                      <input
                        type="text"
                        value={newInterest}
                        onChange={(e) => setNewInterest(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addInterest();
                          }
                        }}
                        placeholder="Add interest (e.g. Voice AI, Space Tech)..."
                        className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={addInterest}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                      >
                        <Plus className="h-3 w-3" />
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-5 sm:flex-row">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                ← Edit answers
              </button>
              <button
                type="button"
                disabled={isRanking}
                onClick={() => void handleFinishAndRank()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-60 sm:w-auto"
              >
                {isRanking ? "Ranking Indian Founders..." : "Find Ranked Indian Founders"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
