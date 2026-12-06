"use client";

import React from "react";
import { useApp } from "@/components/AppProvider";
import { TopNav } from "@/components/TopNav";
import { BackgroundScreen } from "@/components/BackgroundScreen";
import { PeopleScreen } from "@/components/PeopleScreen";
import { EmailsScreen } from "@/components/EmailsScreen";
import { OutreachScreen } from "@/components/OutreachScreen";
import { EmailEngineScreen } from "@/components/EmailEngineScreen";

export default function HomePage() {
  const { activeTab, health } = useApp();

  return (
    <div className="flex min-h-screen flex-col bg-surface-canvas">
      <TopNav />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {activeTab === "background" && <BackgroundScreen />}
        {activeTab === "people" && <PeopleScreen />}
        {activeTab === "emails" && <EmailsScreen />}
        {activeTab === "outreach" && <OutreachScreen />}
        {activeTab === "engine" && <EmailEngineScreen />}
      </main>

      <footer className="border-t border-slate-200/80 bg-white/70">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p>
            <strong>FounderMap</strong> · Built for Indian startup cold outreach ({health.startupsCount} curated startups, zero paid API keys).
          </p>
          <p>Safe test-send mode enforced — real founders are never emailed.</p>
        </div>
      </footer>
    </div>
  );
}
