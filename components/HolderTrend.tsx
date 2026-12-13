"use client";
type S = { t: number; holders: number };
export default function HolderTrend({ history }: { history: S[] }) {
  const pts = history.filter(p => p && p.holders);
  const W = 1000, H = 180, P = 28;
  let body: React.ReactNode = <div className="skel">Loading…</div>;
  if (pts.length >= 2) {
    const t0 = pts[0].t, t1 = pts[pts.length - 1].t || t0 + 1;
    const vs = pts.map(p => p.holders); const lo = Math.min(...vs), hi = Math.max(...vs); const pad = Math.max(5, (hi - lo) * 0.15);
    const x = (t: number) => P + ((t - t0) / (t1 - t0 || 1)) * (W - 2 * P);
    const y = (v: number) => H - P - ((v - (lo - pad)) / (hi - lo + 2 * pad)) * (H - 2 * P);
    const d = pts.map((p, i) => (i ? "L" : "M") + x(p.t).toFixed(1) + "," + y(p.holders).toFixed(1)).join(" ");
    const last = pts[pts.length - 1], first = pts[0];
    body = <>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto" }} preserveAspectRatio="none">
        <defs><linearGradient id="hg" x1="0" x2="1"><stop offset="0" stopColor="#b366ff" /><stop offset="1" stopColor="#39ff88" /></linearGradient></defs>
        <path d={d} fill="none" stroke="url(#hg)" strokeWidth="3" />
        {pts.map((p, i) => <circle key={i} cx={x(p.t)} cy={y(p.holders)} r="4" fill="#39ff88" />)}
        <text x={P} y={16} fill="#9a93c4" fontSize="14">{hi.toLocaleString()}</text>
        <text x={P} y={H - 6} fill="#9a93c4" fontSize="14">{lo.toLocaleString()}</text>
      </svg>
      <div className="small">{pts.length} snapshots · {first.holders.toLocaleString()} → {last.holders.toLocaleString()} ({last.holders - first.holders >= 0 ? "+" : ""}{last.holders - first.holders}) since {new Date(first.t).toLocaleString([], { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</div>
    </>;
  }
  return <div className="sec card"><h2>Holder trend <span className="tag">snapshot about every 30–60 min · history started 12 Dec</span></h2>{body}</div>;
}
