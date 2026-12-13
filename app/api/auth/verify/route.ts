import { NextResponse } from "next/server";
import { unsign, verifyEd25519, qepeBalance, sign, COOKIE, SESSION_TTL, MIN_HOLD, isAddress } from "@/lib/auth";
import { limited, ipOf } from "@/lib/ratelimit";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  if (limited("verify:" + ipOf(req), 15, 60_000)) return NextResponse.json({ ok: false, error: "slow down" }, { status: 429 });
  let body: any; try { body = await req.json(); } catch { body = null; }
  const { message, token, signature } = body || {};
  if (typeof message !== "string" || typeof token !== "string" || typeof signature !== "string") return NextResponse.json({ ok: false, error: "signed message required" }, { status: 400 });
  const t = unsign<{ m: string; exp: number }>(token);
  if (!t || t.m !== message) return NextResponse.json({ ok: false, error: "unknown or tampered sign-in message" }, { status: 401 });
  if (t.exp < Date.now()) return NextResponse.json({ ok: false, error: "sign-in message expired, try again" }, { status: 401 });
  const lines = message.split("\n"); const wallet = lines[1]?.trim();
  const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "").split(",")[0].trim();
  if (!lines[0].startsWith(host + " ")) return NextResponse.json({ ok: false, error: "domain mismatch" }, { status: 401 });
  if (!isAddress(wallet) || !verifyEd25519(wallet, message, signature)) return NextResponse.json({ ok: false, error: "signature check failed" }, { status: 401 });
  let bal = 0;
  try { bal = await qepeBalance(wallet, 0); } catch { return NextResponse.json({ ok: false, error: "couldn't read your balance right now, try again" }, { status: 503 }); }
  if (bal < MIN_HOLD) return NextResponse.json({ ok: false, holder: false, wallet, balance: bal, min: MIN_HOLD, error: "not enough QEPE" }, { status: 403 });
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL;
  const res = NextResponse.json({ ok: true, holder: true, wallet, balance: bal, min: MIN_HOLD, exp });
  res.cookies.set(COOKIE, sign({ w: wallet, exp, bal }), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: SESSION_TTL });
  return res;
}
