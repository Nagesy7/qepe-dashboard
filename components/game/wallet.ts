"use client";
// Minimal injected-wallet sign-in (Phantom first). Only connect + signMessage; never transactions.
export function getProvider(): any {
  const w: any = typeof window !== "undefined" ? window : {};
  if (w.phantom?.solana?.isPhantom) return w.phantom.solana;
  if (w.solana?.isPhantom) return w.solana;
  if (w.solflare?.isSolflare) return w.solflare;
  if (w.backpack?.solana) return w.backpack.solana;
  return w.solana || null;
}
export const isMobile = () => typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
export const phantomBrowseLink = () => "https://phantom.app/ul/browse/" + encodeURIComponent(location.href) + "?ref=" + encodeURIComponent(location.origin);
function toB64(u8: Uint8Array) { let s = ""; for (const b of u8) s += String.fromCharCode(b); return btoa(s); }
export type SignInResult = { ok: boolean; holder?: boolean; wallet?: string; balance?: number; min?: number; error?: string };
export async function signIn(): Promise<SignInResult> {
  const p = getProvider();
  if (!p) return { ok: false, error: "no-wallet" };
  const r = await p.connect();
  const pk = (r?.publicKey || p.publicKey)?.toString();
  if (!pk) return { ok: false, error: "Wallet didn't share an address" };
  const n = await fetch("/api/auth/nonce?wallet=" + pk, { cache: "no-store" }).then(r => r.json());
  if (!n.ok) return { ok: false, error: n.error };
  const enc = new TextEncoder().encode(n.message);
  const out = await p.signMessage(enc, "utf8");
  const sig: Uint8Array = out?.signature || out;
  const v = await fetch("/api/auth/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: n.message, token: n.token, signature: toB64(new Uint8Array(sig)) }) }).then(r => r.json());
  return v;
}
export async function me() { return fetch("/api/auth/me", { cache: "no-store" }).then(r => r.json()).catch(() => ({ ok: false })); }
export async function logout() { await fetch("/api/auth/logout", { method: "POST" }); try { await getProvider()?.disconnect?.(); } catch {} }
