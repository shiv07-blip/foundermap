import rawStartups from "./indian-startups.json";
import { StartupFounderSchema } from "@/lib/schemas";
import type { StartupFounder } from "@/types";

let cachedStartups: StartupFounder[] | null = null;

export function getAllStartups(): StartupFounder[] {
  if (cachedStartups) {
    return cachedStartups;
  }

  const parsed: StartupFounder[] = [];
  for (const item of rawStartups) {
    const result = StartupFounderSchema.safeParse(item);
    if (!result.success) {
      throw new Error(
        `Invalid startup record in indian-startups.json: ${result.error.message}`
      );
    }
    parsed.push(result.data);
  }

  cachedStartups = parsed;
  return parsed;
}

export function getStartupById(id: string): StartupFounder | undefined {
  return getAllStartups().find((s) => s.id === id);
}
