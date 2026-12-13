"use client";
// Injected-wallet sign-in (Phantom first). Only connect + signMessage; never transactions.
export function getProvider(): any {
  const w: any = typeof window !== "undefined" ? window : {};
  if (w.phantom?.solana?.isPhantom) return w.phantom.solana;
  if (w.solana?.isPhantom) return w.solana;
  if (w.solflare?.isSolflare) return w.solflare;
  if (w.backpack?.solana) return w.backpack.solana;
  return w.solana || null;
}
/** Injected providers can show up after page load (in-app browsers), so wait briefly instead of checking once. */
export function waitForProvider(timeoutMs = 2500): Promise<any | null> {
  return new Promise(resolve => {
    const now = getProvider(); if (now) return resolve(now);
    const t0 = Date.now(); let done = false;
    const finish = (p: any) => { if (done) return; done = true; clearInterval(iv); window.removeEventListener("phantom#initialized", onInit); resolve(p); };
    const onInit = () => finish(getProvider());
    window.addEventListener("phantom#initialized", onInit);
    const iv = setInterval(() => { const p = getProvider(); if (p || Date.now() - t0 > timeoutMs) finish(p || null); }, 100);
  });
}
export const isMobile = () => typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
/** Only for phones with no injected wallet: reopen this page inside Phantom's in-app browser. */
export const phantomBrowseLink = () => "https://phantom.app/ul/browse/" + encodeURIComponent(location.href) + "?ref=" + encodeURIComponent(location.origin);
function toB64(u8: Uint8Array) { let s = ""; for (const b of u8) s += String.fromCharCode(b); return btoa(s); }
function toBytes(sig: any): Uint8Array | null {
  const x = sig?.signature ?? sig;
  if (x instanceof Uint8Array) return x;
  if (x instanceof ArrayBuffer) return new Uint8Array(x);
  if (Array.isArray(x)) return Uint8Array.from(x);
  if (x?.data && Array.isArray(x.data)) return Uint8Array.from(x.data);
  return null;
}
export type SignInResult = { ok: boolean; holder?: boolean; wallet?: string; balance?: number; min?: number; error?: string };
let inflight: Promise<SignInResult> | null = null;
/** One sign-in at a time: a second tap while one is running joins it instead of starting another. */
export function signIn(onStatus?: (s: string) => void): Promise<SignInResult> {
  if (inflight) return inflight;
  inflight = run(onStatus).finally(() => { inflight = null; });
  return inflight;
}
async function run(onStatus?: (s: string) => void): Promise<SignInResult> {
  const p = await waitForProvider(2500);
  if (!p) return { ok: false, error: "no-wallet" };
  onStatus?.("Connecting to your wallet…");
  let pk: string | undefined = p.isConnected && p.publicKey ? p.publicKey.toString() : undefined;
  if (!pk) { const r = await p.connect(); pk = (r?.publicKey || p.publicKey)?.toString(); }
  if (!pk) return { ok: false, error: "Your wallet didn't share an address. Unlock it and try again." };
  const n = await fetch("/api/auth/nonce?wallet=" + encodeURIComponent(pk), { cache: "no-store" }).then(r => r.json()).catch(() => null);
  if (!n?.ok) return { ok: false, error: n?.error || "Couldn't reach the server for a sign-in message. Try again." };
  onStatus?.("Approve the free sign-in message in your wallet…");
  let sigBytes: Uint8Array | null;
  try {
    const out = await p.signMessage(new TextEncoder().encode(n.message), "utf8");
    sigBytes = toBytes(out);
  } catch (e: any) {
    const msg = String(e?.message || e);
    if (e?.code === 4001 || /reject|denied|cancel|declin/i.test(msg)) return { ok: false, error: "You cancelled the signature request. Tap again when you're ready." };
    return { ok: false, error: "Your wallet couldn't sign the message (" + msg.slice(0, 120) + "). Update or unlock Phantom and try again." };
  }
  if (!sigBytes || sigBytes.length !== 64) return { ok: false, error: "Your wallet returned a signature in an unexpected format. Update Phantom and try again." };
  onStatus?.("Checking your QEPE balance…");
  const v = await fetch("/api/auth/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: n.message, token: n.token, signature: toB64(sigBytes) }) }).then(r => r.json()).catch(() => null);
  return v || { ok: false, error: "Couldn't reach the server to verify. Try again." };
}
export async function me() { return fetch("/api/auth/me", { cache: "no-store" }).then(r => r.json()).catch(() => ({ ok: false })); }
export async function logout() { await fetch("/api/auth/logout", { method: "POST" }); try { await getProvider()?.disconnect?.(); } catch {} }
