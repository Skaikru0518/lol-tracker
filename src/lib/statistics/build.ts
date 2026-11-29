import { prisma } from "@/lib/server/db";
import { currentSeason } from "@/lib/achievements/seasons";
import { type RankedQueueType } from "@/lib/game/ranked-queues";
import { type PerformanceScore } from "@/lib/performance/score";
import { SHOW_CLIMB_READINESS, SHOW_SKILL_ESTIMATES } from "@/lib/shared/features";
import { cachedApexCutoffs } from "@/lib/summoner/profile/apex-cutoffs-store";
import { mmrEstimates } from "@/lib/summoner/profile/mmr";
import { platformOf } from "@/lib/summoner/profile/platform";
import { type StatisticsPayload } from "@/lib/validators/statistics";
import { patterns } from "./patterns";
import { playstyle } from "./playstyle";
import { loadStatsGames } from "./query";
import { climbReadiness, rankCheck, type RankCheckInput } from "./rank-check";
import { playerScores } from "./scores";
import { teammates } from "./teammates";
import { createStatsCache } from "./cache";
import { applyRange, coverage, type StatsGame, type StatsQueue, type StatsRange } from "./window";

const RANKED_QUEUE: Record<Exclude<StatsQueue, "all">, RankedQueueType> = { solo: "RANKED_SOLO_5x5", flex: "RANKED_FLEX_SR", premade: "RANKED_PREMADE_5x5" };
const CACHE_MS = 5 * 60 * 1000;
const CACHE_KEYS = 500;

interface AssembleInput {
	games: StatsGame[];
	scores: Record<string, PerformanceScore>;
	puuid: string;
	queue: StatsQueue;
	range: StatsRange;
	entry: { wins: number; losses: number } | null;
	rank: Omit<RankCheckInput, "games" | "scores" | "puuid"> | null;
	show: { rank: boolean; readiness: boolean };
}

export function assembleStatistics({ games, scores, puuid, queue, range, entry, rank, show }: AssembleInput): StatisticsPayload {
	const window = applyRange(games, range);
	const input = rank && queue !== "all" ? { ...rank, games: window, scores, puuid } : null;
	return {
		coverage: coverage(window.length, entry, queue, range),
		playstyle: playstyle(window, scores, puuid),
		teammates: teammates(window, puuid),
		patterns: patterns(window, scores, puuid),
		...(input && show.rank ? { rank: rankCheck(input) } : {}),
		...(input && show.readiness ? { readiness: climbReadiness(input) } : {}),
	};
}

// shortcut: per-process cache, so each instance computes its own; move to a shared store if the app scales out
const cache = createStatsCache<StatisticsPayload>({ ttlMs: CACHE_MS, maxKeys: CACHE_KEYS });

async function rankInput(puuid: string, queueType: RankedQueueType, current: RankCheckInput["current"], since: Date): Promise<AssembleInput["rank"]> {
	const [history, cutoffs, mmr] = await Promise.all([
		prisma.lPHistory.findMany({ where: { puuid, queueType, createdAt: { gte: since } }, orderBy: { createdAt: "asc" } }),
		platformOf(puuid).then(cachedApexCutoffs),
		mmrEstimates(puuid),
	]);
	return {
		current,
		snapshots: history.map((h) => ({ id: h.id, tier: h.tier, rank: h.rank, lp: h.lp, wins: h.wins, losses: h.losses, createdAt: h.createdAt.toISOString() })),
		cutoff: cutoffs[queueType] ?? null,
		mmr: mmr.estimates.find((e) => e.queueType === queueType) ?? null,
		now: Date.now(),
	};
}

export async function buildStatistics(puuid: string, queue: StatsQueue, range: StatsRange): Promise<StatisticsPayload> {
	const since = new Date(currentSeason().start);
	const games = await loadStatsGames(puuid, queue, since);
	const key = `${puuid}:${queue}:${range}`;
	const newest = games[0]?.matchId ?? "";
	const hit = cache.get(key, newest, Date.now());
	if (hit) return hit;

	const queueType = queue === "all" ? null : RANKED_QUEUE[queue];
	const entry = queueType ? await prisma.rankedEntry.findFirst({ where: { puuid, queueType } }) : null;
	const scores = await playerScores(applyRange(games, range).map((g) => g.matchId), puuid);
	const show = { rank: SHOW_SKILL_ESTIMATES, readiness: SHOW_CLIMB_READINESS };
	const rank =
		(show.rank || show.readiness) && queueType && entry
			? await rankInput(puuid, queueType, { tier: entry.tier, rank: entry.rank, leaguePoints: entry.leaguePoints }, since)
			: null;

	const payload = assembleStatistics({ games, scores, puuid, queue, range, entry, rank, show });
	cache.set(key, newest, payload, Date.now());
	return payload;
}
