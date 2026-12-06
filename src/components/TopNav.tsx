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
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
  }> = [
    { id: "background", label: "Background", icon: FileUser },
    {
      id: "people",
      label: "People",
      icon: Users,
      badge: matches.length || health.startupsCount,
    },
    {
      id: "emails",
      label: "Emails",
      icon: Mail,
      badge: selectedFounderIds.length > 0 ? selectedFounderIds.length : undefined,
    },
    {
      id: "outreach",
      label: "Outreach",
      icon: Kanban,
      badge: trackedCount > 0 ? `${sentCount}/${trackedCount}` : undefined,
    },
    { id: "engine", label: "Email Engine", icon: ShieldCheck },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => setActiveTab("background")}
          className="flex items-center gap-2.5 text-left transition-opacity hover:opacity-85"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
            <Compass className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-[15px] font-semibold tracking-tight text-slate-900">
                FounderMap
              </span>
              <span className="rounded-md bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-700">
                India
              </span>
            </div>
            <p className="hidden text-[11px] text-slate-500 sm:block">
              Open-source startup outreach
            </p>
          </div>
        </button>

        <nav
          aria-label="Primary workspace navigation"
          className="flex items-center gap-1 overflow-x-auto rounded-xl bg-slate-100/80 p-1"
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
                  "flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all sm:text-sm",
                  isActive
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                <Icon
                  className={cn(
                    "h-3.5 w-3.5 sm:h-4 sm:w-4",
                    isActive ? "text-brand-600" : "text-slate-400"
                  )}
                />
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                      isActive
                        ? "bg-brand-50 text-brand-700"
                        : "bg-slate-200/80 text-slate-600"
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
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700"
            title="Runs 100% locally with zero paid API keys"
          >
            <Sparkles className="h-3 w-3" />
            {health.ollamaAvailable ? "Ollama Connected" : "Zero-Key OSS Mode"}
          </span>
        </div>
      </div>
    </header>
  );
}
