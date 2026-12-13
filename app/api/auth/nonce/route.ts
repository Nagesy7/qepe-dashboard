import { NextResponse } from "next/server";
import { isAddress, randomNonce, sign, siwsMessage } from "@/lib/auth";
import { limited, ipOf } from "@/lib/ratelimit";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const wallet = new URL(req.url).searchParams.get("wallet");
  if (!isAddress(wallet)) return NextResponse.json({ ok: false, error: "valid wallet address required" }, { status: 400 });
  if (limited("nonce:" + ipOf(req), 20, 60_000)) return NextResponse.json({ ok: false, error: "slow down" }, { status: 429 });
  const domain = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "qepe-dashboard.vercel.app").split(",")[0].trim();
  const now = new Date(); const exp = new Date(now.getTime() + 10 * 60_000);
  const message = siwsMessage(domain, wallet, randomNonce(12), now, exp);
  const token = sign({ m: message, exp: exp.getTime() });
  return NextResponse.json({ ok: true, message, token }, { headers: { "Cache-Control": "no-store" } });
}
