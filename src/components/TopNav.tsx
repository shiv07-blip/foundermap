"use client";

import React from "react";
import {
  Compass,
  FileUser,
  Kanban,
  Mail,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useApp, type AppTab } from "./AppProvider";
import { cn } from "@/lib/utils";

export function TopNav() {
  const {
    activeTab,
    setActiveTab,
    matches,
    outreachMap,
    selectedFounderIds,
    health,
  } = useApp();

  const trackedCount = Object.keys(outreachMap).length;
  const sentCount = Object.values(outreachMap).filter(
    (r) => r.status !== "drafted"
  ).length;

  const tabs: Array<{
    id: AppTab;
    num: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
  }> = [
    { id: "background", num: "01", label: "Background", icon: FileUser },
    {
      id: "people",
      num: "02",
      label: "People",
      icon: Users,
      badge: matches.length || health.startupsCount,
    },
    {
      id: "emails",
      num: "03",
      label: "Emails",
      icon: Mail,
      badge: selectedFounderIds.length > 0 ? selectedFounderIds.length : undefined,
    },
    {
      id: "outreach",
      num: "04",
      label: "Outreach",
      icon: Kanban,
      badge: trackedCount > 0 ? `${sentCount}/${trackedCount}` : undefined,
    },
    { id: "engine", num: "05", label: "Email Engine", icon: ShieldCheck },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/90 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => setActiveTab("background")}
          className="flex items-center gap-2.5 text-left transition-opacity hover:opacity-85"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-950 text-white shadow-sm">
            <Compass className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-serif text-xl font-normal tracking-tight text-slate-950">
                FounderMap
              </span>
              <span className="rounded border border-stone-200 bg-stone-100 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-widest text-stone-700">
                India
              </span>
            </div>
            <p className="hidden font-mono text-[10px] uppercase tracking-wider text-stone-400 sm:block">
              Open-source founder outreach
            </p>
          </div>
        </button>

        <nav
          aria-label="Primary workspace navigation"
          className="flex items-center gap-1 overflow-x-auto rounded-xl border border-stone-200/80 bg-stone-100/75 p-1"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all sm:text-[13px]",
                  isActive
                    ? "bg-white text-slate-950 shadow-sm ring-1 ring-stone-200/70"
                    : "text-stone-600 hover:text-slate-950"
                )}
              >
                <span
                  className={cn(
                    "hidden font-mono text-[10px] xl:inline",
                    isActive ? "text-brand-600" : "text-stone-400"
                  )}
                >
                  {tab.num}
                </span>
                <Icon
                  className={cn(
                    "h-3.5 w-3.5",
                    isActive ? "text-brand-600" : "text-stone-400"
                  )}
                />
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums",
                      isActive
                        ? "bg-brand-50 text-brand-700"
                        : "bg-stone-200/80 text-stone-600"
                    )}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-800"
            title="Runs 100% locally with zero paid API keys"
          >
            <Sparkles className="h-3 w-3" />
            {health.ollamaAvailable ? "Ollama Live" : "Zero-Key OSS"}
          </span>
        </div>
      </div>
    </header>
  );
}
