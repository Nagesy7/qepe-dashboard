import { put, head } from "@vercel/blob";
export type Snap = { t: number; holders: number };
const PATH = "qepe/holder-snapshots.json";
// Seed points from earlier manual scans (same method: token accounts with balance > 0)
export const SEED: Snap[] = [
  { t: Date.parse("2026-12-12T23:00:00+11:00"), holders: 3426 },
  { t: Date.parse("2026-12-13T01:00:00+11:00"), holders: 3434 },
];
export const hasBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;
export async function readSnaps(): Promise<Snap[]> {
  if (!hasBlob()) return SEED;
  try {
    const h = await head(PATH);
    const r = await fetch(h.url + "?t=" + Date.now(), { cache: "no-store" });
    const j = await r.json();
    return Array.isArray(j) && j.length ? j : SEED;
  } catch { return SEED; }
}
export async function writeSnaps(s: Snap[]) {
  if (!hasBlob()) return;
  await put(PATH, JSON.stringify(s), { access: "public", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json", cacheControlMaxAge: 60 });
}
