import type { Metadata } from "next";
import PlayClient from "@/components/game/PlayClient";
import { MIN_HOLD } from "@/lib/auth";
export const metadata: Metadata = {
  title: "Quantum Hop · QEPE holders game",
  description: "Hop the chart, dodge red candles and sell walls, ride green candles. A holder-only game for Quantum Pepe (QEPE).",
  openGraph: { title: "Quantum Hop 🐸⚡", description: "A holder-only lane-hopping game for Quantum Pepe (QEPE).", images: [{ url: "/og.jpg", width: 1500, height: 500 }] },
  twitter: { card: "summary_large_image", title: "Quantum Hop 🐸⚡", description: "A holder-only lane-hopping game for Quantum Pepe (QEPE).", images: ["/og.jpg"] },
};
export const dynamic = "force-dynamic";
export default function Page() { return <PlayClient min={MIN_HOLD} />; }
