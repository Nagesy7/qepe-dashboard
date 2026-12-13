// Bullish Badges (off-chain v1). Names and art are public; unlock rules live in the
// BADGE_RULES env var (server-only) so thresholds stay secret. Format:
// [{"id":"diamond-hands","stat":"score","min":N}, ...]  stat: score | rugs | rides | portals
export type BadgeDef = { id: string; n: number; name: string; blurb: string; color: string };
export const BADGES: BadgeDef[] = [
  { id: "diamond-hands", n: 1, name: "Diamond Hands", blurb: "Kept hopping when the candles turned red.", color: "#5ee7ff" },
  { id: "bull-run", n: 2, name: "Bull Run", blurb: "Caught the trend and rode it hard.", color: "#39ff88" },
  { id: "quantum-leap", n: 3, name: "Quantum Leap", blurb: "Phased through the portals like they weren't there.", color: "#b366ff" },
  { id: "moon-mission", n: 4, name: "Moon Mission", blurb: "Few frogs have hopped this far.", color: "#ffd84d" },
  { id: "rug-survivor", n: 5, name: "Rug Survivor", blurb: "Got yanked by rugs and lived to tell it.", color: "#ff7a3d" },
  { id: "green-candle-rider", n: 6, name: "Green Candle Rider", blurb: "Surfed the green candles across the red sea.", color: "#9dff4d" },
];
export type Rule = { id: string; stat: "score" | "rugs" | "rides" | "portals"; min: number };
export function rules(): Rule[] {
  try { const r = JSON.parse(process.env.BADGE_RULES || "[]"); return Array.isArray(r) ? r : []; } catch { return []; }
}
export type RunStats = { score: number; rugs: number; rides: number; portals: number };
export function earned(s: RunStats): string[] {
  return rules().filter(r => Number((s as any)[r.stat] || 0) >= r.min).map(r => r.id);
}
export const badgeImage = (id: string) => "/badges/" + id + ".png";
