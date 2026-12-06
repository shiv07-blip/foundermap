"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { SAMPLE_USER_PROFILE } from "@/data/sample-profile";
import type {
  EmailDraft,
  OutreachRecord,
  OutreachStatus,
  RankedMatch,
  UserProfile,
} from "@/types";

export type AppTab = "background" | "people" | "emails" | "outreach" | "engine";

interface SystemHealth {
  startupsCount: number;
  ollamaAvailable: boolean;
  ollamaModels: string[];
  smtpConfigured: boolean;
}

interface AppContextValue {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  profile: UserProfile;
  setProfile: React.Dispatch<React.SetStateAction<UserProfile>>;
  hasCompletedOnboarding: boolean;
  setHasCompletedOnboarding: (done: boolean) => void;
  matches: RankedMatch[];
  isRanking: boolean;
  refreshMatches: (overrideProfile?: UserProfile) => Promise<void>;
  selectedFounderIds: string[];
  toggleFounderSelection: (founderId: string) => void;
  selectTopFounders: (count: number) => void;
  clearSelection: () => void;
  activeEmailFounderId: string | null;
  setActiveEmailFounderId: (id: string | null) => void;
  outreachMap: Record<string, OutreachRecord>;
  upsertDraft: (draft: EmailDraft) => void;
  updateOutreachRecord: (
    founderId: string,
    patch: Partial<Omit<OutreachRecord, "founderId">>
  ) => void;
  updateOutreachStatus: (founderId: string, status: OutreachStatus) => void;
  openFounderInEmails: (founderId: string) => void;
  health: SystemHealth;
  resetDemoState: () => void;
}

const STORAGE_KEYS = {
  profile: "foundermap:profile:v1",
  onboarding: "foundermap:onboarded:v1",
  outreach: "foundermap:outreach:v1",
  selected: "foundermap:selected:v1",
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [activeTab, setActiveTab] = useState<AppTab>("background");
  const [profile, setProfile] = useState<UserProfile>(SAMPLE_USER_PROFILE);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [matches, setMatches] = useState<RankedMatch[]>([]);
  const [isRanking, setIsRanking] = useState(false);
  const [selectedFounderIds, setSelectedFounderIds] = useState<string[]>([]);
  const [activeEmailFounderId, setActiveEmailFounderId] = useState<string | null>(null);
  const [outreachMap, setOutreachMap] = useState<Record<string, OutreachRecord>>({});
  const [hydrated, setHydrated] = useState(false);
  const [health, setHealth] = useState<SystemHealth>({
    startupsCount: 73,
    ollamaAvailable: false,
    ollamaModels: [],
    smtpConfigured: false,
  });

  // Hydrate persisted state from localStorage on client mount
  useEffect(() => {
    try {
      const savedProfile = window.localStorage.getItem(STORAGE_KEYS.profile);
      if (savedProfile) {
        setProfile(JSON.parse(savedProfile) as UserProfile);
      }
      const savedOnboarded = window.localStorage.getItem(STORAGE_KEYS.onboarding);
      if (savedOnboarded === "true") {
        setHasCompletedOnboarding(true);
      }
      const savedOutreach = window.localStorage.getItem(STORAGE_KEYS.outreach);
      if (savedOutreach) {
        setOutreachMap(JSON.parse(savedOutreach) as Record<string, OutreachRecord>);
      }
      const savedSelected = window.localStorage.getItem(STORAGE_KEYS.selected);
      if (savedSelected) {
        setSelectedFounderIds(JSON.parse(savedSelected) as string[]);
      }
    } catch {
      // Ignore malformed localStorage entries
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist changes back to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
      window.localStorage.setItem(
        STORAGE_KEYS.onboarding,
        hasCompletedOnboarding ? "true" : "false"
      );
      window.localStorage.setItem(STORAGE_KEYS.outreach, JSON.stringify(outreachMap));
      window.localStorage.setItem(
        STORAGE_KEYS.selected,
        JSON.stringify(selectedFounderIds)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [hydrated, profile, hasCompletedOnboarding, outreachMap, selectedFounderIds]);

  // Fetch system health once
  useEffect(() => {
    fetch("/api/health")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SystemHealth | null) => {
        if (data) setHealth(data);
      })
      .catch(() => {
        // Non-fatal
      });
  }, []);

  const refreshMatches = useCallback(
    async (overrideProfile?: UserProfile) => {
      const targetProfile = overrideProfile ?? profile;
      setIsRanking(true);
      try {
        const res = await fetch("/api/match", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profile: targetProfile }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { matches: RankedMatch[] };
        setMatches(data.matches);
      } finally {
        setIsRanking(false);
      }
    },
    [profile]
  );

  // Initial rank once hydrated
  useEffect(() => {
    if (!hydrated) return;
    void refreshMatches();
  }, [hydrated, refreshMatches]);

  const toggleFounderSelection = useCallback((founderId: string) => {
    setSelectedFounderIds((prev) =>
      prev.includes(founderId) ? prev.filter((id) => id !== founderId) : [...prev, founderId]
    );
  }, []);

  const selectTopFounders = useCallback(
    (count: number) => {
      const topIds = matches.slice(0, count).map((m) => m.founder.id);
      setSelectedFounderIds(topIds);
    },
    [matches]
  );

  const clearSelection = useCallback(() => {
    setSelectedFounderIds([]);
  }, []);

  const upsertDraft = useCallback((draft: EmailDraft) => {
    setOutreachMap((prev) => {
      const existing = prev[draft.founderId];
      const now = new Date().toISOString();
      return {
        ...prev,
        [draft.founderId]: {
          founderId: draft.founderId,
          status: existing?.status ?? "drafted",
          draft,
          testRecipient: existing?.testRecipient,
          sentAt: existing?.sentAt,
          previewUrl: existing?.previewUrl,
          deliveryMode: existing?.deliveryMode,
          rawMime: existing?.rawMime,
          followUpDate: existing?.followUpDate,
          notes: existing?.notes ?? "",
          updatedAt: now,
        },
      };
    });
  }, []);

  const updateOutreachRecord = useCallback(
    (founderId: string, patch: Partial<Omit<OutreachRecord, "founderId">>) => {
      setOutreachMap((prev) => {
        const existing = prev[founderId];
        if (!existing) return prev;
        return {
          ...prev,
          [founderId]: {
            ...existing,
            ...patch,
            updatedAt: new Date().toISOString(),
          },
        };
      });
    },
    []
  );

  const updateOutreachStatus = useCallback((founderId: string, status: OutreachStatus) => {
    setOutreachMap((prev) => {
      const existing = prev[founderId];
      if (!existing) return prev;
      return {
        ...prev,
        [founderId]: {
          ...existing,
          status,
          updatedAt: new Date().toISOString(),
        },
      };
    });
  }, []);

  const openFounderInEmails = useCallback((founderId: string) => {
    setSelectedFounderIds((prev) => (prev.includes(founderId) ? prev : [founderId, ...prev]));
    setActiveEmailFounderId(founderId);
    setActiveTab("emails");
  }, []);

  const resetDemoState = useCallback(() => {
    setProfile(SAMPLE_USER_PROFILE);
    setHasCompletedOnboarding(false);
    setOutreachMap({});
    setSelectedFounderIds([]);
    setActiveEmailFounderId(null);
    setActiveTab("background");
    try {
      Object.values(STORAGE_KEYS).forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      activeTab,
      setActiveTab,
      profile,
      setProfile,
      hasCompletedOnboarding,
      setHasCompletedOnboarding,
      matches,
      isRanking,
      refreshMatches,
      selectedFounderIds,
      toggleFounderSelection,
      selectTopFounders,
      clearSelection,
      activeEmailFounderId,
      setActiveEmailFounderId,
      outreachMap,
      upsertDraft,
      updateOutreachRecord,
      updateOutreachStatus,
      openFounderInEmails,
      health,
      resetDemoState,
    }),
    [
      activeTab,
      profile,
      hasCompletedOnboarding,
      matches,
      isRanking,
      refreshMatches,
      selectedFounderIds,
      toggleFounderSelection,
      selectTopFounders,
      clearSelection,
      activeEmailFounderId,
      outreachMap,
      upsertDraft,
      updateOutreachRecord,
      updateOutreachStatus,
      openFounderInEmails,
      health,
      resetDemoState,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
