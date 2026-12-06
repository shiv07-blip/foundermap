import { NextResponse } from "next/server";
import { getAllStartups } from "@/data/startups";

export async function GET(): Promise<NextResponse> {
  const startups = getAllStartups();

  const sectorCounts: Record<string, number> = {};
  const cityCounts: Record<string, number> = {};
  for (const s of startups) {
    sectorCounts[s.sector] = (sectorCounts[s.sector] ?? 0) + 1;
    cityCounts[s.city] = (cityCounts[s.city] ?? 0) + 1;
  }

  return NextResponse.json({
    count: startups.length,
    sectorCounts,
    cityCounts,
    startups,
  });
}
