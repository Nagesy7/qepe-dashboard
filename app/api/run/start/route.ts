import { NextResponse } from "next/server";
import { readSession, qepeBalance, MIN_HOLD, sign, randomId } from "@/lib/auth";
import { limited } from "@/lib/ratelimit";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const s = readSession(req);
  if (!s) return NextResponse.json({ ok: false, error: "sign in first" }, { status: 401 });
  if (limited("start:" + s.w, 40, 10 * 60_000)) return NextResponse.json({ ok: false, error: "too many runs, take a breather" }, { status: 429 });
  try { if ((await qepeBalance(s.w)) < MIN_HOLD) return NextResponse.json({ ok: false, error: "wallet no longer holds enough QEPE" }, { status: 403 }); } catch {}
  const runId = randomId(12); const t = Date.now();
  return NextResponse.json({ ok: true, runId, runToken: sign({ r: runId, w: s.w, t }) }, { headers: { "Cache-Control": "no-store" } });
}
