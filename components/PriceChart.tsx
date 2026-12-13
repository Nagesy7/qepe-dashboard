"use client";
import { useEffect, useRef, useState } from "react";
import { usd } from "./fmt";
import { SUPPLY } from "@/lib/config";
type C = { time: number; open: number; high: number; low: number; close: number; volume: number };
export default function PriceChart() {
  const el = useRef<HTMLDivElement>(null);
  const [tf, setTf] = useState<"1h" | "15m">("1h");
  const [candles, setCandles] = useState<C[]>([]);
  const [mode, setMode] = useState<"mc" | "price">("mc");
  useEffect(() => { let on = true; const load = () => fetch("/api/chart?tf=" + tf).then(r => r.json()).then(j => { if (on && j.candles?.length) setCandles(j.candles); }).catch(() => {}); load(); const id = setInterval(load, 120000); return () => { on = false; clearInterval(id); }; }, [tf]);
  const k = mode === "mc" ? SUPPLY : 1;
  // Floor zone: last 36h of candles. Bottom = lowest low, top = 25th percentile of closes.
  const recent = candles.filter(c => c.time >= (candles.at(-1)?.time || 0) - 36 * 3600);
  const lows = recent.map(c => c.low).sort((a, b) => a - b);
  const closes = recent.map(c => c.close).sort((a, b) => a - b);
  const floorLo = lows[0], floorHi = closes[Math.floor(closes.length * 0.25)];
  useEffect(() => {
    if (!el.current || !candles.length) return;
    let chart: any;
    import("lightweight-charts").then(({ createChart, ColorType, LineStyle }) => {
      if (!el.current) return;
      chart = createChart(el.current, { autoSize: true, layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: "#9a93c4" }, grid: { vertLines: { color: "rgba(42,35,80,.5)" }, horzLines: { color: "rgba(42,35,80,.5)" } }, rightPriceScale: { borderColor: "#2a2350" }, timeScale: { borderColor: "#2a2350", timeVisible: true }, crosshair: { mode: 0 } });
      const fmt = (p: number) => mode === "mc" ? usd(p) : p.toPrecision(3);
      const s = chart.addCandlestickSeries({ upColor: "#39ff88", downColor: "#ff4d7a", borderVisible: false, wickUpColor: "#39ff88", wickDownColor: "#ff4d7a", priceFormat: { type: "custom", formatter: fmt, minMove: 1e-12 } });
      s.setData(candles.map(c => ({ time: c.time, open: c.open * k, high: c.high * k, low: c.low * k, close: c.close * k })));
      const v = chart.addHistogramSeries({ priceScaleId: "vol", priceFormat: { type: "volume" }, color: "rgba(179,102,255,.35)" });
      chart.priceScale("vol").applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
      v.setData(candles.map(c => ({ time: c.time, value: c.volume, color: c.close >= c.open ? "rgba(57,255,136,.28)" : "rgba(255,77,122,.28)" })));
      if (floorLo && floorHi) {
        s.createPriceLine({ price: floorHi * k, color: "#b366ff", lineWidth: 2, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: "Floor top" });
        s.createPriceLine({ price: floorLo * k, color: "#b366ff", lineWidth: 2, lineStyle: LineStyle.Solid, axisLabelVisible: true, title: "Floor low" });
      }
      chart.timeScale().fitContent();
    });
    return () => { chart?.remove(); };
  }, [candles, mode]);
  return (
    <div className="sec card">
      <h2>Chart since launch <span className="tag">{tf} candles · GeckoTerminal</span>
        <span style={{ marginLeft: "auto" }} className="tf">
          <button className={"btn" + (mode === "mc" ? " on" : "")} onClick={() => setMode("mc")}>MC</button>
          <button className={"btn" + (mode === "price" ? " on" : "")} onClick={() => setMode("price")}>Price</button>
          <button className={"btn" + (tf === "1h" ? " on" : "")} onClick={() => setTf("1h")}>1h</button>
          <button className={"btn" + (tf === "15m" ? " on" : "")} onClick={() => setTf("15m")}>15m</button>
        </span>
      </h2>
      <div ref={el} className="chart">{!candles.length && <div className="skel">Loading chart…</div>}</div>
      {floorLo && floorHi ? <div className="small" style={{ marginTop: 8 }}>🟣 <b>Floor zone (last 36h):</b> {usd(floorLo * SUPPLY)} – {usd(floorHi * SUPPLY)} MC. Bottom line is the lowest low, top line is where the lowest quarter of closes sit.</div> : null}
    </div>
  );
}
