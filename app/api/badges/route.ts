import { NextResponse } from "next/server";
import { readSession } from "@/lib/auth";
import { walletBadges } from "@/lib/game-store";
import { BADGES, badgeImage } from "@/lib/badges";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const s = readSession(req);
  if (!s) return NextResponse.json({ ok: false, error: "sign in first", total: BADGES.length }, { status: 401 });
  const have = new Map((await walletBadges(s.w).catch(() => [])).map(b => [b.id, b.at]));
  const slots = BADGES.map(b => have.has(b.id)
    ? { n: b.n, unlocked: true, id: b.id, name: b.name, blurb: b.blurb, color: b.color, image: badgeImage(b.id), at: have.get(b.id) }
    : { n: b.n, unlocked: false, name: "???", blurb: "Keep hopping to find out." });
  return NextResponse.json({ ok: true, wallet: s.w, unlocked: have.size, total: BADGES.length, slots }, { headers: { "Cache-Control": "no-store" } });
}
