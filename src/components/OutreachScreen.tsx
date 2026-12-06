"use client";

import React, { useMemo, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  ExternalLink,
  Mail,
  MessageSquare,
  Send,
  Users,
} from "lucide-react";
import type { OutreachStatus } from "@/types";
import { useApp } from "./AppProvider";
import { cn, formatRelativeDate } from "@/lib/utils";

const STATUS_META: Record<
  OutreachStatus,
  { label: string; pillClass: string }
> = {
  drafted: { label: "Drafted", pillClass: "bg-slate-100 text-slate-700" },
  test_sent: { label: "Test Sent", pillClass: "bg-brand-50 text-brand-700" },
  follow_up: { label: "Follow-up Due", pillClass: "bg-amber-50 text-amber-800" },
  replied: { label: "Replied", pillClass: "bg-emerald-50 text-emerald-700" },
  call_scheduled: { label: "Call Scheduled", pillClass: "bg-purple-50 text-purple-700" },
  archived: { label: "Archived", pillClass: "bg-slate-100 text-slate-400" },
};

export function OutreachScreen() {
  const {
    matches,
    outreachMap,
    updateOutreachStatus,
    updateOutreachRecord,
    openFounderInEmails,
    setActiveTab,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<OutreachStatus | "all">("all");

  const matchById = useMemo(
    () => new Map(matches.map((m) => [m.founder.id, m])),
    [matches]
  );

  const records = useMemo(() => {
    return Object.values(outreachMap).sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );
  }, [outreachMap]);

  const filtered = useMemo(() => {
    if (statusFilter === "all") return records;
    return records.filter((r) => r.status === statusFilter);
  }, [records, statusFilter]);

  const kpis = useMemo(() => {
    const counts = {
      total: records.length,
      sent: 0,
      replied: 0,
      calls: 0,
    };
    for (const r of records) {
      if (r.status === "test_sent" || r.status === "follow_up") counts.sent++;
      if (r.status === "replied") counts.replied++;
      if (r.status === "call_scheduled") counts.calls++;
    }
    return counts;
  }, [records]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <span className="editorial-kicker">04 / Pipeline · Outreach CRM</span>
          <h1 className="editorial-h1 mt-1.5">
            Outreach <em className="italic text-brand-700">tracker</em>
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Track every founder you&apos;ve drafted, test-sent, followed up with, or scheduled a
            call with.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveTab("people")}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Users className="h-3.5 w-3.5" />
          Add More Founders
        </button>
      </div>

      {/* Summary KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card-surface p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Tracked</span>
            <Mail className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">{kpis.total}</p>
        </div>
        <div className="card-surface p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Test Sent / Active</span>
            <Send className="h-4 w-4 text-brand-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-brand-700 tabular-nums">{kpis.sent}</p>
        </div>
        <div className="card-surface p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Replied</span>
            <MessageSquare className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-emerald-700 tabular-nums">
            {kpis.replied}
          </p>
        </div>
        <div className="card-surface p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Calls Scheduled</span>
            <Calendar className="h-4 w-4 text-purple-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-purple-700 tabular-nums">{kpis.calls}</p>
        </div>
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(["all", "drafted", "test_sent", "follow_up", "replied", "call_scheduled", "archived"] as const).map(
          (st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-medium transition",
                statusFilter === st
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              )}
            >
              {st === "all" ? "All" : STATUS_META[st].label}
            </button>
          )
        )}
      </div>

      {/* Pipeline Table */}
      <div className="card-surface overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-900">
              {records.length === 0
                ? "No outreach activity yet"
                : "No records in this status"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Draft and test-send an email from the Emails tab and it will appear here
              automatically.
            </p>
            {records.length === 0 && (
              <button
                type="button"
                onClick={() => setActiveTab("emails")}
                className="mt-4 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
              >
                Open Email Studio
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Founder &amp; Startup</th>
                  <th className="px-3 py-3">Subject</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Last Activity</th>
                  <th className="px-3 py-3">Follow-Up</th>
                  <th className="px-3 py-3">Notes</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((rec) => {
                  const match = matchById.get(rec.founderId);
                  if (!match) return null;
                  const { founder } = match;
                  const meta = STATUS_META[rec.status];

                  return (
                    <tr key={rec.founderId} className="align-top hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900">{founder.founderName}</p>
                        <p className="text-xs text-slate-500">
                          {founder.startupName} · {founder.city}
                        </p>
                      </td>
                      <td className="max-w-xs px-3 py-3.5">
                        <p className="truncate text-xs font-medium text-slate-800">
                          {rec.draft.subject}
                        </p>
                        {rec.testRecipient && (
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            Test to: {rec.testRecipient}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3.5">
                        <select
                          aria-label={`Status for ${founder.founderName}`}
                          value={rec.status}
                          onChange={(e) =>
                            updateOutreachStatus(rec.founderId, e.target.value as OutreachStatus)
                          }
                          className={cn(
                            "rounded-full border-0 px-2.5 py-1 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500",
                            meta.pillClass
                          )}
                        >
                          {(Object.keys(STATUS_META) as OutreachStatus[]).map((key) => (
                            <option key={key} value={key} className="bg-white text-slate-900">
                              {STATUS_META[key].label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-3.5 text-xs text-slate-500">
                        {formatRelativeDate(rec.sentAt ?? rec.updatedAt)}
                      </td>
                      <td className="px-3 py-3.5">
                        <input
                          type="date"
                          value={rec.followUpDate ?? ""}
                          onChange={(e) =>
                            updateOutreachRecord(rec.founderId, {
                              followUpDate: e.target.value,
                            })
                          }
                          className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-700 focus:border-brand-500 focus:outline-none"
                        />
                      </td>
                      <td className="px-3 py-3.5">
                        <input
                          type="text"
                          value={rec.notes}
                          onChange={(e) =>
                            updateOutreachRecord(rec.founderId, { notes: e.target.value })
                          }
                          placeholder="Add reply note or next step..."
                          className="w-44 rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-700 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none"
                        />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {rec.previewUrl && (
                            <a
                              href={rec.previewUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-brand-600 hover:bg-brand-50"
                            >
                              Preview
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => openFounderInEmails(rec.founderId)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
