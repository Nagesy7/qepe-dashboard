import type { Metadata } from "next";
import Link from "next/link";
import { getRun } from "@/lib/game-store";
import { short } from "@/components/fmt";
export const dynamic = "force-dynamic";
type P = { params: Promise<{ runId: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { runId } = await params; const r = await getRun(runId);
  const title = r ? `${r.score} lanes in Quantum Hop 🐸⚡` : "Quantum Hop 🐸⚡";
  const img = `/api/share/${runId}`;
  return { title, description: "Can you beat it? A holder-only game for Quantum Pepe (QEPE).", openGraph: { title, images: [{ url: img, width: 1200, height: 630 }] }, twitter: { card: "summary_large_image", title, images: [img] } };
}
export default async function Page({ params }: P) {
  const { runId } = await params; const r = await getRun(runId);
  return (
    <div className="wrap play" style={{ textAlign: "center" }}>
      <img src={`/api/share/${runId}`} alt="Quantum Hop score card" style={{ width: "100%", borderRadius: 16, border: "1px solid #2a2350", marginTop: 16 }} />
      <h1 style={{ marginTop: 16 }}>{r ? `${short(r.wallet)} hopped ${r.score} lanes` : "Quantum Hop"}</h1>
      <p className="sub">Think you can beat it? QEPE holders can play free.</p>
      <div className="links" style={{ justifyContent: "center" }}><Link className="btn big" href="/play">🐸 Play Quantum Hop</Link><Link className="btn p big" href="/">QEPE Dashboard</Link></div>
      <div className="foot">Community-built fan game. Not affiliated with the QEPE team unless they endorse it. Not financial advice.</div>
    </div>
  );
}
