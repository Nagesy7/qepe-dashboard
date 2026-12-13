import { put, list, head } from "@vercel/blob";
export type RunRecord = { runId: string; wallet: string; score: number; rugs: number; rides: number; portals: number; durationMs: number; at: number; newBadges: string[] };
const inv = (score: number) => String(999999 - Math.max(0, Math.min(999999, Math.floor(score)))).padStart(6, "0");
export const dayKey = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);
const P = process.env.GAME_BLOB_PREFIX || "game";
const opts = { access: "public" as const, addRandomSuffix: false, contentType: "application/json" };

/** Throws if this run was already submitted (one submission per run). */
export async function claimRun(rec: RunRecord) {
  await put(`${P}/runs/${rec.runId}.json`, JSON.stringify(rec), { ...opts, allowOverwrite: false, cacheControlMaxAge: 3600 });
}
export async function addScore(rec: RunRecord) {
  const name = `${inv(rec.score)}_${rec.wallet}_${rec.runId}.json`;
  const body = JSON.stringify({ s: rec.score, w: rec.wallet, t: rec.at });
  await Promise.all([
    put(`${P}/lb/all/${name}`, body, { ...opts, allowOverwrite: true }),
    put(`${P}/lb/day/${dayKey(rec.at)}/${name}`, body, { ...opts, allowOverwrite: true }),
  ]);
}
export type Row = { rank: number; wallet: string; score: number; runId: string };
async function board(prefix: string, n: number): Promise<Row[]> {
  const { blobs } = await list({ prefix, limit: 1000 });
  const parsed = blobs.map(b => {
    const m = b.pathname.slice(prefix.length).match(/^(\d{6})_([1-9A-HJ-NP-Za-km-z]{32,44})_([A-Za-z0-9_-]+)\.json$/);
    return m ? { score: 999999 - Number(m[1]), wallet: m[2], runId: m[3] } : null;
  }).filter(Boolean) as Omit<Row, "rank">[];
  parsed.sort((a, b) => b.score - a.score);
  const seen = new Set<string>(); const out: Row[] = [];
  for (const p of parsed) { if (seen.has(p.wallet)) continue; seen.add(p.wallet); out.push({ rank: out.length + 1, ...p }); if (out.length >= n) break; }
  return out;
}
export const allTime = (n = 50) => board(`${P}/lb/all/`, n);
export const daily = (n = 50) => board(`${P}/lb/day/${dayKey()}/`, n);
export async function getRun(runId: string): Promise<RunRecord | null> {
  if (!/^[A-Za-z0-9_-]{8,40}$/.test(runId)) return null;
  try { const h = await head(`${P}/runs/${runId}.json`); const r = await fetch(h.url, { cache: "no-store" }); return await r.json(); } catch { return null; }
}
export async function walletBadges(wallet: string): Promise<{ id: string; at: number }[]> {
  const { blobs } = await list({ prefix: `${P}/badges/${wallet}/`, limit: 100 });
  return blobs.map(b => ({ id: b.pathname.split("/").pop()!.replace(/\.json$/, ""), at: new Date(b.uploadedAt).getTime() }));
}
export async function grantBadges(wallet: string, ids: string[], runId: string) {
  await Promise.all(ids.map(id => put(`${P}/badges/${wallet}/${id}.json`, JSON.stringify({ id, runId, at: Date.now() }), { ...opts, allowOverwrite: true })));
}
