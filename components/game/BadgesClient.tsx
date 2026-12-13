"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Gate from "./Gate";
import { short } from "../fmt";
export default function BadgesClient({ min }: { min: number }) {
  const [data, setData] = useState<any>(null); const [need, setNeed] = useState(false);
  const load = () => fetch("/api/badges", { cache: "no-store" }).then(async r => { const j = await r.json(); if (r.status === 401) setNeed(true); else { setNeed(false); setData(j); } });
  useEffect(() => { load(); }, []);
  return (
    <div className="wrap play">
      <div className="topbar"><Link href="/play" className="small">← Quantum Hop</Link><Link href="/" className="small">Dashboard</Link></div>
      <h1 style={{ fontSize: 24, marginTop: 14 }}>My Bullish Badges</h1>
      <div className="sub">Hidden collectibles. Each one unlocks at a secret milestone in Quantum Hop.</div>
      {need ? <div className="stage" style={{ minHeight: 520, marginTop: 14 }}><Gate min={min} onIn={() => load()} /></div> : null}
      {data?.ok ? <>
        <p className="small">{short(data.wallet)} · {data.unlocked}/{data.total} unlocked</p>
        <div className="badges">
          {data.slots.map((s: any) => s.unlocked ? (
            <div className="badge" key={s.n} style={{ borderColor: s.color, boxShadow: "0 0 24px " + s.color + "55" }}><img src={s.image} alt={s.name} /><b>{s.name}</b><span className="small">{s.blurb}</span><span className="small">Unlocked {new Date(s.at).toLocaleDateString()}</span></div>
          ) : (
            <div className="badge locked" key={s.n}><div className="sil">?</div><b>???</b><span className="small">{s.blurb}</span></div>
          ))}
        </div>
        <p className="small">Badges are off-chain for now. They're designed so they could be minted as Solana NFTs later.</p>
      </> : !need ? <p className="skel">Loading…</p> : null}
      <div className="foot">Community-built fan game. Not affiliated with the QEPE team unless they endorse it. Not financial advice.</div>
    </div>
  );
}
