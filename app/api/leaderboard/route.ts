import { NextResponse } from "next/server";
import { allTime, daily, dayKey } from "@/lib/game-store";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const [all, day] = await Promise.all([allTime(50), daily(50)]);
    return NextResponse.json({ ok: true, day: dayKey(), daily: day, allTime: all }, { headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=60" } });
  } catch (e: any) { return NextResponse.json({ ok: false, error: "leaderboard unavailable", daily: [], allTime: [] }, { status: 200 }); }
}
