import { type DuoParticipant } from "@/lib/duo/partners";
import { asRole, type Role } from "@/lib/performance/roles";

export type StatsParticipant = DuoParticipant;

export interface StatsTeam {
	teamId: number;
	firstBlood: boolean;
	firstDragon: boolean;
	firstTower: boolean;
}

/** A stored game of the player, newest first in every list. */
export interface StatsGame {
	matchId: string;
	queueId: number;
	gameCreation: number;
	gameDuration: number;
	participants: StatsParticipant[];
	teams: StatsTeam[];
}

export const STATS_QUEUES = ["solo", "flex", "premade", "all"] as const;
export type StatsQueue = (typeof STATS_QUEUES)[number];
export const STATS_RANGES = ["season", "50", "20"] as const;
export type StatsRange = (typeof STATS_RANGES)[number];

export interface Coverage {
	analysed: number;
	total: number | null;
	range: StatsRange;
}

export function parseStatsQueue(value: string | null): StatsQueue | null {
	if (value === null) return "solo";
	return (STATS_QUEUES as readonly string[]).includes(value) ? (value as StatsQueue) : null;
}

export function parseStatsRange(value: string | null): StatsRange | null {
	if (value === null) return "season";
	return (STATS_RANGES as readonly string[]).includes(value) ? (value as StatsRange) : null;
}

export function applyRange(games: StatsGame[], range: StatsRange): StatsGame[] {
	return range === "season" ? games : games.slice(0, Number(range));
}

export function playerOf(game: StatsGame, puuid: string): StatsParticipant | undefined {
	return game.participants.find((p) => p.puuid === puuid);
}

/** Most played known role; a tie goes to the role of the newest game among the tied. */
export function mainRole(games: StatsGame[], puuid: string): Role | null {
	const counts = new Map<Role, number>();
	const firstSeen = new Map<Role, number>();
	games.forEach((game, index) => {
		const role = asRole(playerOf(game, puuid)?.teamPosition ?? "");
		if (!role) return;
		counts.set(role, (counts.get(role) ?? 0) + 1);
		if (!firstSeen.has(role)) firstSeen.set(role, index);
	});
	return [...counts.entries()].sort((a, b) => b[1] - a[1] || firstSeen.get(a[0])! - firstSeen.get(b[0])!)[0]?.[0] ?? null;
}

export function percent(part: number, whole: number): number {
	return whole === 0 ? 0 : Math.round((part / whole) * 100);
}

/** The season total comes from the ranked record, so it only exists for one ranked queue over the whole season. */
export function coverage(analysed: number, entry: { wins: number; losses: number } | null, queue: StatsQueue, range: StatsRange): Coverage {
	const total = entry && queue !== "all" && range === "season" ? entry.wins + entry.losses : null;
	return { analysed, total, range };
}
