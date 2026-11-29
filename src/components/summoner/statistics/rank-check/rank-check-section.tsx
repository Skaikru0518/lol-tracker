import { type RankCheckPayload } from "@/lib/validators/statistics";
import { LandingChart } from "./landing-chart";
import { ReadinessPanel } from "./readiness-panel";
import { WinsLossesChart } from "./wins-losses-chart";

export function RankCheckSection({ rank, puuid, version }: { rank: RankCheckPayload; puuid: string; version: string }) {
	if (rank.games.length === 0) return null;
	return (
		<section className="space-y-3">
			<h2 className="text-base font-semibold">Rank check</h2>
			<div className="grid gap-4 lg:grid-cols-2">
				<LandingChart rank={rank} puuid={puuid} />
				<WinsLossesChart rank={rank} />
				<ReadinessPanel rank={rank} version={version} />
			</div>
		</section>
	);
}
