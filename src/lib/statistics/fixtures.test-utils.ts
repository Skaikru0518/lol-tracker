import { type PerformanceScore } from "@/lib/performance/score";
import { type CategoryId, type MetricId } from "@/lib/performance/weights";
import { type StatsGame, type StatsParticipant } from "./window";

export const ME = "me";

export function participant(puuid: string, overrides: Partial<StatsParticipant> = {}): StatsParticipant {
	return {
		puuid,
		teamId: 100,
		win: true,
		teamPosition: "BOTTOM",
		championName: "Jinx",
		kills: 5,
		deaths: 2,
		assists: 5,
		riotIdGameName: puuid,
		riotIdTagline: "EUW",
		profileIcon: 1,
		...overrides,
	};
}

/** A game with me plus optional teammates and enemies; `me` overrides my participant. */
export function game(
	matchId: string,
	{
		win = true,
		me = {},
		mates = [],
		minutes = 28,
		created = 0,
		teams,
	}: { win?: boolean; me?: Partial<StatsParticipant>; mates?: string[]; minutes?: number; created?: number; teams?: StatsGame["teams"] } = {},
): StatsGame {
	const teamId = me.teamId ?? 100;
	return {
		matchId,
		queueId: 420,
		gameCreation: created,
		gameDuration: minutes * 60,
		participants: [participant(ME, { win, ...me, teamId }), ...mates.map((m) => participant(m, { win, teamId, teamPosition: "MIDDLE" }))],
		teams: teams ?? [
			{ teamId: 100, firstBlood: false, firstDragon: false, firstTower: false },
			{ teamId: 200, firstBlood: false, firstDragon: false, firstTower: false },
		],
	};
}

/** `count` games, newest first (created descending). */
export function games(count: number, make: (i: number) => Parameters<typeof game>[1] = () => ({})): StatsGame[] {
	return Array.from({ length: count }, (_, i) => game(`m${i}`, { created: (count - i) * 1000, ...make(i) }));
}

export function score(categories: Partial<Record<CategoryId, { score: number; metrics?: { id: MetricId; value: number; percentile: number }[] }>>, total = 65): PerformanceScore {
	return {
		role: "BOTTOM",
		score: total,
		grade: "B",
		baselineGames: 100,
		categories: Object.entries(categories).map(([id, c]) => ({ id: id as CategoryId, score: c!.score, grade: "B", metrics: c!.metrics ?? [] })),
		opponent: null,
	};
}
