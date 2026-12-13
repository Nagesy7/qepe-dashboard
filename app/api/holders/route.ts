import { NextResponse } from "next/server";
import { scanHolders } from "@/lib/rpc";
import { readSnaps, writeSnaps, hasBlob } from "@/lib/store";
import { POOL_LABELS, SUPPLY } from "@/lib/config";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
let mem: { at: number; data: any } | null = null;
export async function GET(req: Request) {
  const force = new URL(req.url).searchParams.has("snap");
  if (!force && mem && Date.now() - mem.at < 240_000) return out(mem.data);
  let snaps = await readSnaps();
  try {
    const scan = await scanHolders(20);
    const now = Date.now();
    const last = snaps[snaps.length - 1];
    if (!last || now - last.t > 25 * 60_000) {
      snaps = [...snaps, { t: now, holders: scan.holders }].slice(-3000);
      await writeSnaps(snaps).catch(() => {});
    }
    const data = {
      ok: true, updatedAt: now, holders: scan.holders, tokenAccounts: scan.accounts,
      top: scan.top.map((h, i) => ({ rank: i + 1, owner: h.owner, amount: h.amount, pct: (h.amount / SUPPLY) * 100, label: POOL_LABELS[h.owner] || null })),
      history: snaps, historyStored: hasBlob(),
    };
    mem = { at: now, data };
    return out(data);
  } catch (e: any) {
    if (mem) return out({ ...mem.data, stale: true });
    const last = snaps[snaps.length - 1];
    return out({ ok: false, error: String(e?.message || e).slice(0, 200), holders: last?.holders ?? null, updatedAt: last?.t ?? null, top: [], history: snaps, stale: true }, 60);
  }
}
function out(data: any, s = 300) {
  return NextResponse.json(data, { headers: { "Cache-Control": `public, s-maxage=${s}, stale-while-revalidate=900` } });
}
