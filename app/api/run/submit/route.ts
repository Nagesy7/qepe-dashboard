import { NextResponse } from "next/server";
import { readSession, unsign } from "@/lib/auth";
import { limited } from "@/lib/ratelimit";
import { claimRun, addScore, walletBadges, grantBadges, type RunRecord } from "@/lib/game-store";
import { earned, BADGES, badgeImage } from "@/lib/badges";
export const dynamic = "force-dynamic";
const MAX_LANES_PER_SEC = 4.5, RUN_TTL = 2 * 3600_000;
export async function POST(req: Request) {
  const s = readSession(req);
  if (!s) return NextResponse.json({ ok: false, error: "sign in first" }, { status: 401 });
  if (limited("submit:" + s.w, 40, 10 * 60_000)) return NextResponse.json({ ok: false, error: "rate limited" }, { status: 429 });
  let b: any; try { b = await req.json(); } catch { b = {}; }
  const t = unsign<{ r: string; w: string; t: number }>(b?.runToken);
  if (!t || t.w !== s.w) return NextResponse.json({ ok: false, error: "invalid run token" }, { status: 401 });
  const now = Date.now(); const dur = now - t.t;
  if (dur > RUN_TTL) return NextResponse.json({ ok: false, error: "run expired" }, { status: 400 });
  const int = (v: any, max: number) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
  const score = int(b.score, 999999), rugs = int(b.rugs, 9999), rides = int(b.rides, 9999), portals = int(b.portals, 9999);
  const maxScore = Math.floor((dur / 1000) * MAX_LANES_PER_SEC) + 3;
  if (score > maxScore) return NextResponse.json({ ok: false, error: "score not plausible for run time" }, { status: 422 });
  if (portals > Math.floor(score / 10) + 1 || rides > score + 5 || rugs > score + 5) return NextResponse.json({ ok: false, error: "stats not plausible" }, { status: 422 });
  const have = new Set((await walletBadges(s.w).catch(() => [])).map(x => x.id));
  const got = earned({ score, rugs, rides, portals });
  const newBadges = got.filter(id => !have.has(id));
  const rec: RunRecord = { runId: t.r, wallet: s.w, score, rugs, rides, portals, durationMs: dur, at: now, newBadges };
  try { await claimRun(rec); } catch { return NextResponse.json({ ok: false, error: "this run was already submitted" }, { status: 409 }); }
  await Promise.all([score > 0 ? addScore(rec) : null, newBadges.length ? grantBadges(s.w, newBadges, t.r) : null]);
  return NextResponse.json({ ok: true, runId: t.r, score, newBadges: newBadges.map(id => { const d = BADGES.find(x => x.id === id)!; return { id, name: d.name, blurb: d.blurb, image: badgeImage(id) }; }) });
}
