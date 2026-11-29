import { type RankCheckPayload } from "@/lib/validators/statistics";
import { LandingChart } from "./landing-chart";
import { WinsLossesChart } from "./wins-losses-chart";

export function RankCheckSection({ rank, puuid }: { rank: RankCheckPayload; puuid: string }) {
	if (rank.games.length === 0) return null;
	return (
		<section className="space-y-3">
			<h2 className="text-base font-semibold">Rank check</h2>
			<div className="grid gap-4 lg:grid-cols-2">
				<LandingChart rank={rank} puuid={puuid} />
				<WinsLossesChart rank={rank} />
			</div>
		</section>
	);
}
