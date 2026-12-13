import { createHmac, timingSafeEqual, createPublicKey, verify as edVerify, randomBytes } from "node:crypto";
import { MINT } from "./config";
import { rpc } from "./rpc";

export const COOKIE = "qh_session";
export const SESSION_TTL = 24 * 3600;
export const MIN_HOLD = Number(process.env.MIN_HOLD_QEPE || 10000);

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET not configured");
  return s;
}
const b64u = (b: Buffer | string) => Buffer.from(b).toString("base64url");
export function sign(obj: object): string {
  const p = b64u(JSON.stringify(obj));
  return p + "." + createHmac("sha256", secret()).update(p).digest("base64url");
}
export function unsign<T = any>(tok?: string | null): T | null {
  if (!tok || typeof tok !== "string") return null;
  const [p, s] = tok.split(".");
  if (!p || !s) return null;
  const want = createHmac("sha256", secret()).update(p).digest();
  let got: Buffer; try { got = Buffer.from(s, "base64url"); } catch { return null; }
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  try { return JSON.parse(Buffer.from(p, "base64url").toString()); } catch { return null; }
}
export const randomId = (n = 12) => randomBytes(n).toString("base64url");
// SIWS/CAIP-122 requires the nonce to be alphanumeric (>= 8 chars). base64url adds "-" and "_", which
// strict wallets (Phantom) reject as a malformed sign-in message.
export const randomNonce = (n = 12) => randomBytes(n).toString("hex");

const ALPH = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
export function b58decode(s: string): Buffer {
  let n = 0n;
  for (const c of s) { const i = ALPH.indexOf(c); if (i < 0) throw new Error("bad base58"); n = n * 58n + BigInt(i); }
  const bytes: number[] = [];
  while (n > 0n) { bytes.unshift(Number(n & 255n)); n >>= 8n; }
  for (const c of s) { if (c === "1") bytes.unshift(0); else break; }
  return Buffer.from(bytes);
}
export function isAddress(a: unknown): a is string {
  if (typeof a !== "string" || a.length < 32 || a.length > 44) return false;
  try { return b58decode(a).length === 32; } catch { return false; }
}
export function verifyEd25519(address: string, message: string, sigB64: string): boolean {
  try {
    const pub = b58decode(address);
    const sig = Buffer.from(sigB64, "base64");
    if (pub.length !== 32 || sig.length !== 64) return false;
    const key = createPublicKey({ key: { kty: "OKP", crv: "Ed25519", x: pub.toString("base64url") }, format: "jwk" });
    return edVerify(null, Buffer.from(message, "utf8"), key, sig);
  } catch { return false; }
}

const balCache = new Map<string, { at: number; bal: number }>();
export async function qepeBalance(owner: string, maxAgeMs = 5 * 60_000): Promise<number> {
  const c = balCache.get(owner);
  if (c && Date.now() - c.at < maxAgeMs) return c.bal;
  const res = await rpc<any>("getTokenAccountsByOwner", [owner, { mint: MINT }, { encoding: "jsonParsed", commitment: "confirmed" }], 20000);
  let bal = 0;
  for (const a of res?.value || []) bal += Number(a?.account?.data?.parsed?.info?.tokenAmount?.uiAmount || 0);
  balCache.set(owner, { at: Date.now(), bal });
  return bal;
}

export type Session = { w: string; exp: number; bal: number };
export function readSession(req: Request & { cookies?: any }): Session | null {
  const raw = (req as any).cookies?.get?.(COOKIE)?.value ?? parseCookie(req.headers.get("cookie") || "")[COOKIE];
  const s = unsign<Session>(raw);
  if (!s || !s.w || !s.exp || s.exp * 1000 < Date.now()) return null;
  return s;
}
function parseCookie(h: string): Record<string, string> {
  const o: Record<string, string> = {};
  for (const part of h.split(";")) { const i = part.indexOf("="); if (i > 0) o[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim()); }
  return o;
}
export function siwsMessage(domain: string, address: string, nonce: string, issued: Date, exp: Date) {
  return `${domain} wants you to sign in with your Solana account:
${address}

Sign in to Quantum Hop to show you hold QEPE. This is free. It is not a transaction and cannot move any funds.

URI: https://${domain}/play
Version: 1
Chain ID: mainnet
Nonce: ${nonce}
Issued At: ${issued.toISOString()}
Expiration Time: ${exp.toISOString()}`;
}
