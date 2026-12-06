"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  Calculator,
  CheckCircle2,
  GitBranch,
  Globe,
  Loader2,
  Server,
  ShieldCheck,
} from "lucide-react";
import benchmarkData from "@/data/verification-benchmark.json";
import { calculateVerificationEconomics } from "@/lib/email-finder/economics";
import type { EmailVerificationReport } from "@/types";
import { useApp } from "./AppProvider";
import { cn } from "@/lib/utils";

export function EmailEngineScreen() {
  const { matches } = useApp();
  const [selectedId, setSelectedId] = useState<string>(matches[0]?.founder.id ?? "");
  const [report, setReport] = useState<EmailVerificationReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [founderCount, setFounderCount] = useState<number>(1000);

  const activeFounderId = selectedId || matches[0]?.founder.id || "";
  const tiers = useMemo(() => calculateVerificationEconomics(founderCount), [founderCount]);

  async function runLiveCheck() {
    if (!activeFounderId) return;
    setIsLoading(true);
    try {
      const res = await fetch("/api/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ founderId: activeFounderId }),
      });
      if (res.ok) {
        const data = (await res.json()) as { report: EmailVerificationReport };
        setReport(data.report);
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="editorial-kicker">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
          05 / Email Engine · 4-Stage Discovery &amp; Cost Economics
        </span>
        <h1 className="editorial-h1 mt-1.5">
          Multi-signal email <em className="italic text-brand-700">discovery &amp; verification</em>
        </h1>
        <p className="mt-1.5 max-w-3xl text-sm text-stone-600">
          Run our live 4-stage open-source probe (Website public signals → GitHub public org events
          → DNS MX/SPF/DMARC → Non-intrusive SMTP RCPT TO / catch-all probe) on any Indian startup,
          inspect our measured 15-startup empirical benchmark, and model scaling costs per 1,000
          founders.
        </p>
      </div>

      {/* Live 4-Stage Verifier */}
      <div className="card-surface p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-stone-500">
              Select Startup &amp; Founder to Probe Live
            </label>
            <select
              value={activeFounderId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none"
            >
              {matches.map((m) => (
                <option key={m.founder.id} value={m.founder.id}>
                  {m.founder.startupName} — {m.founder.founderName} ({m.founder.domain})
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            disabled={isLoading || !activeFounderId}
            onClick={() => void runLiveCheck()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Running 4-Stage Probe...
              </>
            ) : (
              <>
                <Globe className="h-4 w-4" />
                Run Live 4-Stage Check
              </>
            )}
          </button>
        </div>

        {report && (
          <div className="mt-5 grid gap-5 border-t border-stone-100 pt-5 lg:grid-cols-2">
            <div className="space-y-3">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                Ranked Email Pattern Candidates
              </p>
              <div className="space-y-2">
                {report.candidates.map((c) => (
                  <div
                    key={c.email}
                    className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50/70 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <code className="font-mono font-semibold text-slate-900">{c.email}</code>
                      <span className="text-[11px] text-stone-400">({c.pattern})</span>
                      {c.recommended && (
                        <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold text-brand-700">
                          Top Guess
                        </span>
                      )}
                    </div>
                    <span className="font-mono font-semibold text-slate-700">
                      {c.probability}%
                    </span>
                  </div>
                ))}
              </div>

              {/* Public Signal Checks */}
              <div className="grid gap-2.5 pt-1 sm:grid-cols-2">
                <div className="rounded-xl border border-stone-200 bg-white p-3 text-xs">
                  <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                    <Globe className="h-3 w-3 text-brand-600" />
                    Stage 1: Website Signals
                  </p>
                  <p className="mt-1.5 text-[11px] text-stone-600">
                    {report.websiteSignals.publicEmailsFound.length > 0
                      ? `Found: ${report.websiteSignals.publicEmailsFound.join(", ")}`
                      : `Checked ${report.websiteSignals.checkedUrls.length} public endpoint(s); no personal founder email exposed.`}
                  </p>
                </div>
                <div className="rounded-xl border border-stone-200 bg-white p-3 text-xs">
                  <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                    <GitBranch className="h-3 w-3 text-brand-600" />
                    Stage 2: GitHub Public Org
                  </p>
                  <p className="mt-1.5 text-[11px] text-stone-600">{report.githubSignals.note}</p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                Stages 3 &amp; 4: DNS Infrastructure &amp; SMTP Handshake ({report.domain})
              </p>
              <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 text-xs">
                <div className="flex flex-wrap gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold",
                      report.hasMx
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    )}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {report.hasMx ? "MX Active" : "MX Unresolved"}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-medium text-slate-700 ring-1 ring-stone-200">
                    <Server className="h-3 w-3 text-stone-400" />
                    {report.mailProvider}
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-1 font-medium text-slate-700 ring-1 ring-stone-200">
                    SPF: {report.hasSpf ? "Yes" : "No"} · DMARC: {report.hasDmarc ? "Yes" : "No"}
                  </span>
                  <span className="rounded-full bg-slate-900 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase text-white">
                    SMTP: {report.smtpProbe.status.replace(/_/g, " ")}
                  </span>
                </div>

                {report.mxRecords.length > 0 && (
                  <div className="mt-3 space-y-1">
                    <p className="text-[11px] font-semibold text-stone-500">MX Exchanges:</p>
                    {report.mxRecords.slice(0, 4).map((mx) => (
                      <p key={mx.exchange} className="font-mono text-[11px] text-slate-700">
                        [{mx.priority}] {mx.exchange}
                      </p>
                    ))}
                  </div>
                )}

                <p className="mt-3 rounded-lg bg-white p-2.5 text-[11px] leading-relaxed text-stone-600 ring-1 ring-stone-200/80">
                  <strong className="text-slate-800">Empirical SMTP Finding:</strong>{" "}
                  {report.smtpProbe.responseSummary}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Measured 15-Startup Empirical Benchmark Table ("Earn that fallback") */}
      <div className="card-surface overflow-hidden">
        <div className="border-b border-stone-200/80 px-5 py-4 sm:px-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="flex items-center gap-2 font-serif text-2xl font-normal text-slate-950">
                <Activity className="h-5 w-5 text-brand-600" />
                Live Empirical Benchmark <em className="italic text-stone-500">(15 Indian Startups)</em>
              </h2>
              <p className="mt-0.5 text-xs text-stone-600">
                Measured output from <code className="rounded bg-stone-100 px-1 py-0.5 font-mono text-[11px]">npx tsx scripts/benchmark-verification.ts</code> — proving empirically why a hybrid waterfall is needed.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800">
                {benchmarkData.mxVerifiedCount}/{benchmarkData.sampleSize} MX Verified
              </span>
              <span className="rounded-full bg-brand-50 px-2.5 py-1 font-semibold text-brand-700">
                {benchmarkData.dmarcConfiguredCount}/{benchmarkData.sampleSize} DMARC
              </span>
              <span className="rounded-full bg-amber-50 px-2.5 py-1 font-semibold text-amber-800">
                {benchmarkData.websiteSignalsFoundCount}/{benchmarkData.sampleSize} Public Web Emails
              </span>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50/80 font-mono text-[10px] uppercase tracking-wider text-stone-500">
                <th className="px-4 py-2.5">Startup</th>
                <th className="px-3 py-2.5">Top Pattern Guess</th>
                <th className="px-3 py-2.5">Mail Provider (Live MX)</th>
                <th className="px-3 py-2.5">SPF / DMARC</th>
                <th className="px-3 py-2.5">Web / GH Signals</th>
                <th className="px-4 py-2.5">SMTP Port-25 Probe</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {benchmarkData.results.map((row) => (
                <tr key={row.founderId} className="hover:bg-stone-50/70">
                  <td className="px-4 py-2.5 font-semibold text-slate-900">
                    {row.startupName}
                    <span className="ml-1.5 font-normal text-stone-400">({row.stage})</span>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-slate-800">{row.topCandidate}</td>
                  <td className="px-3 py-2.5 text-stone-700">{row.mailProvider}</td>
                  <td className="px-3 py-2.5 font-mono text-stone-600">
                    {row.hasSpf ? "SPF ✓" : "SPF —"} · {row.hasDmarc ? "DMARC ✓" : "DMARC —"}
                  </td>
                  <td className="px-3 py-2.5 text-stone-600">
                    {row.publicWebsiteEmails.length > 0
                      ? `Web: ${row.publicWebsiteEmails[0]}`
                      : "None exposed"}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-[10px] font-medium text-stone-700">
                      {row.smtpStatus.replace(/_/g, " ")}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive Cost per 1,000 Founders Calculator */}
      <div className="card-surface p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 font-serif text-2xl font-normal text-slate-950">
              <Calculator className="h-5 w-5 text-brand-600" />
              Unit Economics: <em className="italic text-brand-700">Cost per 1,000 Founders</em>
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              Slide to compare frugal open-source verification vs recommended hybrid waterfall vs
              commercial SaaS tools.
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-stone-50 px-4 py-2.5 ring-1 ring-stone-200">
            <label htmlFor="founder-scale" className="text-xs font-medium text-stone-600">
              Founders:
            </label>
            <input
              id="founder-scale"
              type="range"
              min={500}
              max={25000}
              step={500}
              value={founderCount}
              onChange={(e) => setFounderCount(Number(e.target.value))}
              className="w-32 accent-brand-600"
            />
            <span className="w-16 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums">
              {founderCount.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-3">
          {tiers.map((tier, idx) => (
            <div
              key={tier.name}
              className={cn(
                "flex flex-col justify-between rounded-2xl border p-5",
                idx === 1
                  ? "border-brand-300 bg-brand-50/40 ring-1 ring-brand-200"
                  : "border-stone-200 bg-white"
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">{tier.name}</span>
                  {idx === 1 && (
                    <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                      Best Value
                    </span>
                  )}
                </div>

                <div className="mt-3 flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                    ${tier.costForRequestedUsd.toFixed(2)}
                  </span>
                  <span className="text-xs text-stone-500">
                    (${tier.costPer1000Usd.toFixed(2)} / 1k)
                  </span>
                </div>

                <div className="mt-3 flex gap-2 text-[11px]">
                  <span className="rounded-md bg-emerald-50 px-2 py-1 font-semibold text-emerald-700">
                    ~{tier.expectedDeliverablePct}% deliverable
                  </span>
                  <span className="rounded-md bg-stone-100 px-2 py-1 font-medium text-stone-600">
                    ~{tier.estimatedBouncePct}% bounce
                  </span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-700">{tier.stackSummary}</p>
              </div>

              <p className="mt-4 border-t border-stone-200/70 pt-3 text-[11px] leading-relaxed text-stone-500">
                <strong className="text-slate-700">Trade-off:</strong> {tier.tradeoff}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
