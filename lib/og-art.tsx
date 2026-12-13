import { readFile } from "node:fs/promises";
import path from "node:path";
// Shared art for OG / share images. Press Start 2P is bundled (SIL OFL 1.1, see assets/fonts/OFL.txt).
export async function dataUri(rel: string, mime: string) {
  const buf = await readFile(path.join(process.cwd(), rel));
  return "data:" + mime + ";base64," + buf.toString("base64");
}
export async function pixelFont() {
  return readFile(path.join(process.cwd(), "assets/fonts/PressStart2P-Regular.ttf"));
}
export async function ogAssets() {
  const [banner, frog, token] = await Promise.all([dataUri("public/og.jpg", "image/jpeg"), dataUri("public/frog-sprite.png", "image/png"), dataUri("public/token.webp", "image/webp")]);
  return { banner, frog, token };
}
export const PX = "PressStart2P";
export const ogOptions = async () => ({ width: 1200, height: 630, fonts: [{ name: PX, data: await pixelFont(), weight: 400 as const, style: "normal" as const }] });

export function BannerBg({ src, dim = 0.35 }: { src: string; dim?: number }) {
  return (
    <>
      <img src={src} width={1200} height={400} style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 400 }} />
      <img src={src} width={1200} height={400} style={{ position: "absolute", left: 0, top: 230, width: 1200, height: 400 }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 630, display: "flex", background: `linear-gradient(180deg, rgba(7,6,13,${dim}) 0%, rgba(7,6,13,${dim + 0.25}) 45%, rgba(7,6,13,0.97) 78%)` }} />
    </>
  );
}

/** Front-view pixel handheld drawn with divs (original design, matches the /play console). */
export function MiniConsole({ x, y, w, frog }: { x: number; y: number; w: number; frog: string }) {
  const h = Math.round(w * 1.22);
  const u = w / 100;
  const lane = (t: number, c: string) => <div style={{ position: "absolute", left: 0, top: t, width: "100%", height: u * 11, background: c, display: "flex" }} />;
  const blk = (l: number, t: number, c: string, ww = 18) => <div style={{ position: "absolute", left: l * u, top: t * u, width: ww * u, height: u * 6.5, background: c, display: "flex" }} />;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, display: "flex", background: "linear-gradient(180deg,#7a4bdc 0%,#5b34b4 8%,#3a1f7a 75%,#241250 100%)", border: `${Math.max(4, u * 1.6)}px solid #1b0d3d`, borderRadius: u * 6, boxShadow: "0 0 50px rgba(124,58,237,.75)", fontFamily: PX }}>
      <div style={{ position: "absolute", left: u * 6, top: u * 3.2, display: "flex", alignItems: "center" }}>
        <div style={{ width: u * 3, height: u * 3, borderRadius: 99, background: "#39ff88", display: "flex", marginRight: u * 2 }} />
        <div style={{ fontSize: u * 3.6, color: "#fff", display: "flex" }}>QUANTUM HOP</div>
      </div>
      <div style={{ position: "absolute", left: u * 6, top: u * 9, width: u * 88, height: u * 66, background: "#14131c", borderRadius: u * 2, border: `${u}px solid #05040a`, display: "flex" }} />
      <div style={{ position: "absolute", left: u * 10, top: u * 13, width: u * 80, height: u * 58, background: "#0f2a14", border: `${u * 0.8}px solid #05040a`, display: "flex", overflow: "hidden" }}>
        {lane(0, "#14101f")}{lane(u * 11, "#2a0811")}{lane(u * 22, "#1a0b33")}{lane(u * 44, "#14101f")}
        {blk(6, 2, "#ff3d64")}{blk(50, 2, "#ff3d64")}
        {blk(14, 13, "#39ff88", 20)}{blk(55, 13, "#39ff88", 20)}
        <div style={{ position: "absolute", left: 0, top: u * 24, width: "100%", display: "flex", justifyContent: "center", fontSize: u * 3, color: "#e9e6ff" }}>QUANTUM PORTAL</div>
        {blk(30, 46, "#ff3d64")}
        <img src={frog} width={u * 16} height={u * 16} style={{ position: "absolute", left: u * 33, top: u * 36, width: u * 16, height: u * 16 }} />
      </div>
      <div style={{ position: "absolute", left: u * 7, top: u * 78, display: "flex", fontSize: u * 4.4, fontStyle: "italic", color: "#e9dcff" }}>QEPE COLOR</div>
      <div style={{ position: "absolute", left: u * 14, top: u * 88, width: u * 9, height: u * 27, background: "#2b2a36", display: "flex", borderRadius: u }} />
      <div style={{ position: "absolute", left: u * 5, top: u * 97, width: u * 27, height: u * 9, background: "#2b2a36", display: "flex", borderRadius: u }} />
      <div style={{ position: "absolute", left: u * 76, top: u * 88, width: u * 14, height: u * 14, borderRadius: 999, background: "#1fd16a", border: `${u * 0.8}px solid #0f8a4a`, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: u * 4.5 }}>A</div>
      <div style={{ position: "absolute", left: u * 59, top: u * 96, width: u * 14, height: u * 14, borderRadius: 999, background: "#9b4dff", border: `${u * 0.8}px solid #5b21b6`, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: u * 4.5 }}>B</div>
    </div>
  );
}
