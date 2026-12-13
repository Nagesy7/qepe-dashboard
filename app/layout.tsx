import "./globals.css";
import type { Metadata, Viewport } from "next";
const SITE = "https://qepe-dashboard.vercel.app";
const DESC = "Live price, volume, holders and whale moves for Quantum Pepe (QEPE) on Solana. Community-built. Only official CA: A5uL…5AaL.";
const OG = { url: "/og.jpg", width: 1500, height: 500, alt: "Quantum Pepe (QEPE)" };
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "QEPE Community Dashboard · Quantum Pepe",
  description: DESC,
  openGraph: { type: "website", url: SITE, siteName: "QEPE Community Dashboard", title: "QEPE Community Dashboard", description: "Live stats, floor, holders and whale moves for Quantum Pepe (QEPE).", images: [OG] },
  twitter: { card: "summary_large_image", title: "QEPE Community Dashboard", description: "Live stats, floor, holders and whale moves for Quantum Pepe (QEPE).", images: [OG] },
};
export const viewport: Viewport = { themeColor: "#07060d", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
