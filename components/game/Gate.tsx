"use client";
import { useEffect, useRef, useState } from "react";
import { signIn, waitForProvider, isMobile, phantomBrowseLink } from "./wallet";
import { MINT, DEX_URL } from "@/lib/config";
export default function Gate({ onIn, min }: { onIn: (w: string) => void; min: number }) {
  const [env, setEnv] = useState<"checking" | "injected" | "none">("checking");
  const [busy, setBusy] = useState(false); const busyRef = useRef(false);
  const [status, setStatus] = useState<string | null>(null); const [msg, setMsg] = useState<string | null>(null);
  const [notHolder, setNotHolder] = useState<{ bal: number } | null>(null); const [copied, setCopied] = useState(false);
  const detect = () => { setEnv("checking"); waitForProvider(2000).then(p => setEnv(p ? "injected" : "none")); };
  useEffect(() => { let on = true; waitForProvider(2000).then(p => { if (on) setEnv(p ? "injected" : "none"); }); return () => { on = false; }; }, []);
  const go = async () => {
    if (busyRef.current) return; busyRef.current = true;
    setBusy(true); setMsg(null); setNotHolder(null); setStatus("Looking for your wallet…");
    try {
      const r = await signIn(setStatus);
      if (r.ok && r.wallet) onIn(r.wallet);
      else if (r.error === "no-wallet") setEnv("none");
      else if (r.holder === false) setNotHolder({ bal: r.balance || 0 });
      else setMsg(r.error || "Sign-in failed. Try again.");
    } catch (e: any) { setMsg("Something went wrong: " + String(e?.message || e).slice(0, 140)); }
    busyRef.current = false; setBusy(false); setStatus(null);
  };
  return (
    <div className="gate">
      <div className="gate-in">
        <img src="/token.webp" width={64} height={64} alt="" className="logo" />
        <h2>Holders only 🔒</h2>
        <p>Quantum Hop is for QEPE holders. Hold at least <b>{min.toLocaleString()} QEPE</b>, connect your wallet and sign a free message to play.</p>
        {env === "none" ? (
          <div className="col">
            {isMobile() ? <a className="btn big" href={phantomBrowseLink()}>Open in Phantom to play</a> : <a className="btn big" href="https://phantom.app/download" target="_blank" rel="noreferrer">Install Phantom</a>}
            <span className="small">No Solana wallet found in this browser. {isMobile() ? "This reopens the page inside Phantom, then press Connect once." : ""}</span>
            <button className="btn" onClick={detect}>I have a wallet, check again</button>
          </div>
        ) : <button className="btn big" onClick={go} disabled={busy}>{busy ? (status || "Check your wallet…") : "Connect wallet & verify"}</button>}
        {notHolder ? <p className="dn">This wallet holds {Math.floor(notHolder.bal).toLocaleString()} QEPE. You need {min.toLocaleString()} to play.</p> : null}
        {msg ? <p className="dn" role="alert">{msg}</p> : null}
        <div className="safety">🛡️ Signing is free. It's not a transaction, it can't move funds, and we'll <b>never</b> ask for your seed phrase or private key.</div>
        <div className="small">Official CA</div>
        <div className="ca" style={{ marginBottom: 6 }}>{MINT}</div>
        <div className="links" style={{ justifyContent: "center" }}>
          <button className="btn" onClick={async () => { try { await navigator.clipboard.writeText(MINT); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {} }}>{copied ? "Copied ✓" : "Copy CA"}</button>
          <a className="btn p" href={DEX_URL} target="_blank" rel="noreferrer">Buy on DexScreener</a>
        </div>
      </div>
    </div>
  );
}
