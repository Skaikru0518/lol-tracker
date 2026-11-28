import { redirect } from "next/navigation";
import { DEFAULT_PLATFORM } from "@/lib/game/platforms";

export default function LeaderboardIndex() {
	redirect(`/leaderboard/${DEFAULT_PLATFORM}`);
}
