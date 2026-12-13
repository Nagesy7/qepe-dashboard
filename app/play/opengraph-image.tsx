import { ImageResponse } from "next/og";
import { ogAssets, ogOptions, BannerBg, MiniConsole, PX } from "@/lib/og-art";
export const runtime = "nodejs";
export const alt = "Quantum Hop: a holders-only game for Quantum Pepe (QEPE)";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default async function Image() {
  const a = await ogAssets();
  return new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, display: "flex", position: "relative", background: "#07060d", color: "#fff", fontFamily: PX }}>
        <BannerBg src={a.banner} dim={0.3} />
        <MiniConsole x={56} y={58} w={410} frog={a.frog} />
        <div style={{ position: "absolute", left: 540, top: 96, display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 66, color: "#39ff88", textShadow: "6px 6px 0 #1b0d3d" }}>QUANTUM</div>
          <div style={{ display: "flex", fontSize: 66, color: "#39ff88", textShadow: "6px 6px 0 #1b0d3d", marginTop: 14 }}>HOP</div>
          <div style={{ display: "flex", alignItems: "center", marginTop: 34 }}>
            <div style={{ display: "flex", fontSize: 26, color: "#07060d", background: "#ffd84d", padding: "12px 18px", borderRadius: 8 }}>HOLDERS ONLY</div>
            <img src={a.token} width={58} height={58} style={{ marginLeft: 16, borderRadius: 10, border: "3px solid #39ff88" }} />
          </div>
          <div style={{ display: "flex", fontSize: 18, color: "#e9e6ff", marginTop: 34, lineHeight: 1.6 }}>DODGE RED CANDLES.</div>
          <div style={{ display: "flex", fontSize: 18, color: "#e9e6ff", marginTop: 8 }}>RIDE GREEN ONES.</div>
        </div>
        <div style={{ position: "absolute", left: 0, bottom: 0, width: 1200, height: 64, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 44px", background: "#1b0d3d", borderTop: "4px solid #7a4bdc" }}>
          <div style={{ display: "flex", fontSize: 20, color: "#c9b7ff" }}>qepe-dashboard.vercel.app/play</div>
          <div style={{ display: "flex", fontSize: 22, color: "#07060d", background: "#39ff88", padding: "10px 18px", borderRadius: 8 }}>PLAY QUANTUM HOP &gt;</div>
        </div>
      </div>
    ),
    await ogOptions()
  );
}
