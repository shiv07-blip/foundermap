"use client";

import React, { useMemo, useState } from "react";
import {
  Calculator,
  CheckCircle2,
  Globe,
  Loader2,
  Server,
  ShieldCheck,
} from "lucide-react";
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
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          <ShieldCheck className="h-3.5 w-3.5" />
          Live Verification Workbench &amp; Cost Economics
        </span>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          Founder Email-Finding &amp; Verification Pipeline
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600">
          Test our open-source email discovery &amp; live DNS/MX/SPF/DMARC verifier on any curated
          Indian startup domain, and inspect transparent unit economics per 1,000 founders.
        </p>
      </div>

      {/* Live DNS / MX Tester */}
      <div className="card-surface p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Select Startup &amp; Founder to Verify
            </label>
            <select
              value={activeFounderId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none"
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
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Resolving DNS...
              </>
            ) : (
              <>
                <Globe className="h-4 w-4" />
                Run Live DNS / MX Check
              </>
            )}
          </button>
        </div>

        {report && (
          <div className="mt-5 grid gap-5 border-t border-slate-100 pt-5 lg:grid-cols-2">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Ranked Email Pattern Candidates
              </p>
              <div className="space-y-2">
                {report.candidates.map((c) => (
                  <div
                    key={c.email}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <code className="font-mono font-semibold text-slate-900">{c.email}</code>
                      <span className="text-[11px] text-slate-400">({c.pattern})</span>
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
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Live DNS Infrastructure Inspection ({report.domain})
              </p>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs">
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
                  <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-medium text-slate-700 ring-1 ring-slate-200">
                    <Server className="h-3 w-3 text-slate-400" />
                    {report.mailProvider}
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-1 font-medium text-slate-700 ring-1 ring-slate-200">
                    SPF: {report.hasSpf ? "Configured" : "Missing"}
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-1 font-medium text-slate-700 ring-1 ring-slate-200">
                    DMARC: {report.hasDmarc ? "Configured" : "Missing"}
                  </span>
                </div>

                {report.mxRecords.length > 0 && (
                  <div className="mt-3 space-y-1">
                    <p className="text-[11px] font-semibold text-slate-500">MX Exchanges:</p>
                    {report.mxRecords.slice(0, 4).map((mx) => (
                      <p key={mx.exchange} className="font-mono text-[11px] text-slate-700">
                        [{mx.priority}] {mx.exchange}
                      </p>
                    ))}
                  </div>
                )}

                <p className="mt-3 text-[11px] leading-relaxed text-slate-600">
                  {report.smtpNote}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Interactive Cost per 1,000 Founders Calculator */}
      <div className="card-surface p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <Calculator className="h-5 w-5 text-brand-600" />
              Unit Economics: Cost per 1,000 Founders
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Slide to compare frugal open-source verification vs recommended hybrid waterfall vs
              commercial SaaS tools.
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-2.5 ring-1 ring-slate-200">
            <label htmlFor="founder-scale" className="text-xs font-medium text-slate-600">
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
                  : "border-slate-200 bg-white"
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
                  <span className="text-xs text-slate-500">
                    (${tier.costPer1000Usd.toFixed(2)} / 1k)
                  </span>
                </div>

                <div className="mt-3 flex gap-2 text-[11px]">
                  <span className="rounded-md bg-emerald-50 px-2 py-1 font-semibold text-emerald-700">
                    ~{tier.expectedDeliverablePct}% deliverable
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-1 font-medium text-slate-600">
                    ~{tier.estimatedBouncePct}% bounce
                  </span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-700">{tier.stackSummary}</p>
              </div>

              <p className="mt-4 border-t border-slate-200/70 pt-3 text-[11px] leading-relaxed text-slate-500">
                <strong className="text-slate-700">Trade-off:</strong> {tier.tradeoff}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
