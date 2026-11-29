import { duoPartners } from "@/lib/duo/partners";
import { type TeammatesPayload } from "@/lib/validators/statistics";
import { percent, playerOf, type StatsGame } from "./window";

/** Duo partners over the whole window: the best three by win rate together and the two worst below the player's own. */
export function teammates(games: StatsGame[], puuid: string): TeammatesPayload {
	const mine = games.filter((g) => playerOf(g, puuid));
	const winRate = percent(mine.filter((g) => playerOf(g, puuid)!.win).length, mine.length);
	const partners = duoPartners(mine, puuid, Number.POSITIVE_INFINITY);
	const best = [...partners].sort((a, b) => b.winRate - a.winRate || b.games - a.games).slice(0, 3);
	const tough = partners
		.filter((p) => p.winRate < winRate && !best.includes(p))
		.sort((a, b) => a.winRate - b.winRate || b.games - a.games)
		.slice(0, 2);
	return { winRate, best, tough };
}
