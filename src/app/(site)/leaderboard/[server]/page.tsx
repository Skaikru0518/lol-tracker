import { notFound } from "next/navigation";
import { LadderPage } from "@/components/ladder/ladder-page";
import { isPlatform, PLATFORMS } from "@/lib/game/platforms";

export async function generateMetadata({ params }: { params: Promise<{ server: string }> }) {
	const { server } = await params;
	return isPlatform(server) ? { title: `${PLATFORMS[server].label} SoloQ Leaderboard | Summon.gg` } : {};
}

export default async function LeaderboardPage({ params }: { params: Promise<{ server: string }> }) {
	const { server } = await params;
	if (!isPlatform(server)) notFound();
	return <LadderPage platform={server} />;
}
