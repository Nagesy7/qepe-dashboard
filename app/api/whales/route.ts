import { NextResponse } from "next/server";
import { POOL, SUPPLY } from "@/lib/config";
export const revalidate = 60;
const MIN_USD = 1000, MIN_PCT = 0.25;
export async function GET() {
  const r = await fetch(`https://api.geckoterminal.com/api/v2/networks/solana/pools/${POOL}/trades?trade_volume_in_usd_greater_than=300`, { headers: { accept: "application/json" }, next: { revalidate: 60 } });
  if (!r.ok) return NextResponse.json({ ok: false, status: r.status, moves: [] }, { headers: { "Cache-Control": "public, s-maxage=30" } });
  const j = await r.json();
  const moves = (j?.data || []).map((d: any) => {
    const a = d.attributes; const buy = a.kind === "buy";
    const tokens = Number(buy ? a.to_token_amount : a.from_token_amount);
    return { kind: buy ? "buy" : "sell", usd: Number(a.volume_in_usd), tokens, pct: (tokens / SUPPLY) * 100, ts: Date.parse(a.block_timestamp), tx: a.tx_hash, wallet: a.tx_from_address };
  }).filter((m: any) => m.usd >= MIN_USD || m.pct >= MIN_PCT).sort((a: any, b: any) => b.ts - a.ts).slice(0, 40);
  return NextResponse.json({ ok: true, minUsd: MIN_USD, minPct: MIN_PCT, moves }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
}
