"use client";
import { useState } from "react";
import { signIn, isMobile, phantomBrowseLink } from "./wallet";
import { MINT, DEX_URL } from "@/lib/config";
export default function Gate({ onIn, min }: { onIn: (w: string) => void; min: number }) {
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<string | null>(null); const [noWallet, setNoWallet] = useState(false); const [notHolder, setNotHolder] = useState<{ bal: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const go = async () => {
    setBusy(true); setMsg(null); setNotHolder(null);
    try {
      const r = await signIn();
      if (r.ok && r.wallet) onIn(r.wallet);
      else if (r.error === "no-wallet") setNoWallet(true);
      else if (r.holder === false) setNotHolder({ bal: r.balance || 0 });
      else setMsg(r.error || "Sign-in failed");
    } catch (e: any) { setMsg(/reject|denied|cancel/i.test(String(e?.message)) ? "You cancelled the request." : String(e?.message || e)); }
    setBusy(false);
  };
  return (
    <div className="gate">
      <div className="gate-in">
        <img src="/token.webp" width={72} height={72} alt="" className="logo" />
        <h2>Holders only 🔒</h2>
        <p>Quantum Hop is for QEPE holders. Hold at least <b>{min.toLocaleString()} QEPE</b>, connect your wallet and sign a free message to play.</p>
        {!noWallet ? <button className="btn big" onClick={go} disabled={busy}>{busy ? "Check your wallet…" : "Connect wallet & verify"}</button> : (
          <div className="col">
            {isMobile() ? <a className="btn big" href={phantomBrowseLink()}>Open in Phantom</a> : <a className="btn big" href="https://phantom.app/download" target="_blank" rel="noreferrer">Install Phantom</a>}
            <span className="small">No Solana wallet found in this browser.</span>
          </div>)}
        {notHolder ? <p className="dn">This wallet holds {Math.floor(notHolder.bal).toLocaleString()} QEPE. You need {min.toLocaleString()} to play.</p> : null}
        {msg ? <p className="dn">{msg}</p> : null}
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
