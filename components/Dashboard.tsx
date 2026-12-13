"use client";
import { useEffect, useState, useCallback } from "react";
import { MINT, DEX_URL, X_URL, SUPPLY } from "@/lib/config";
import { usd, num, price, short, ago, pctc } from "./fmt";
import PriceChart from "./PriceChart";
import HolderTrend from "./HolderTrend";

type Pair = any;
function useJson<T>(url: string, ms: number) {
  const [data, setData] = useState<T | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const load = useCallback(async () => {
    try { const r = await fetch(url, { cache: "no-store" }); const j = await r.json(); setData(j); setErr(null); } catch (e: any) { setErr(String(e)); }
  }, [url]);
  useEffect(() => { load(); const id = setInterval(load, ms); return () => clearInterval(id); }, [load, ms]);
  return { data, err };
}

export default function Dashboard() {
  const dex = useJson<Pair[]>("https://api.dexscreener.com/tokens/v1/solana/" + MINT, 30000);
  const holders = useJson<any>("/api/holders", 120000);
  const whales = useJson<any>("/api/whales", 60000);
  const [copied, setCopied] = useState(false);
  const [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick(x => x + 1), 10000); return () => clearInterval(id); }, []);

  const pairs = Array.isArray(dex.data) ? dex.data : [];
  const main = pairs.find(p => p.pairAddress === "ctAdHpqLb6XFdKMjhKHRnv28uP6pe3f66ABUDv7CKhG") || pairs[0];
  const liq = pairs.reduce((s, p) => s + (p?.liquidity?.usd || 0), 0);
  const vol = (k: string) => pairs.reduce((s, p) => s + (p?.volume?.[k] || 0), 0);
  const tx = (k: string) => pairs.reduce((s, p) => ({ b: s.b + (p?.txns?.[k]?.buys || 0), s: s.s + (p?.txns?.[k]?.sells || 0) }), { b: 0, s: 0 });
  const mc = main?.marketCap; const pc = main?.priceChange || {};

  const copy = async () => { try { await navigator.clipboard.writeText(MINT); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {} };

  return (
    <div className="wrap">
      <div className="hero">
        <img src="/banner.webp" srcSet="/banner-750.webp 750w, /banner.webp 1500w" sizes="(max-width: 1128px) 100vw, 1100px" width={1500} height={500} alt="Quantum Pepe dissolving into pixels" fetchPriority="high" />
      </div>
      <div className="banner">
        <span className="warn">⚠️</span>
        <span>Only official CA: <b className="mono">A5uL…5AaL</b>. <b>QEPE is not relaunching.</b> Never send tokens to anyone.</span>
        <button className="btn" onClick={copy}>{copied ? "Copied ✓" : "Copy CA"}</button>
        <a className="btn p" href={DEX_URL} target="_blank" rel="noreferrer">DexScreener</a>
        <a className="btn p" href={X_URL} target="_blank" rel="noreferrer">@Qepe_OnSol</a>
      </div>

      <div className="hdr">
        <img className="logo" src="/token.webp" width={56} height={56} alt="QEPE token" />
        <div>
          <h1>Quantum Pepe · $QEPE</h1>
          <div className="sub"><span className="pulse" /> Live community dashboard · Solana</div>
          <div className="ca">{MINT}</div>
        </div>
      </div>

      <a className="cta" href="/play"><img src="/token.webp" alt="" /><div><b>Play Quantum Hop 🐸⚡</b><div className="small">Holder-only game · leaderboard · hidden Bullish Badges</div></div><span className="go">Play ▶</span></a>

      <div className="grid">
        <Stat k="Price" v={price(main ? Number(main.priceUsd) : null)} d={pc.h24 != null ? <span className={pc.h24 >= 0 ? "up" : "dn"}>{pctc(pc.h24)} 24h · {pctc(pc.h1)} 1h</span> : null} glow />
        <Stat k="Market cap" v={usd(mc)} d={<span className="mut">Supply {num(SUPPLY)}</span>} glow />
        <Stat k="Liquidity" v={usd(liq)} d={<span className="mut">{pairs.length || "—"} pools</span>} />
        <Stat k="Holders" v={holders.data?.holders != null ? holders.data.holders.toLocaleString() : "…"} d={<span className="mut">wallets with balance &gt; 0</span>} />
        <Stat k="Volume 24h" v={usd(vol("h24"))} />
        <Stat k="Volume 6h" v={usd(vol("h6"))} />
        <Stat k="Volume 1h" v={usd(vol("h1"))} />
        <Stat k="Txns 24h" v={num(tx("h24").b + tx("h24").s)} d={<span className="mut">{num(tx("h24").b)} buys · {num(tx("h24").s)} sells</span>} />
      </div>

      <div className="sec card">
        <h2>Buys vs sells <span className="tag">all pools · refreshes every 30s</span></h2>
        {["m5", "h1", "h6", "h24"].map(k => { const t = tx(k); const tot = t.b + t.s || 1; return (
          <div className="bs" key={k}><span className="mut">{k}</span><div className="bar"><i style={{ width: (t.b / tot) * 100 + "%" }} /></div><span className="r" style={{ textAlign: "right" }}><span className="up">{t.b}</span> / <span className="dn">{t.s}</span></span></div>
        ); })}
      </div>

      <PriceChart />

      <div className="two sec">
        <div className="card">
          <h2>Top 20 holders <span className="tag">% of supply</span></h2>
          {holders.data?.top?.length ? (
            <table><thead><tr><th>#</th><th>Wallet</th><th className="r">QEPE</th><th className="r">%</th></tr></thead><tbody>
              {holders.data.top.map((h: any) => (
                <tr key={h.owner}><td className="mut">{h.rank}</td>
                  <td><a className="mono" href={"https://solscan.io/account/" + h.owner} target="_blank" rel="noreferrer">{short(h.owner)}</a>{h.label ? <> <span className="pill">{h.label}</span></> : null}</td>
                  <td className="r">{num(h.amount)}</td><td className="r">{h.pct.toFixed(2)}%</td></tr>
              ))}
            </tbody></table>
          ) : <div className="skel">{holders.data?.error ? "Holder scan unavailable right now (public RPC busy). Retrying…" : "Scanning the chain…"}</div>}
          {holders.data?.top?.length ? <div className="small" style={{ marginTop: 8 }}>Top 20 hold {holders.data.top.reduce((s: number, h: any) => s + h.pct, 0).toFixed(1)}% · excluding pools {holders.data.top.filter((h: any) => !h.label).reduce((s: number, h: any) => s + h.pct, 0).toFixed(1)}%</div> : null}
        </div>
        <div className="card">
          <h2>Whale moves <span className="tag">≥ $1k or ≥ 0.25% supply · main pool</span></h2>
          <div className="feed">
            {whales.data?.moves?.length ? whales.data.moves.map((m: any) => (
              <div className={"mv " + m.kind} key={m.tx}>
                <div><b className={m.kind}>{m.kind === "buy" ? "🟢 Whale buy" : "🔴 Whale sell"}</b> <span>{usd(m.usd, 2)}</span><div className="small">{num(m.tokens)} QEPE · {m.pct.toFixed(2)}% of supply</div></div>
                <div style={{ textAlign: "right" }}><div className="small">{ago(m.ts)}</div><a href={"https://solscan.io/tx/" + m.tx} target="_blank" rel="noreferrer" className="small">Solscan ↗</a></div>
              </div>
            )) : <div className="skel">{whales.data ? "No whale-sized trades in the latest 300 trades." : "Loading…"}</div>}
          </div>
        </div>
      </div>

      <HolderTrend history={holders.data?.history || []} />

      <div className="foot">
        Community-built, not financial advice. Not affiliated with the QEPE team unless they endorse it, or with any exchange. Data: DexScreener, GeckoTerminal, Solana RPC.<br />
        Always verify the contract: <span className="mono">{MINT}</span>
      </div>
    </div>
  );
}
function Stat({ k, v, d, glow }: { k: string; v: React.ReactNode; d?: React.ReactNode; glow?: boolean }) {
  return <div className={"card" + (glow ? " glow" : "")}><div className="k">{k}</div><div className="v">{v}</div>{d ? <div className="d">{d}</div> : null}</div>;
}
