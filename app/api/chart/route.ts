import { NextResponse } from "next/server";
import { POOL } from "@/lib/config";
export const revalidate = 120;
export async function GET(req: Request) {
  const tf = new URL(req.url).searchParams.get("tf") === "15m" ? "15m" : "1h";
  const [period, agg] = tf === "15m" ? ["minute", 15] : ["hour", 1];
  const r = await fetch(`https://api.geckoterminal.com/api/v2/networks/solana/pools/${POOL}/ohlcv/${period}?aggregate=${agg}&limit=1000&currency=usd`, { headers: { accept: "application/json" }, next: { revalidate: 120 } });
  if (!r.ok) return NextResponse.json({ ok: false, status: r.status, candles: [] }, { status: 200, headers: { "Cache-Control": "public, s-maxage=30" } });
  const j = await r.json();
  const list: number[][] = j?.data?.attributes?.ohlcv_list || [];
  const candles = list.map(([t, o, h, l, c, v]) => ({ time: t, open: o, high: h, low: l, close: c, volume: v })).sort((a, b) => a.time - b.time);
  return NextResponse.json({ ok: true, tf, candles }, { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600" } });
}
