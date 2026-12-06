"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  Filter,
  Mail,
  Search,
  Sparkles,
  UserCheck,
} from "lucide-react";
import type { FundingStage, IndianCity, RankedMatch, StartupSector } from "@/types";
import { useApp } from "./AppProvider";
import { FounderProfileDrawer } from "./FounderProfileDrawer";
import { cn } from "@/lib/utils";

const SECTORS: Array<StartupSector | "All"> = [
  "All",
  "AI & LLMs",
  "Developer Tools",
  "Consumer Tech",
  "Fintech",
  "B2B SaaS",
  "DeepTech & Space",
  "Climate & Mobility",
  "HealthTech",
];

const CITIES: Array<IndianCity | "All"> = [
  "All",
  "Bengaluru",
  "Delhi NCR",
  "Mumbai",
  "Hyderabad",
  "Chennai",
  "Pune",
  "Remote (India)",
];

const STAGES: Array<FundingStage | "All"> = [
  "All",
  "Pre-Seed",
  "Seed",
  "Series A",
  "Series B",
  "Growth / Bootstrapped",
];

export function PeopleScreen() {
  const {
    matches,
    isRanking,
    profile,
    selectedFounderIds,
    toggleFounderSelection,
    selectTopFounders,
    clearSelection,
    outreachMap,
    openFounderInEmails,
    setActiveTab,
    setActiveEmailFounderId,
  } = useApp();

  const [query, setQuery] = useState("");
  const [sectorFilter, setSectorFilter] = useState<StartupSector | "All">("All");
  const [cityFilter, setCityFilter] = useState<IndianCity | "All">("All");
  const [stageFilter, setStageFilter] = useState<FundingStage | "All">("All");
  const [activeDrawerMatch, setActiveDrawerMatch] = useState<RankedMatch | null>(null);

  const filteredMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return matches.filter((m) => {
      if (sectorFilter !== "All" && m.founder.sector !== sectorFilter) return false;
      if (cityFilter !== "All" && m.founder.city !== cityFilter) return false;
      if (stageFilter !== "All" && m.founder.stage !== stageFilter) return false;
      if (q) {
        const hay = [
          m.founder.founderName,
          m.founder.startupName,
          m.founder.sector,
          m.founder.city,
          m.founder.tagline,
          m.founder.techStack.join(" "),
          m.signals.map((s) => s.label).join(" "),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [matches, query, sectorFilter, cityFilter, stageFilter]);

  function handleReviewSelected() {
    if (selectedFounderIds.length === 0) {
      selectTopFounders(5);
      const firstId = matches[0]?.founder.id ?? null;
      setActiveEmailFounderId(firstId);
    } else {
      setActiveEmailFounderId(selectedFounderIds[0] ?? null);
    }
    setActiveTab("emails");
  }

  return (
    <div className="space-y-5">
      {/* Editorial header matching Mapped's "People · X ranked for you" */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="editorial-kicker">02 / Discovery · Hybrid Open-Source Ranking</span>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-3">
            <h1 className="editorial-h1">
              Indian founders, <em className="italic text-brand-700">ranked for you</em>
            </h1>
            <span className="font-mono text-xs font-medium text-stone-500">
              <strong className="font-semibold text-slate-900 tabular-nums">
                {filteredMatches.length}
              </strong>{" "}
              for {profile.fullName.split(" ")[0]}
            </span>
          </div>
          <p className="mt-1.5 max-w-3xl text-sm text-stone-600">
            Ranked by shared alma mater, city, stack, sector fit, and TF-IDF semantic affinity.
            Click any row for founder background &amp; live 4-stage email discovery.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => selectTopFounders(5)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            Select Top 5
          </button>
          {selectedFounderIds.length > 0 && (
            <button
              type="button"
              onClick={clearSelection}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-500 hover:bg-slate-50"
            >
              Clear ({selectedFounderIds.length})
            </button>
          )}
          <button
            type="button"
            onClick={handleReviewSelected}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700 sm:text-sm"
          >
            <Mail className="h-4 w-4" />
            {selectedFounderIds.length > 0
              ? `Draft ${selectedFounderIds.length} Email${selectedFounderIds.length > 1 ? "s" : ""}`
              : "Draft Top 5 Emails"}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card-surface flex flex-col gap-3 p-3.5 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search founder, startup, IIT/BITS, Next.js, Voice AI..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="hidden items-center gap-1 text-xs font-medium text-slate-400 sm:inline-flex">
            <Filter className="h-3.5 w-3.5" />
            Filters:
          </span>
          <select
            aria-label="Filter by sector"
            value={sectorFilter}
            onChange={(e) => setSectorFilter(e.target.value as StartupSector | "All")}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-brand-500 focus:outline-none"
          >
            {SECTORS.map((s) => (
              <option key={s} value={s}>
                {s === "All" ? "All Sectors" : s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by city"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value as IndianCity | "All")}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-brand-500 focus:outline-none"
          >
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c === "All" ? "All Cities" : c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by stage"
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as FundingStage | "All")}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-brand-500 focus:outline-none"
          >
            {STAGES.map((st) => (
              <option key={st} value={st}>
                {st === "All" ? "All Stages" : st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Mapped-style Ranked Table */}
      <div className="card-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="w-10 py-3 pl-4 pr-2">
                  <span className="sr-only">Select</span>
                </th>
                <th className="w-14 px-2 py-3">Rank</th>
                <th className="px-3 py-3">Person</th>
                <th className="px-3 py-3">Role &amp; Startup</th>
                <th className="hidden px-3 py-3 md:table-cell">Location</th>
                <th className="px-3 py-3">Connection</th>
                <th className="w-28 px-3 py-3">Match</th>
                <th className="py-3 pl-2 pr-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {isRanking && matches.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-sm text-slate-500">
                    Computing hybrid rankings across Indian startups...
                  </td>
                </tr>
              ) : filteredMatches.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-sm text-slate-500">
                    No startups match the active filters. Try clearing a filter.
                  </td>
                </tr>
              ) : (
                filteredMatches.map((match) => {
                  const { founder } = match;
                  const isSelected = selectedFounderIds.includes(founder.id);
                  const tracked = outreachMap[founder.id];

                  return (
                    <tr
                      key={founder.id}
                      onClick={() => setActiveDrawerMatch(match)}
                      className={cn(
                        "cursor-pointer transition-colors hover:bg-slate-50/90",
                        isSelected && "bg-brand-50/35"
                      )}
                    >
                      <td
                        className="py-3.5 pl-4 pr-2"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFounderSelection(founder.id);
                        }}
                      >
                        <button
                          type="button"
                          aria-label={`Select ${founder.founderName}`}
                          className={cn(
                            "flex h-5 w-5 items-center justify-center rounded-md border transition",
                            isSelected
                              ? "border-brand-600 bg-brand-600 text-white"
                              : "border-slate-300 bg-white hover:border-brand-500"
                          )}
                        >
                          {isSelected && <Check className="h-3.5 w-3.5" />}
                        </button>
                      </td>

                      <td className="px-2 py-3.5 font-mono text-xs font-semibold text-slate-500 tabular-nums">
                        {match.rank}
                      </td>

                      <td className="px-3 py-3.5">
                        <div className="font-semibold text-slate-900">{founder.founderName}</div>
                        <div className="text-xs text-slate-500">
                          {founder.founderEducation[0]?.institution}
                        </div>
                      </td>

                      <td className="px-3 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-slate-900">
                            {founder.startupName}
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                            {founder.stage}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500">
                          {founder.founderRole} · {founder.sector}
                        </div>
                      </td>

                      <td className="hidden px-3 py-3.5 text-xs text-slate-600 md:table-cell">
                        {founder.city}
                      </td>

                      <td className="px-3 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 ring-1 ring-brand-100">
                            <Sparkles className="h-3 w-3" />
                            {match.primaryConnection.label}
                          </span>
                          {match.signals.length > 1 && (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                              +{match.signals.length - 1}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={cn(
                                "h-full rounded-full",
                                match.score >= 75
                                  ? "bg-emerald-500"
                                  : match.score >= 55
                                    ? "bg-brand-500"
                                    : "bg-slate-400"
                              )}
                              style={{ width: `${match.score}%` }}
                            />
                          </div>
                          <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                            {match.score}
                          </span>
                        </div>
                      </td>

                      <td
                        className="py-3.5 pl-2 pr-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {tracked ? (
                          <button
                            type="button"
                            onClick={() => openFounderInEmails(founder.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            {tracked.status === "test_sent" ? "Test Sent" : "Draft Ready"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openFounderInEmails(founder.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                          >
                            <Mail className="h-3.5 w-3.5" />
                            Draft
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Screen 3: Mapped-style Profile Drawer */}
      <FounderProfileDrawer
        match={activeDrawerMatch}
        onClose={() => setActiveDrawerMatch(null)}
      />
    </div>
  );
}
