import { type PerformanceScore } from "@/lib/performance/score";
import { asRole, type Role } from "@/lib/performance/roles";
import { LENGTH_BUCKETS, TILT_STATES, type PatternsPayload, type SidePayload } from "@/lib/validators/statistics";
import { mainRole, percent, playerOf, type StatsGame, type StatsParticipant } from "./window";

export const MIN_PATTERN_GAMES = 10;
const MIN_ROLE_GAMES = 5;
const ROLE_CHAMPIONS = 3;
const BUCKET_STARTS = [0, 20, 25, 30, 35];
const SESSION_BREAK_MS = 60 * 60 * 1000;

type Played = { game: StatsGame; me: StatsParticipant };

const played = (games: StatsGame[], puuid: string): Played[] => games.flatMap((game) => {
	const me = playerOf(game, puuid);
	return me ? [{ game, me }] : [];
});

const wins = (list: Played[]) => list.filter((p) => p.me.win).length;

export function roleRows(games: StatsGame[], scores: Record<string, PerformanceScore>, puuid: string): Pick<PatternsPayload, "roles" | "mainRole" | "offRole"> {
	const mine = played(games, puuid);
	const byRole = new Map<Role, Played[]>();
	for (const p of mine) {
		const role = asRole(p.me.teamPosition);
		if (role) byRole.set(role, [...(byRole.get(role) ?? []), p]);
	}
	const roles = [...byRole.entries()]
		.filter(([, list]) => list.length >= MIN_ROLE_GAMES)
		.sort((a, b) => b[1].length - a[1].length)
		.map(([role, list]) => {
			const scored = list.flatMap((p) => (scores[p.game.matchId] ? [scores[p.game.matchId].score] : []));
			const champs = new Map<string, number>();
			for (const p of list) champs.set(p.me.championName, (champs.get(p.me.championName) ?? 0) + 1);
			return {
				role,
				games: list.length,
				winRate: percent(wins(list), list.length),
				avgScore: scored.length ? Math.round(scored.reduce((a, b) => a + b, 0) / scored.length) : null,
				champions: [...champs.entries()].sort((a, b) => b[1] - a[1]).slice(0, ROLE_CHAMPIONS).map(([name]) => name),
			};
		});

	const main = mainRole(games, puuid);
	const onMain = main ? (byRole.get(main) ?? []) : [];
	const off = main ? [...byRole.entries()].filter(([role]) => role !== main).flatMap(([, list]) => list) : [];
	return {
		roles,
		mainRole: main,
		offRole: off.length ? { mainWinRate: percent(wins(onMain), onMain.length), offWinRate: percent(wins(off), off.length), offGames: off.length } : null,
	};
}

export function lengthBuckets(games: StatsGame[], puuid: string): PatternsPayload["length"] {
	const mine = played(games, puuid);
	const bucketOf = (seconds: number) => BUCKET_STARTS.findLastIndex((start) => seconds / 60 >= start);
	const buckets = LENGTH_BUCKETS.map((id, index) => {
		const list = mine.filter((p) => bucketOf(p.game.gameDuration) === index);
		return { id, games: list.length, winRate: percent(wins(list), list.length) };
	});
	const averageMinutes = mine.length ? Math.round(mine.reduce((sum, p) => sum + p.game.gameDuration, 0) / mine.length / 60) : 0;
	return { buckets, averageMinutes };
}

/** Each game is filed under the streak that ended with the game before it, within one session (a break over an hour ends it). */
export function tiltRows(games: StatsGame[], puuid: string): PatternsPayload["tilt"] {
	const chronological = played(games, puuid).reverse();
	const filed = new Map<string, Played[]>();
	let streak = 0;
	chronological.forEach((p, index) => {
		const previous = chronological[index - 1]?.game;
		if (previous && p.game.gameCreation - (previous.gameCreation + previous.gameDuration * 1000) > SESSION_BREAK_MS) streak = 0;
		if (streak !== 0) {
			const state = streak >= 2 ? "w2" : streak === 1 ? "w1" : streak === -1 ? "l1" : streak === -2 ? "l2" : "l3";
			filed.set(state, [...(filed.get(state) ?? []), p]);
		}
		streak = p.me.win ? Math.max(streak, 0) + 1 : Math.min(streak, 0) - 1;
	});
	return {
		overallWinRate: percent(wins(chronological), chronological.length),
		rows: TILT_STATES.map((id) => {
			const list = filed.get(id) ?? [];
			return { id, games: list.length, winRate: percent(wins(list), list.length) };
		}),
	};
}

export function sideStats(games: StatsGame[], puuid: string): PatternsPayload["sides"] {
	const side = (teamId: number): SidePayload => {
		const list = played(games, puuid).filter((p) => p.me.teamId === teamId);
		const team = (p: Played) => p.game.teams.find((t) => t.teamId === teamId);
		const share = (key: "firstBlood" | "firstDragon" | "firstTower") => percent(list.filter((p) => team(p)?.[key] === true).length, list.length);
		const sum = (key: "kills" | "deaths" | "assists") => list.reduce((total, p) => total + p.me[key], 0);
		return {
			games: list.length,
			winRate: percent(wins(list), list.length),
			firstBlood: share("firstBlood"),
			firstDragon: share("firstDragon"),
			firstTower: share("firstTower"),
			kda: Math.round(((sum("kills") + sum("assists")) / Math.max(1, sum("deaths"))) * 10) / 10,
		};
	};
	return { blue: side(100), red: side(200) };
}

export function patterns(games: StatsGame[], scores: Record<string, PerformanceScore>, puuid: string): PatternsPayload | null {
	const count = played(games, puuid).length;
	if (count < MIN_PATTERN_GAMES) return null;
	return { games: count, ...roleRows(games, scores, puuid), length: lengthBuckets(games, puuid), tilt: tiltRows(games, puuid), sides: sideStats(games, puuid) };
}
