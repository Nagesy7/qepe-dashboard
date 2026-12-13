"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Game, makeSound, type Stats } from "./engine";
import Gate from "./Gate";
import { me, logout } from "./wallet";
import { short } from "../fmt";

type Board = { ok: boolean; day?: string; daily: any[]; allTime: any[] };
type Result = { score: number; reason: string; runId?: string; newBadges?: any[]; error?: string; stats: Stats };
async function downloadCard(runId: string) {
  try {
    const blob = await fetch("/api/share/" + runId).then(r => r.blob());
    const url = URL.createObjectURL(blob); const a = document.createElement("a");
    a.href = url; a.download = "quantum-hop-" + runId + ".png"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  } catch { window.open("/api/share/" + runId, "_blank"); }
}
const SITE = "https://qepe-dashboard.vercel.app";

export default function PlayClient({ min }: { min: number }) {
  const cvRef = useRef<HTMLCanvasElement>(null); const game = useRef<Game | null>(null);
  const [wallet, setWallet] = useState<string | null>(null); const [checked, setChecked] = useState(false);
  const [phase, setPhase] = useState<"demo" | "ready" | "playing" | "dead">("demo");
  const [score, setScore] = useState(0); const [best, setBest] = useState(0);
  const [muted, setMuted] = useState(true); const mutedRef = useRef(true); const sfx = useRef<(k: string) => void>(() => {});
  const run = useRef<{ runId: string; runToken: string } | null>(null);
  const [result, setResult] = useState<Result | null>(null); const [board, setBoard] = useState<Board | null>(null); const [tab, setTab] = useState<"daily" | "allTime">("daily");
  const [err, setErr] = useState<string | null>(null);

  const loadBoard = useCallback(() => fetch("/api/leaderboard", { cache: "no-store" }).then(r => r.json()).then(setBoard).catch(() => {}), []);
  useEffect(() => { me().then(m => { if (m.ok) { setWallet(m.wallet); setPhase("ready"); } setChecked(true); }); loadBoard(); try { setBest(Number(localStorage.getItem("qh_best") || 0)); } catch {} }, [loadBoard]);

  const mount = useCallback((demo: boolean) => {
    game.current?.stop(); const cv = cvRef.current; if (!cv) return;
    sfx.current = makeSound();
    const g = new Game(cv, {
      onScore: s => setScore(s.score),
      sound: k => { if (!mutedRef.current && !g.demo) sfx.current(k); },
      onDeath: (s, reason) => { if (!g.demo) finish(s, reason); },
    }, demo);
    game.current = g; g.start();
  }, []);
  useEffect(() => { mount(phase === "demo"); return () => game.current?.stop(); // eslint-disable-next-line
  }, [checked]);
  useEffect(() => { const onR = () => game.current?.resize(); window.addEventListener("resize", onR); return () => window.removeEventListener("resize", onR); }, []);

  const startRun = async () => {
    setErr(null); setResult(null);
    const r = await fetch("/api/run/start", { method: "POST" }).then(r => r.json()).catch(() => ({ ok: false, error: "network error" }));
    if (!r.ok) { setErr(r.error); if (/sign in/i.test(r.error || "")) { setWallet(null); setPhase("demo"); } return; }
    run.current = { runId: r.runId, runToken: r.runToken };
    setScore(0); setPhase("playing"); mount(false);
    cvRef.current?.focus();
  };
  const finish = async (s: Stats, reason: string) => {
    setPhase("dead"); setBest(b => { const nb = Math.max(b, s.score); try { localStorage.setItem("qh_best", String(nb)); } catch {} return nb; });
    const cur = run.current; run.current = null;
    setResult({ score: s.score, reason, stats: s });
    if (!cur) return;
    const r = await fetch("/api/run/submit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ runToken: cur.runToken, ...s }) }).then(r => r.json()).catch(() => ({ ok: false, error: "network error" }));
    setResult({ score: s.score, reason, stats: s, runId: r.ok ? r.runId : undefined, newBadges: r.newBadges || [], error: r.ok ? undefined : r.error });
    loadBoard();
  };

  // controls
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const m: Record<string, [number, number]> = { ArrowUp: [0, 1], w: [0, 1], W: [0, 1], ArrowDown: [0, -1], s: [0, -1], S: [0, -1], ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowRight: [1, 0], d: [1, 0], D: [1, 0], " ": [0, 1] };
      const v = m[e.key]; if (!v) return;
      if (phase === "playing" && game.current && !game.current.demo) { e.preventDefault(); game.current.input(v[0], v[1]); }
      else if ((phase === "ready" || phase === "dead") && (e.key === " " || e.key === "Enter")) { e.preventDefault(); startRun(); }
    };
    window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key);
  });
  const touch = useRef<{ x: number; y: number; t: number } | null>(null);
  const onTS = (e: React.TouchEvent) => { const t = e.touches[0]; touch.current = { x: t.clientX, y: t.clientY, t: Date.now() }; };
  const onTE = (e: React.TouchEvent) => {
    const s = touch.current; touch.current = null; if (!s || phase !== "playing" || !game.current || game.current.demo) return;
    const t = e.changedTouches[0]; const dx = t.clientX - s.x, dy = t.clientY - s.y;
    if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return game.current.input(0, 1);
    if (Math.abs(dx) > Math.abs(dy)) game.current.input(dx > 0 ? 1 : -1, 0); else game.current.input(0, dy < 0 ? 1 : -1);
  };

  const tweet = result?.runId ? "https://x.com/intent/tweet?text=" + encodeURIComponent(`I hopped ${result.score} lanes in Quantum Hop 🐸⚡ Can you beat me? $QEPE`) + "&url=" + encodeURIComponent(`${SITE}/play/s/${result.runId}`) : null;
  const rows = (board?.[tab] || []) as any[];

  const pressDir = (dx: number, dy: number) => (e: React.PointerEvent) => { e.preventDefault(); if (phase === "playing" && game.current && !game.current.demo) game.current.input(dx, dy); else if (dx === 0 && dy === 1 && (phase === "ready" || phase === "dead")) startRun(); };
  const pressStart = (e: React.PointerEvent) => { e.preventDefault(); if (phase === "ready" || phase === "dead") startRun(); };
  const pressSelect = (e: React.PointerEvent) => { e.preventDefault(); mutedRef.current = !muted; setMuted(!muted); };
  const nob = { onContextMenu: (e: React.SyntheticEvent) => e.preventDefault() };
  return (
    <div className="wrap play">
      <div className="topbar">
        <Link href="/" className="small">← Dashboard</Link>
        <span className="small">{wallet ? <>🟢 {short(wallet)} · <Link href="/play/badges">My badges</Link> · <a href="#" onClick={async e => { e.preventDefault(); await logout(); setWallet(null); setPhase("demo"); mount(true); }}>Sign out</a></> : null}</span>
      </div>
      <div className="playgrid">
      <div className="console-wrap">
      <div className="console" {...nob}>
        <div className="c-top"><span className="led" title="power" /><span className="c-brand"><img src="/token.webp" width={22} height={22} alt="" />QUANTUM HOP</span><span className="c-sub">{muted ? "SND OFF" : "SND ON"}</span></div>
        <div className="bezel">
          <div className="bz-label"><i />PIXEL DISPLAY · HOLDERS ONLY<i /></div>
          <div className="stage">
            <div className="hud"><span>SCORE <b>{phase === "demo" ? "DEMO" : score}</b></span><span>BEST <b>{best}</b></span></div>
            <canvas ref={cvRef} className="gamecv" tabIndex={0} onTouchStart={onTS} onTouchEnd={onTE} onClick={() => { if (phase === "playing") game.current?.input(0, 1); }} />
            {checked && !wallet ? <Gate min={min} onIn={w => { setWallet(w); setPhase("ready"); game.current?.stop(); mount(false); }} /> : null}
            {wallet && phase === "ready" ? <div className="overlay"><div className="ov-in"><h2>Ready, frog?</h2><p className="small">D-pad, swipe, or arrows / WASD to hop. A = forward.<br />Red candles and sell walls liquidate you. Ride green candles across the red chart. Rugs yank you sideways. Don't let the bear catch you.</p><button className="btn big" onClick={startRun}>▶ Play</button>{err ? <p className="dn">{err}</p> : null}</div></div> : null}
            {wallet && phase === "dead" && result ? <div className="overlay"><div className="ov-in">
              <h2>{result.reason}</h2>
              <div className="bigscore">{result.score}<span> lanes</span></div>
              <div className="small">🟥 rugs survived {result.stats.rugs} · 🟩 green rides {result.stats.rides} · 🟪 portals {result.stats.portals}</div>
              {result.newBadges?.length ? <div className="newb"><div className="k" style={{ color: "#ffd84d" }}>✨ Hidden badge unlocked!</div>{result.newBadges.map((b: any) => <div key={b.id} className="nb"><img src={b.image} alt="" width={84} height={84} /><div><b>{b.name}</b><div className="small">{b.blurb}</div></div></div>)}</div> : null}
              {result.error ? <p className="dn small">Score not saved: {result.error}</p> : !result.runId ? <p className="small">Saving score…</p> : null}
              <div className="links" style={{ justifyContent: "center" }}>
                <button className="btn big" onClick={startRun}>↻ Play again</button>
                {tweet ? <a className="btn p big" href={tweet} target="_blank" rel="noreferrer">Share on X</a> : null}
                {result.runId ? <button className="btn big" onClick={() => downloadCard(result.runId!)}>⬇ Download card</button> : null}
              </div>
            </div></div> : null}
          </div>
        </div>
        <div className="c-name"><b>QEPE</b><i>COLOR</i></div>
        <div className="c-controls">
          <div className="dpad2" role="group" aria-label="D-pad">
            <button className="dp up" aria-label="Hop forward" onPointerDown={pressDir(0, 1)}><span /></button>
            <button className="dp left" aria-label="Hop left" onPointerDown={pressDir(-1, 0)}><span /></button>
            <div className="dp mid" />
            <button className="dp right" aria-label="Hop right" onPointerDown={pressDir(1, 0)}><span /></button>
            <button className="dp down" aria-label="Hop back" onPointerDown={pressDir(0, -1)}><span /></button>
          </div>
          <div className="ab">
            <button className="rb b" aria-label="B: hop back" onPointerDown={pressDir(0, -1)}>B</button>
            <button className="rb a" aria-label="A: hop forward" onPointerDown={pressDir(0, 1)}>A</button>
          </div>
        </div>
        <div className="pills">
          <button className="pill2" onPointerDown={pressSelect} aria-label="Sound on/off"><i />SELECT</button>
          <button className="pill2" onPointerDown={pressStart} aria-label="Start"><i />START</button>
        </div>
        <div className="grille"><i /><i /><i /><i /><i /><i /></div>
      </div>
      </div>
      <div className="side">
      <div className="card sec">
        <h2>Leaderboard <span className="tf" style={{ marginLeft: "auto" }}><button className={"btn" + (tab === "daily" ? " on" : "")} onClick={() => setTab("daily")}>Today (UTC)</button><button className={"btn" + (tab === "allTime" ? " on" : "")} onClick={() => setTab("allTime")}>All-time</button></span></h2>
        {rows.length ? <table><thead><tr><th>#</th><th>Wallet</th><th className="r">Lanes</th></tr></thead><tbody>
          {rows.map(r => <tr key={r.runId} className={r.wallet === wallet ? "me" : ""}><td className="mut">{r.rank}</td><td className="mono">{short(r.wallet)}{r.wallet === wallet ? " (you)" : ""}</td><td className="r">{r.score}</td></tr>)}
        </tbody></table> : <div className="skel">{board ? "No scores yet. Be the first frog on the board." : "Loading…"}</div>}
        <div className="small" style={{ marginTop: 8 }}>Best run per wallet. Hidden Bullish Badges unlock at secret milestones 👀</div>
      </div>
      </div>
      </div>
      <div className="foot">Community-built fan game. Not affiliated with the QEPE team unless they endorse it. Not financial advice.<br />Quantum Hop never asks for transactions, seed phrases or private keys.</div>
    </div>
  );
}
