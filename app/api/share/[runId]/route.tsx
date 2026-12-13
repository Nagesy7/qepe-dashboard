import { ImageResponse } from "next/og";
import { getRun } from "@/lib/game-store";
import { BADGES } from "@/lib/badges";
export const runtime = "nodejs";
const SITE = "https://qepe-dashboard.vercel.app";
export async function GET(_req: Request, { params }: { params: Promise<{ runId: string }> }) {
  const { runId } = await params;
  const r = await getRun(runId);
  const score = r?.score ?? 0;
  const w = r ? r.wallet.slice(0, 4) + "…" + r.wallet.slice(-4) : "";
  const badges = (r?.newBadges || []).map(id => BADGES.find(b => b.id === id)).filter(Boolean) as typeof BADGES;
  return new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, display: "flex", flexDirection: "column", background: "#07060d", color: "#e9e6ff", fontFamily: "monospace", position: "relative" }}>
        <img src={SITE + "/og.jpg"} width={1200} height={400} style={{ position: "absolute", top: 0, left: 0, width: 1200, height: 400, objectFit: "cover", opacity: 0.55 }} />
        <div style={{ position: "absolute", top: 0, left: 0, width: 1200, height: 630, display: "flex", background: "linear-gradient(180deg, rgba(7,6,13,0) 0%, rgba(7,6,13,0.6) 45%, #07060d 70%)" }} />
        <div style={{ display: "flex", alignItems: "center", padding: "36px 48px 0", gap: 20, position: "relative" }}>
          <img src={SITE + "/apple-icon.png"} width={96} height={96} style={{ borderRadius: 20, border: "4px solid #39ff88" }} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 54, fontWeight: 900, color: "#39ff88" }}>QUANTUM HOP</div>
            <div style={{ fontSize: 26, color: "#b366ff" }}>a $QEPE holders game</div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", padding: "0 48px 40px", position: "relative" }}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 18 }}>
            <div style={{ fontSize: 170, fontWeight: 900, lineHeight: 1, color: "#ffffff" }}>{String(score)}</div>
            <div style={{ fontSize: 44, color: "#39ff88", marginBottom: 22 }}>lanes</div>
            <div style={{ display: "flex", gap: 14, marginLeft: "auto", marginBottom: 10 }}>
              {badges.slice(0, 4).map(b => <img key={b.id} src={SITE + "/badges/" + b.id + ".png"} width={120} height={120} style={{ borderRadius: 14, border: "3px solid " + b.color }} />)}
            </div>
          </div>
          <div style={{ display: "flex", fontSize: 28, color: "#9a93c4", marginTop: 8 }}>{w ? w + " · " : ""}{badges.length ? "unlocked " + badges.map(b => b.name).join(", ") : "can you beat it?"}</div>
          <div style={{ display: "flex", fontSize: 24, color: "#6f68a0", marginTop: 10 }}>qepe-dashboard.vercel.app/play · community-built · NFA</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=300, s-maxage=86400" } }
  );
}
