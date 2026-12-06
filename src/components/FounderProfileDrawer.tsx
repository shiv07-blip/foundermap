"use client";

import React, { useEffect, useState } from "react";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Loader2,
  Mail,
  MapPin,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import type { EmailVerificationReport, RankedMatch } from "@/types";
import { useApp } from "./AppProvider";
import { cn } from "@/lib/utils";

interface FounderProfileDrawerProps {
  match: RankedMatch | null;
  onClose: () => void;
}

export function FounderProfileDrawer({ match, onClose }: FounderProfileDrawerProps) {
  const { openFounderInEmails } = useApp();
  const [verification, setVerification] = useState<EmailVerificationReport | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    setVerification(null);
    setIsVerifying(false);
  }, [match?.founder.id]);

  if (!match) return null;
  const { founder } = match;

  async function runVerification() {
    setIsVerifying(true);
    try {
      const res = await fetch("/api/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ founderId: founder.id }),
      });
      if (res.ok) {
        const data = (await res.json()) as { report: EmailVerificationReport };
        setVerification(data.report);
      }
    } finally {
      setIsVerifying(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-xl flex-col overflow-hidden bg-white shadow-2xl"
      >
        {/* Top bar */}
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-slate-900 px-2 py-0.5 text-xs font-semibold text-white">
                Rank #{match.rank}
              </span>
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                {match.score}% match
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                {founder.stage}
              </span>
            </div>
            <h2 className="mt-2 text-xl font-semibold text-slate-900">{founder.founderName}</h2>
            <p className="text-sm text-slate-600">
              {founder.founderRole} at{" "}
              <span className="font-semibold text-slate-900">{founder.startupName}</span>
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {founder.city}
              </span>
              <span className="inline-flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5" />
                {founder.sector} · {founder.teamSize} people
              </span>
              <a
                href={founder.website}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-brand-600 hover:underline"
              >
                {founder.domain}
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile drawer"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Why you match */}
          <section className="rounded-2xl border border-brand-100 bg-brand-50/50 p-4">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-700">
                <Sparkles className="h-3.5 w-3.5" />
                Why you match
              </h3>
              <span className="text-[11px] font-medium text-slate-500">
                Structured {match.scoreBreakdown.structured}/55 · Semantic{" "}
                {match.scoreBreakdown.semantic}/25 · Fit {match.scoreBreakdown.hiringFit}/20
              </span>
            </div>
            <ul className="mt-3 space-y-2">
              {match.signals.map((sig) => (
                <li
                  key={`${sig.type}-${sig.label}`}
                  className="flex items-start justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs ring-1 ring-brand-100"
                >
                  <div>
                    <span className="font-semibold text-slate-900">{sig.label}: </span>
                    <span className="text-slate-600">{sig.detail}</span>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] font-semibold text-brand-600">
                    +{sig.weight}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* Startup Snapshot */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Startup Snapshot
            </h3>
            <p className="text-sm font-medium text-slate-900">{founder.tagline}</p>
            <p className="text-xs leading-relaxed text-slate-600">{founder.productSummary}</p>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
              <p className="font-semibold text-slate-800">Why work here</p>
              <p className="mt-0.5 text-slate-600">{founder.whyWorkHere}</p>
            </div>
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3 text-xs">
              <p className="font-semibold text-emerald-900">Recent Milestone (great email hook)</p>
              <p className="mt-0.5 text-emerald-800">{founder.recentMilestone}</p>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {founder.techStack.map((tech) => (
                <span
                  key={tech}
                  className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
                >
                  {tech}
                </span>
              ))}
            </div>
            <p className="text-[11px] text-slate-400">
              Backed by: {founder.investors.join(", ")} · Source: {founder.sourceNote}
            </p>
          </section>

          {/* Founder Experience (Mapped style) */}
          <section className="space-y-3">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Briefcase className="h-3.5 w-3.5" />
              Experience
            </h3>
            <div className="space-y-3 border-l-2 border-slate-100 pl-4">
              {founder.founderExperience.map((exp) => (
                <div key={`${exp.role}-${exp.company}`}>
                  <p className="text-sm font-semibold text-slate-900">{exp.role}</p>
                  <p className="text-xs font-medium text-slate-700">
                    {exp.company} · <span className="text-slate-400">{exp.period}</span>
                  </p>
                  {exp.description && (
                    <p className="mt-1 text-xs text-slate-600">{exp.description}</p>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Education */}
          <section className="space-y-2.5">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <GraduationCap className="h-3.5 w-3.5" />
              Education
            </h3>
            <div className="space-y-2">
              {founder.founderEducation.map((edu) => (
                <div
                  key={`${edu.institution}-${edu.degree}`}
                  className="rounded-xl border border-slate-200 px-3.5 py-2.5"
                >
                  <p className="text-sm font-semibold text-slate-900">{edu.institution}</p>
                  <p className="text-xs text-slate-600">{edu.degree}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Live Email Finder & DNS/MX Verifier */}
          <section className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-800">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Founder Email Discovery & DNS/MX Check
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Pattern inference + live DNS MX/SPF/DMARC lookup on {founder.domain}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void runVerification()}
                disabled={isVerifying}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Checking...
                  </>
                ) : verification ? (
                  "Re-run DNS Check"
                ) : (
                  "Run Live DNS Check"
                )}
              </button>
            </div>

            {verification && (
              <div className="mt-3.5 space-y-3 border-t border-slate-200 pt-3.5">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold",
                      verification.hasMx
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    )}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    {verification.hasMx ? "MX Verified" : "MX Unresolved"}
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 font-medium text-slate-700 ring-1 ring-slate-200">
                    {verification.mailProvider}
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 font-medium text-slate-700 ring-1 ring-slate-200">
                    SPF: {verification.hasSpf ? "Yes" : "No"} · DMARC:{" "}
                    {verification.hasDmarc ? "Yes" : "No"}
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-slate-700 ring-1 ring-slate-200">
                    SMTP: {verification.smtpProbe.status.replace(/_/g, " ")}
                  </span>
                </div>

                {/* Live Public Signals */}
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="rounded-lg bg-white p-2.5 text-[11px] ring-1 ring-slate-200/80">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Website Public Signals
                    </p>
                    {verification.websiteSignals.publicEmailsFound.length > 0 ? (
                      <p className="mt-1 font-mono text-slate-800">
                        {verification.websiteSignals.publicEmailsFound.slice(0, 3).join(", ")}
                      </p>
                    ) : (
                      <p className="mt-1 text-slate-500">
                        Checked {verification.websiteSignals.checkedUrls.length} public page(s); no
                        plain-text personal email exposed.
                      </p>
                    )}
                  </div>
                  <div className="rounded-lg bg-white p-2.5 text-[11px] ring-1 ring-slate-200/80">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      GitHub Public Org Check
                    </p>
                    <p className="mt-1 text-slate-600">{verification.githubSignals.note}</p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {verification.candidates.map((cand) => (
                    <div
                      key={cand.email}
                      className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-xs ring-1 ring-slate-200/80"
                    >
                      <div className="flex items-center gap-2">
                        <code className="font-mono text-slate-900">{cand.email}</code>
                        {cand.recommended && (
                          <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold text-brand-700">
                            Most Likely
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-slate-500">
                        {cand.probability}%
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] leading-relaxed text-slate-500">
                  {verification.smtpNote}
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Footer CTA */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-4">
          <a
            href={founder.linkedinUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            Company LinkedIn
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={() => {
              onClose();
              openFounderInEmails(founder.id);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
          >
            <Mail className="h-4 w-4" />
            Review &amp; Draft Email
          </button>
        </div>
      </aside>
    </div>
  );
}
