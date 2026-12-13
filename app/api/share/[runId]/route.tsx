import { ImageResponse } from "next/og";
import { getRun } from "@/lib/game-store";
import { BADGES } from "@/lib/badges";
import { ogAssets, ogOptions, BannerBg, MiniConsole, dataUri, PX } from "@/lib/og-art";
export const runtime = "nodejs";
const URL_TXT = "qepe-dashboard.vercel.app/play";
export async function GET(_req: Request, { params }: { params: Promise<{ runId: string }> }) {
  const { runId } = await params;
  const r = await getRun(runId);
  const score = r?.score ?? 0;
  const w = r ? r.wallet.slice(0, 4) + "..." + r.wallet.slice(-4) : "";
  const ids = (r?.newBadges || []).filter(id => BADGES.some(b => b.id === id)).slice(0, 3);
  const badges = await Promise.all(ids.map(async id => ({ id, name: BADGES.find(b => b.id === id)!.name, img: await dataUri("public/badges/" + id + ".png", "image/png") })));
  const a = await ogAssets();
  const scoreSize = String(score).length > 3 ? 120 : 160;
  return new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, display: "flex", position: "relative", background: "#07060d", color: "#fff", fontFamily: PX }}>
        <BannerBg src={a.banner} dim={0.3} />
        <MiniConsole x={44} y={64} w={400} frog={a.frog} />
        <div style={{ position: "absolute", left: 500, top: 52, display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 44, color: "#39ff88", textShadow: "4px 4px 0 #1b0d3d" }}>QUANTUM HOP</div>
          <div style={{ display: "flex", fontSize: 18, color: "#d9a6ff", marginTop: 14 }}>$QEPE HOLDERS GAME</div>
          <div style={{ display: "flex", alignItems: "flex-end", marginTop: 36 }}>
            <div style={{ display: "flex", fontSize: scoreSize, color: "#ffffff", textShadow: "8px 8px 0 #3a1f7a", lineHeight: 1 }}>{String(score)}</div>
            <div style={{ display: "flex", fontSize: 40, color: "#ffd84d", marginLeft: 22, marginBottom: 10 }}>LANES</div>
          </div>
          <div style={{ display: "flex", fontSize: 22, color: "#e9e6ff", marginTop: 26 }}>{w ? "PLAYER " + w : "CAN YOU BEAT IT?"}</div>
          {badges.length ? (
            <div style={{ display: "flex", alignItems: "center", marginTop: 22 }}>
              {badges.map(b => <img key={b.id} src={b.img} width={84} height={84} style={{ marginRight: 12, borderRadius: 10, border: "3px solid #b366ff" }} />)}
              <div style={{ display: "flex", flexDirection: "column", marginLeft: 8 }}>
                <div style={{ display: "flex", fontSize: 14, color: "#ffd84d" }}>BADGE UNLOCKED</div>
                <div style={{ display: "flex", fontSize: 16, color: "#fff", marginTop: 8 }}>{badges[0].name.toUpperCase()}</div>
              </div>
            </div>
          ) : null}
        </div>
        <div style={{ position: "absolute", left: 0, bottom: 0, width: 1200, height: 64, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 44px", background: "#1b0d3d", borderTop: "4px solid #7a4bdc" }}>
          <div style={{ display: "flex", fontSize: 20, color: "#c9b7ff" }}>{URL_TXT}</div>
          <div style={{ display: "flex", fontSize: 22, color: "#07060d", background: "#39ff88", padding: "10px 18px", borderRadius: 8 }}>PLAY QUANTUM HOP &gt;</div>
        </div>
      </div>
    ),
    { ...(await ogOptions()), headers: { "Cache-Control": "public, max-age=300, s-maxage=86400" } }
  );
}
