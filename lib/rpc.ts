import { MINT, TOKEN_2022 } from "./config";
// Server-only module. Helius first when HELIUS_API_KEY is set, then the public RPC as fallback.
function rpcList(): string[] {
  const list: string[] = [];
  const key = process.env.HELIUS_API_KEY;
  if (key) list.push("https://mainnet.helius-rpc.com/?api-key=" + encodeURIComponent(key));
  for (const u of (process.env.SOLANA_RPC_URLS || "https://api.mainnet-beta.solana.com").split(",").map(s => s.trim()).filter(Boolean)) list.push(u);
  return list;
}
export async function rpc<T = any>(method: string, params: unknown[], timeoutMs = 45000): Promise<T> {
  let lastErr: unknown;
  const RPCS = rpcList();
  for (let attempt = 0; attempt < 4; attempt++) {
    // Spend the first two attempts on Helius if configured, then fall back.
    const url = RPCS.length > 1 && attempt < 2 ? RPCS[0] : RPCS[RPCS.length - 1];
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), timeoutMs);
      const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: ctl.signal, cache: "no-store" });
      clearTimeout(t);
      const j = await r.json();
      if (j.error) throw new Error(method + ": " + JSON.stringify(j.error));
      return j.result as T;
    } catch (e: any) { lastErr = new Error(redact(String(e?.message || e))); await new Promise(r => setTimeout(r, 1500 * (attempt + 1))); }
  }
  throw lastErr;
}
const ALPH = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
export function b58(bytes: Uint8Array): string {
  let n = 0n; for (const b of bytes) n = (n << 8n) + BigInt(b);
  let s = ""; while (n > 0n) { s = ALPH[Number(n % 58n)] + s; n /= 58n; }
  for (const b of bytes) { if (b === 0) s = "1" + s; else break; }
  return s;
}
export type HolderScan = { holders: number; accounts: number; top: { owner: string; amount: number }[] };
export async function scanHolders(topN = 20): Promise<HolderScan> {
  const res = await rpc<any[]>("getProgramAccounts", [TOKEN_2022, { encoding: "base64", dataSlice: { offset: 32, length: 40 }, filters: [{ memcmp: { offset: 0, bytes: MINT } }] }]);
  let holders = 0;
  const byOwner = new Map<string, number>();
  for (const a of res) {
    const raw = Buffer.from(a.account.data[0], "base64");
    if (raw.length < 40) continue;
    const amt = Number(raw.readBigUInt64LE(32));
    if (amt <= 0) continue;
    holders++;
    const key = raw.subarray(0, 32).toString("base64");
    byOwner.set(key, (byOwner.get(key) || 0) + amt);
  }
  const top = [...byOwner.entries()].sort((a, b) => b[1] - a[1]).slice(0, topN)
    .map(([k, v]) => ({ owner: b58(Buffer.from(k, "base64")), amount: v / 1e6 }));
  return { holders, accounts: res.length, top };
}

function redact(m: string) {
  const key = process.env.HELIUS_API_KEY;
  return (key ? m.split(key).join("***") : m).replace(/api-key=[^&\s"]+/g, "api-key=***");
}
