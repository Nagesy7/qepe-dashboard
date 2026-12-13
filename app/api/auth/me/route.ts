import { NextResponse } from "next/server";
import { readSession, MIN_HOLD } from "@/lib/auth";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const s = readSession(req);
  return NextResponse.json(s ? { ok: true, wallet: s.w, balance: s.bal, exp: s.exp, min: MIN_HOLD } : { ok: false, min: MIN_HOLD }, { headers: { "Cache-Control": "no-store" } });
}
