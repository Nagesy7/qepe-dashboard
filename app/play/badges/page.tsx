import BadgesClient from "@/components/game/BadgesClient";
import { MIN_HOLD } from "@/lib/auth";
export const metadata = { title: "My Bullish Badges · Quantum Hop" };
export const dynamic = "force-dynamic";
export default function Page() { return <BadgesClient min={MIN_HOLD} />; }
