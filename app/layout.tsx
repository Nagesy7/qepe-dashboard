import "./globals.css";
import type { Metadata, Viewport } from "next";
export const metadata: Metadata = {
  title: "QEPE Community Dashboard · Quantum Pepe",
  description: "Live price, volume, holders and whale moves for Quantum Pepe (QEPE) on Solana. Community-built. Only official CA: A5uL…5AaL.",
  openGraph: { title: "QEPE Community Dashboard", description: "Live stats, floor, holders and whale moves for Quantum Pepe (QEPE).", images: ["https://cdn.dexscreener.com/cms/images/NEl9QcSUvVcnQIFF?width=1500&height=500&quality=95&format=auto"] },
  twitter: { card: "summary_large_image", title: "QEPE Community Dashboard", description: "Live stats, floor, holders and whale moves for Quantum Pepe (QEPE).", images: ["https://cdn.dexscreener.com/cms/images/NEl9QcSUvVcnQIFF?width=1500&height=500&quality=95&format=auto"] },
  icons: { icon: "https://cdn.dexscreener.com/cms/images/o2ZGefUM7q8caKOB?width=128&height=128&quality=95&format=auto" },
};
export const viewport: Viewport = { themeColor: "#07060d", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
