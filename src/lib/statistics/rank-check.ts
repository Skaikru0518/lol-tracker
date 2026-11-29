import { baseRankAt, performanceAbsolute, performanceRank } from "@/lib/performance/performance-rank";
import { type PerformanceScore } from "@/lib/performance/score";
import { fromAbsoluteLp, TIERS, toAbsoluteLp } from "@/lib/summoner/profile/lp-change";
import { type ApexCutoff } from "@/lib/validators/apex";
import { type LPSnapshot } from "@/lib/validators/lp-history";
import { type MmrEstimate } from "@/lib/validators/mmr";
import { type Level, type RankCheckPayload, type ReadinessPayload } from "@/lib/validators/statistics";
import { percent, playerOf, type StatsGame } from "./window";

export const MIN_READINESS_GAMES = 20;
const MIN_CHAMPION_GAMES = 5;
const MAX_CHAMPIONS = 10;
const RECENT_GAMES = 20;
const DIVISION = 100;
const APEX_INDEX = TIERS.indexOf("MASTER");
const APEX_START = APEX_INDEX * 400;
const FORTNIGHT_MS = 14 * 86_400_000;

export interface RankCheckInput {
	games: StatsGame[];
	scores: Record<string, PerformanceScore>;
	puuid: string;
	current: { tier: string; rank: string; leaguePoints: number };
	snapshots: LPSnapshot[];
	cutoff: ApexCutoff | null;
	mmr: MmrEstimate | null;
	now: number;
}

const clamp = (value: number) => Math.min(100, Math.max(0, value));
const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
const isApex = (tier: string) => TIERS.indexOf(tier) >= APEX_INDEX;

function median(values: number[]): number | null {
	if (values.length === 0) return null;
	const sorted = [...values].sort((a, b) => a - b);
	const mid = Math.floor(sorted.length / 2);
	return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

const level = (absolute: number, cutoff: ApexCutoff | null): Level => ({ absolute, ...fromAbsoluteLp(absolute, cutoff) });

export function readinessScore({ divisions, mmrDivisions, recentWinRate, lpChange }: { divisions: number; mmrDivisions: number | null; recentWinRate: number; lpChange: number | null }): number {
	const perf = clamp(50 + 25 * divisions);
	const winRate = clamp((recentWinRate - 40) * 5);
	const form = lpChange === null ? winRate : (winRate + clamp((lpChange + 150) / 3)) / 2;
	return Math.round(mmrDivisions === null ? 0.75 * perf + 0.25 * form : 0.5 * perf + 0.25 * clamp(50 + 25 * mmrDivisions) + 0.25 * form);
}

export function lpChange14d(snapshots: LPSnapshot[], now: number): number | null {
	if (snapshots.length < 2) return null;
	const sorted = [...snapshots].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
	const abs = (s: LPSnapshot) => toAbsoluteLp(s.tier, s.rank, s.lp);
	const from = sorted.findLast((s) => Date.parse(s.createdAt) <= now - FORTNIGHT_MS) ?? sorted[0];
	return abs(sorted[sorted.length - 1]) - abs(from);
}

/** Each scored game's rank level against the player's rank at the time; games without a score or base rank are skipped. */
function levelGames({ games, scores, puuid, current, snapshots, cutoff, now }: RankCheckInput) {
	const currentAbsolute = toAbsoluteLp(current.tier, current.rank, isApex(current.tier) ? current.leaguePoints : 0);
	const levelled = games.flatMap((game) => {
		const me = playerOf(game, puuid);
		const score = scores[game.matchId];
		const base = me && score ? baseRankAt(snapshots, game.gameCreation + game.gameDuration * 1000, current, now) : null;
		if (!me || !score || !base) return [];
		const result = performanceRank(base, score.score, cutoff);
		// toAbsoluteLp folds every apex tier onto Master, so apex levels keep their raw LP
		const absolute = isApex(result.tier) ? Math.max(performanceAbsolute(base, score.score), APEX_START) : toAbsoluteLp(result.tier, result.rank, 0);
		// The rank the game was judged against: a climber's early games must not be held against today's rank
		const baseAbsolute = toAbsoluteLp(base.tier, base.rank, isApex(base.tier) ? base.lp : 0);
		return [
			{
				matchId: game.matchId,
				gameCreation: game.gameCreation,
				win: me.win,
				championName: me.championName,
				kills: me.kills,
				deaths: me.deaths,
				assists: me.assists,
				level: { absolute, tier: result.tier, rank: result.rank },
				base: baseAbsolute,
			},
		];
	});
	return { currentAbsolute, levelled };
}

const gap = (g: { level: { absolute: number }; base: number }) => g.level.absolute - g.base;

/** The Rank check panels: where each game lands against the rank at the time, and wins against losses. */
export function rankCheck(input: RankCheckInput): RankCheckPayload {
	const { currentAbsolute, levelled } = levelGames(input);
	const diffs = levelled.map(gap);
	const winMedian = median(levelled.filter((g) => g.win).map((g) => g.level.absolute));
	const lossMedian = median(levelled.filter((g) => !g.win).map((g) => g.level.absolute));
	return {
		current: level(currentAbsolute, input.cutoff),
		games: levelled,
		landing: {
			above: percent(diffs.filter((d) => d >= DIVISION).length, diffs.length),
			at: percent(diffs.filter((d) => Math.abs(d) < DIVISION).length, diffs.length),
			below: percent(diffs.filter((d) => d <= -DIVISION).length, diffs.length),
		},
		winsVsLosses: {
			win: winMedian === null ? null : level(winMedian, input.cutoff),
			loss: lossMedian === null ? null : level(lossMedian, input.cutoff),
			gapDivisions: winMedian === null || lossMedian === null ? null : Math.round((winMedian - lossMedian) / DIVISION),
		},
	};
}

/** Climb readiness and each champion's level, both as divisions against the rank each game was played at, so no tier is named. */
export function climbReadiness(input: RankCheckInput): ReadinessPayload {
	const { levelled } = levelGames(input);
	const divisionsOf = (diff: number) => Math.round((diff / DIVISION) * 10) / 10;
	const byChampion = new Map<string, number[]>();
	for (const g of levelled) byChampion.set(g.championName, [...(byChampion.get(g.championName) ?? []), gap(g)]);
	const champions = [...byChampion.entries()]
		.filter(([, diffs]) => diffs.length >= MIN_CHAMPION_GAMES)
		.map(([championName, diffs]) => ({ championName, games: diffs.length, divisions: divisionsOf(mean(diffs)) }))
		.sort((a, b) => b.games - a.games)
		.slice(0, MAX_CHAMPIONS)
		.sort((a, b) => b.divisions - a.divisions);

	if (levelled.length < MIN_READINESS_GAMES) return { score: null, label: null, games: levelled.length, champions };
	const recent = levelled.slice(0, RECENT_GAMES);
	const score = readinessScore({
		divisions: mean(levelled.map(gap)) / DIVISION,
		// The MMR estimate includes LP, so it is measured against the full current rank, not the division floor
		mmrDivisions: input.mmr ? (input.mmr.absolute - toAbsoluteLp(input.current.tier, input.current.rank, input.current.leaguePoints)) / DIVISION : null,
		recentWinRate: percent(recent.filter((g) => g.win).length, recent.length),
		lpChange: lpChange14d(input.snapshots, input.now),
	});
	return { score, label: score > 60 ? "climbing" : score >= 40 ? "holding" : "falling", games: levelled.length, champions };
}
