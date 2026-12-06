"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  Cpu,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Loader2,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import type { DeliveryMode, EmailAngle, EmailDraft } from "@/types";
import { useApp } from "./AppProvider";
import { cn, countWords } from "@/lib/utils";

const ANGLES: Array<{ id: EmailAngle; label: string; hint: string }> = [
  { id: "shared_background", label: "Shared Background", hint: "Lead with alma mater / city / overlap" },
  { id: "builder_pitch", label: "Builder Pitch", hint: "Lead with shipped project & shared stack" },
  { id: "product_insight", label: "Product Milestone", hint: "Lead with startup's recent launch" },
];

export function EmailsScreen() {
  const {
    matches,
    profile,
    selectedFounderIds,
    activeEmailFounderId,
    setActiveEmailFounderId,
    outreachMap,
    upsertDraft,
    updateOutreachRecord,
    setActiveTab,
    health,
  } = useApp();

  const queueMatches = useMemo(() => {
    const ids =
      selectedFounderIds.length > 0
        ? selectedFounderIds
        : matches.slice(0, 6).map((m) => m.founder.id);
    const idSet = new Set(ids);
    const list = matches.filter((m) => idSet.has(m.founder.id));
    return list.length > 0 ? list : matches.slice(0, 6);
  }, [matches, selectedFounderIds]);

  const currentMatch = useMemo(() => {
    if (activeEmailFounderId) {
      const found = matches.find((m) => m.founder.id === activeEmailFounderId);
      if (found) return found;
    }
    return queueMatches[0] ?? null;
  }, [activeEmailFounderId, matches, queueMatches]);

  const [angle, setAngle] = useState<EmailAngle>("shared_background");
  const [preferOllama, setPreferOllama] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [testRecipient, setTestRecipient] = useState<string>(
    profile.email || "your-email@example.com"
  );
  const [isSending, setIsSending] = useState<boolean>(false);
  const [sendFeedback, setSendFeedback] = useState<{
    type: "success" | "error";
    message: string;
    previewUrl?: string;
    rawMime?: string;
  } | null>(null);

  const currentRecord = currentMatch ? outreachMap[currentMatch.founder.id] : undefined;
  const currentDraft = currentRecord?.draft;

  useEffect(() => {
    if (profile.email && testRecipient === "your-email@example.com") {
      setTestRecipient(profile.email);
    }
  }, [profile.email, testRecipient]);

  const generateForFounder = useCallback(
    async (founderId: string, targetAngle: EmailAngle, useOllama: boolean) => {
      setIsGenerating(true);
      setSendFeedback(null);
      try {
        const res = await fetch("/api/generate-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            profile,
            founderId,
            angle: targetAngle,
            preferOllama: useOllama,
            ollamaModel: health.ollamaModels[0] ?? "llama3.2",
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { draft: EmailDraft };
        upsertDraft(data.draft);
      } finally {
        setIsGenerating(false);
      }
    },
    [profile, health.ollamaModels, upsertDraft]
  );

  // Auto-generate when opening a founder who doesn't have a draft yet
  useEffect(() => {
    if (!currentMatch) return;
    if (!outreachMap[currentMatch.founder.id] && !isGenerating) {
      void generateForFounder(currentMatch.founder.id, angle, preferOllama);
    }
  }, [currentMatch, outreachMap, isGenerating, generateForFounder, angle, preferOllama]);

  function handleDraftChange(field: "subject" | "body", value: string) {
    if (!currentDraft) return;
    upsertDraft({
      ...currentDraft,
      [field]: value,
      wordCount: field === "body" ? countWords(value) : currentDraft.wordCount,
      updatedAt: new Date().toISOString(),
    });
  }

  async function handleTestSend() {
    if (!currentMatch || !currentDraft) return;
    setIsSending(true);
    setSendFeedback(null);
    try {
      const res = await fetch("/api/send-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          founderId: currentMatch.founder.id,
          testRecipient: testRecipient.trim(),
          subject: currentDraft.subject,
          body: currentDraft.body,
          senderName: profile.fullName,
          resumeFileName: profile.resumeFileName,
        }),
      });
      const json = (await res.json()) as {
        success?: boolean;
        deliveryMode?: DeliveryMode;
        sentAt?: string;
        previewUrl?: string;
        rawMime?: string;
        safetyNotice?: string;
        error?: string;
      };
      if (!res.ok || !json.success) {
        setSendFeedback({
          type: "error",
          message: json.error ?? "Failed to send test email.",
        });
        return;
      }

      const followUp = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);

      updateOutreachRecord(currentMatch.founder.id, {
        status: "test_sent",
        testRecipient: testRecipient.trim(),
        sentAt: json.sentAt,
        previewUrl: json.previewUrl,
        deliveryMode: json.deliveryMode,
        rawMime: json.rawMime,
        followUpDate: followUp,
      });

      setSendFeedback({
        type: "success",
        message: json.safetyNotice ?? "Test email dispatched safely.",
        previewUrl: json.previewUrl,
        rawMime: json.rawMime,
      });
    } catch {
      setSendFeedback({
        type: "error",
        message: "Network error while sending test email.",
      });
    } finally {
      setIsSending(false);
    }
  }

  function downloadEml(rawMime: string, startupName: string) {
    const blob = new Blob([rawMime], { type: "message/rfc822" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `foundermap-test-${startupName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.eml`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!currentMatch) {
    return (
      <div className="card-surface p-10 text-center">
        <p className="text-sm text-slate-600">No founders loaded yet. Go to People to pick targets.</p>
        <button
          type="button"
          onClick={() => setActiveTab("people")}
          className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
        >
          Browse Ranked Founders
        </button>
      </div>
    );
  }

  const { founder } = currentMatch;

  return (
    <div className="space-y-5">
      {/* Safety Banner */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-900 sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5 sm:items-center">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 sm:mt-0" />
          <p>
            <strong>Assignment Safety Lock Active:</strong> Real founders are{" "}
            <strong>never</strong> emailed. Test sends go exclusively to your own email address (via
            Ethereal sandbox, personal SMTP, or local RFC-822 receipt).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveTab("outreach")}
          className="shrink-0 font-semibold text-amber-900 underline hover:opacity-80"
        >
          View Outreach Tracker →
        </button>
      </div>

      {/* Main 3-Column Mapped Studio */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Column 1: Queue sidebar */}
        <div className="card-surface flex flex-col overflow-hidden lg:col-span-3">
          <div className="border-b border-slate-100 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Review Queue ({queueMatches.length})
            </p>
          </div>
          <div className="divide-y divide-slate-100 overflow-y-auto lg:max-h-[680px]">
            {queueMatches.map((m) => {
              const active = m.founder.id === founder.id;
              const rec = outreachMap[m.founder.id];
              return (
                <button
                  key={m.founder.id}
                  type="button"
                  onClick={() => {
                    setActiveEmailFounderId(m.founder.id);
                    setSendFeedback(null);
                  }}
                  className={cn(
                    "flex w-full items-start justify-between gap-2 px-4 py-3 text-left transition",
                    active ? "bg-brand-50/70" : "hover:bg-slate-50"
                  )}
                >
                  <div className="min-w-0">
                    <p
                      className={cn(
                        "truncate text-sm font-semibold",
                        active ? "text-brand-700" : "text-slate-900"
                      )}
                    >
                      {m.founder.founderName}
                    </p>
                    <p className="truncate text-xs text-slate-500">{m.founder.startupName}</p>
                    <span className="mt-1 inline-block rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-slate-200">
                      {m.primaryConnection.label}
                    </span>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="font-mono text-xs font-semibold text-slate-500">
                      #{m.rank}
                    </span>
                    {rec?.status === "test_sent" && (
                      <div className="mt-1 flex justify-end">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Column 2: Email Composer */}
        <div className="card-surface flex flex-col p-5 lg:col-span-5">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">{founder.founderName}</h2>
              <p className="text-xs text-slate-500">
                {founder.founderRole} at{" "}
                <span className="font-medium text-slate-800">{founder.startupName}</span>
              </p>
            </div>
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => void generateForFounder(founder.id, angle, preferOllama)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isGenerating && "animate-spin")} />
              Regenerate
            </button>
          </div>

          {/* Angle & Open-Source Model selector */}
          <div className="mt-4 space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {ANGLES.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    setAngle(a.id);
                    void generateForFounder(founder.id, a.id, preferOllama);
                  }}
                  title={a.hint}
                  className={cn(
                    "rounded-lg px-2.5 py-1.5 text-xs font-medium transition",
                    angle === a.id
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  {a.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5 text-brand-600" />
                Engine:{" "}
                <strong className="text-slate-900">
                  {currentDraft?.modelName ?? "Grounded-NLG v1"}
                </strong>
              </span>
              <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={preferOllama}
                  onChange={(e) => {
                    setPreferOllama(e.target.checked);
                    void generateForFounder(founder.id, angle, e.target.checked);
                  }}
                  className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                Use Local Ollama
              </label>
            </div>
          </div>

          {/* Editor Fields */}
          {isGenerating && !currentDraft ? (
            <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
              <p className="mt-2 text-xs font-medium text-slate-500">
                Drafting grounded personalized email...
              </p>
            </div>
          ) : (
            <div className="mt-4 flex flex-1 flex-col space-y-3.5">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Subject
                </label>
                <input
                  type="text"
                  value={currentDraft?.subject ?? ""}
                  onChange={(e) => handleDraftChange("subject", e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-900 focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div className="flex-1">
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Email Body
                  </label>
                  <span className="font-mono text-[11px] text-slate-400">
                    {currentDraft?.wordCount ?? 0} words
                  </span>
                </div>
                <textarea
                  rows={11}
                  value={currentDraft?.body ?? ""}
                  onChange={(e) => handleDraftChange("body", e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm leading-relaxed text-slate-800 focus:border-brand-500 focus:outline-none"
                />
              </div>

              {/* Grounded Facts Bar */}
              {currentDraft && currentDraft.groundingFacts.length > 0 && (
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3">
                  <p className="flex items-center gap-1 text-[11px] font-semibold text-emerald-800">
                    <Sparkles className="h-3 w-3" />
                    Verified Facts Grounding This Draft
                  </p>
                  <ul className="mt-1.5 space-y-1 text-[11px] text-emerald-900/90">
                    {currentDraft.groundingFacts.map((fact) => (
                      <li key={fact} className="truncate">
                        • {fact}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Week-1 Proof-of-Work Micro-Pitch (Proofr Differentiator) */}
              {currentDraft &&
                currentDraft.proofOfWorkPitch &&
                currentDraft.proofOfWorkPitch.length > 0 && (
                  <div className="rounded-xl border border-stone-200 bg-stone-50/80 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-stone-700">
                        Week-1 Proof-of-Work Micro-Pitch
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          const psLine = `\n\nP.S. Happy to share a quick Week-1 proof-of-work idea: ${currentDraft.proofOfWorkPitch[0] ?? ""}`;
                          if (!currentDraft.body.includes("P.S. Happy to share")) {
                            handleDraftChange("body", `${currentDraft.body.trimEnd()}${psLine}`);
                          }
                        }}
                        className="rounded-md bg-slate-900 px-2 py-1 text-[10px] font-semibold text-white hover:bg-slate-800"
                      >
                        + Append as P.S.
                      </button>
                    </div>
                    <ul className="mt-1.5 space-y-1 text-[11px] text-stone-600">
                      {currentDraft.proofOfWorkPitch.slice(0, 2).map((idea) => (
                        <li key={idea}>• {idea}</li>
                      ))}
                    </ul>
                  </div>
                )}

              {/* Resume attachment badge (Mapped style) */}
              {profile.resumeFileName && (
                <div className="inline-flex w-fit items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700">
                  <FileText className="h-3.5 w-3.5 text-rose-500" />
                  <span>{profile.resumeFileName}</span>
                </div>
              )}

              {/* Safe Test Send controls */}
              <div className="space-y-2.5 border-t border-slate-100 pt-3.5">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Test Recipient (Your Own Email Only)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={testRecipient}
                      onChange={(e) => setTestRecipient(e.target.value)}
                      placeholder="your-email@gmail.com"
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-brand-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={isSending || !currentDraft}
                      onClick={() => void handleTestSend()}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-50"
                    >
                      {isSending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      Test Send
                    </button>
                  </div>
                </div>

                {sendFeedback && (
                  <div
                    className={cn(
                      "rounded-xl border p-3 text-xs",
                      sendFeedback.type === "success"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                        : "border-rose-200 bg-rose-50 text-rose-800"
                    )}
                  >
                    <div className="flex items-start gap-2">
                      {sendFeedback.type === "success" ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                      )}
                      <div className="space-y-2">
                        <p>{sendFeedback.message}</p>
                        <div className="flex flex-wrap gap-2">
                          {sendFeedback.previewUrl && (
                            <a
                              href={sendFeedback.previewUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800"
                            >
                              Open Live Preview
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                          {sendFeedback.rawMime && (
                            <button
                              type="button"
                              onClick={() =>
                                downloadEml(sendFeedback.rawMime ?? "", founder.startupName)
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                            >
                              <Download className="h-3 w-3" />
                              Download .eml
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Column 3: Mapped-style Side-by-Side Founder Profile Context */}
        <div className="card-surface space-y-5 p-5 lg:col-span-4">
          <div className="border-b border-slate-100 pb-4">
            <div className="flex items-center justify-between">
              <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-white">
                Rank #{currentMatch.rank} · {currentMatch.score}%
              </span>
              <span className="text-xs font-medium text-slate-500">
                {founder.city} · {founder.stage}
              </span>
            </div>
            <h3 className="mt-2.5 text-base font-semibold text-slate-900">
              {founder.founderName}
            </h3>
            <p className="text-xs text-slate-600">
              {founder.founderRole} at <strong>{founder.startupName}</strong>
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {currentMatch.signals.slice(0, 4).map((sig) => (
                <span
                  key={`${sig.type}-${sig.label}`}
                  className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-medium text-brand-700"
                >
                  {sig.label}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              About {founder.startupName}
            </h4>
            <p className="text-xs leading-relaxed text-slate-700">{founder.productSummary}</p>
            <p className="rounded-xl bg-slate-50 p-2.5 text-xs text-slate-600">
              <strong className="text-slate-800">Milestone:</strong> {founder.recentMilestone}
            </p>
          </div>

          <div className="space-y-2.5">
            <h4 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <Briefcase className="h-3.5 w-3.5" />
              Experience
            </h4>
            <div className="space-y-2.5 border-l-2 border-slate-100 pl-3.5">
              {founder.founderExperience.map((exp) => (
                <div key={`${exp.role}-${exp.company}`}>
                  <p className="text-xs font-semibold text-slate-900">{exp.role}</p>
                  <p className="text-[11px] text-slate-500">
                    {exp.company} · {exp.period}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <GraduationCap className="h-3.5 w-3.5" />
              Education
            </h4>
            {founder.founderEducation.map((edu) => (
              <div key={edu.institution} className="rounded-xl bg-slate-50 px-3 py-2">
                <p className="text-xs font-semibold text-slate-900">{edu.institution}</p>
                <p className="text-[11px] text-slate-600">{edu.degree}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
