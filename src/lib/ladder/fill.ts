import { prisma } from "@/lib/server/db";
import { PLATFORM_LIST } from "@/lib/game/platforms";
import { getAccountByPuuid } from "@/lib/riot/account";
import { getMatchById, getMatchIdsByPuuid } from "@/lib/riot/matches";
import { type Platform } from "@/lib/game/platforms";
import { RiotApiError } from "@/lib/riot/riot";
import { ladder } from "./ladder";
import { type LadderEntry } from "./order";
import { withRiotRetry } from "./retry";
import { runExclusive } from "./run-guard";
import { mainRole, recentChampions } from "./roles";

// Both top 100s fit in one run; the pause keeps the shared europe budget free for match loading
const BUDGET = 200;
const PAUSE_MS = 3000;
const DELETE_CHUNK = 5000;
const DETAILS_MAX_AGE_MS = 20 * 60 * 60 * 1000;
const ROLE_GAMES = 5;
const SOLO_QUEUE = 420;
// Each player costs a match list and up to 5 matches on the shared europe host, so the nightly pass stays slow
const MATCH_PAUSE_MS = 2000;
const STALE_MS = 7 * 24 * 60 * 60 * 1000;

/** Unnamed players top-down, platforms taking turns, then stale names, at most `budget`. */
export function planLookups(ladders: LadderEntry[][], named: Set<string>, stale: string[], budget = BUDGET): string[] {
	const picked: string[] = [];
	const longest = Math.max(0, ...ladders.map((l) => l.length));
	for (let i = 0; i < longest && picked.length < budget; i++) {
		for (const l of ladders) {
			const puuid = l[i]?.puuid;
			if (puuid && !named.has(puuid) && !picked.includes(puuid)) picked.push(puuid);
			if (picked.length >= budget) break;
		}
	}
	for (const puuid of stale) {
		if (picked.length >= budget) break;
		if (!picked.includes(puuid)) picked.push(puuid);
	}
	return picked;
}

/** Stored names no longer on either ladder; an empty ladder set (a bad Riot response) prunes nothing. */
export function namesToPrune(stored: string[], current: Set<string>): string[] {
	return current.size === 0 ? [] : stored.filter((puuid) => !current.has(puuid));
}

/** After the daily ladder refresh: look up missing or stale Riot IDs of both top 100s and drop names of players no longer on them. */
export async function fillLadderNames(now: Date = new Date(), pauseMs = PAUSE_MS): Promise<{ looked: number; saved: number; pruned: number }> {
	const ladders = (await Promise.all(PLATFORM_LIST.map((p) => ladder(p)))).map((l) => l.entries);
	const puuids = [...new Set(ladders.flat().map((e) => e.puuid))];
	const [accounts, stored] = await Promise.all([
		prisma.account.findMany({ where: { puuid: { in: puuids }, gameName: { not: "" } }, select: { puuid: true } }),
		prisma.ladderName.findMany({ where: { puuid: { in: puuids } }, select: { puuid: true, updatedAt: true } }),
	]);
	const named = new Set([...accounts.map((a) => a.puuid), ...stored.map((s) => s.puuid)]);
	const stale = stored.filter((s) => now.getTime() - s.updatedAt.getTime() > STALE_MS).sort((a, b) => a.updatedAt.getTime() - b.updatedAt.getTime()).map((s) => s.puuid);
	const lookups = planLookups(ladders, named, stale);

	let saved = 0;
	for (const [i, puuid] of lookups.entries()) {
		if (i > 0) await new Promise((resolve) => setTimeout(resolve, pauseMs));
		try {
			const { gameName, tagLine } = await withRiotRetry(() => getAccountByPuuid(puuid));
			await prisma.ladderName.upsert({ where: { puuid }, update: { gameName, tagLine }, create: { puuid, gameName, tagLine } });
			saved++;
		} catch (error) {
			if (error instanceof RiotApiError && error.status === 429) break;
			if (!(error instanceof RiotApiError)) throw error;
		}
	}
	// Diffed here and deleted by id: a NOT IN over every ladder puuid would be split by Prisma past its bind limit
	const pruneIds = namesToPrune((await prisma.ladderName.findMany({ select: { puuid: true } })).map((r) => r.puuid), new Set(puuids));
	let pruned = 0;
	for (let i = 0; i < pruneIds.length; i += DELETE_CHUNK) {
		pruned += (await prisma.ladderName.deleteMany({ where: { puuid: { in: pruneIds.slice(i, i + DELETE_CHUNK) } } })).count;
	}
	return { looked: lookups.length, saved, pruned };
}

/** Players without champions and role, or with ones older than about a day, each with its server. */
export function planEnrichment(ladders: Partial<Record<Platform, LadderEntry[]>>, enrichedAt: Map<string, Date | null>, now: Date): { platform: Platform; puuid: string }[] {
	return (Object.entries(ladders) as [Platform, LadderEntry[]][]).flatMap(([platform, entries]) =>
		entries.flatMap((e) => {
			const at = enrichedAt.get(e.puuid);
			return !at || now.getTime() - at.getTime() > DETAILS_MAX_AGE_MS ? [{ platform, puuid: e.puuid }] : [];
		}),
	);
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Position and champion of the player in their last solo games, newest first: stored matches come from Postgres, the rest from Riot without storing them. */
async function recentGames(puuid: string, pauseMs: number): Promise<{ position: string; championId: number }[]> {
	const ids = await withRiotRetry(() => getMatchIdsByPuuid(puuid, ROLE_GAMES, 0, { queue: SOLO_QUEUE }));
	const stored = await prisma.$queryRaw<{ matchId: string; position: string | null; championId: number }[]>`
		SELECT m."matchId", p->>'teamPosition' AS position, (p->>'championId')::int AS "championId"
		FROM "Match" m, jsonb_array_elements(m.data->'info'->'participants') p
		WHERE m."matchId" = ANY(${ids}::text[]) AND p->>'puuid' = ${puuid}
	`;
	const known = new Map(stored.map((r) => [r.matchId, { position: r.position ?? "", championId: r.championId }]));
	const games: { position: string; championId: number }[] = [];
	for (const id of ids) {
		const storedGame = known.get(id);
		if (storedGame) {
			games.push(storedGame);
			continue;
		}
		await pause(pauseMs);
		const me = (await withRiotRetry(() => getMatchById(id))).info.participants.find((p) => p.puuid === puuid);
		if (me) games.push({ position: me.teamPosition, championId: me.championId });
	}
	return games;
}

/** Nightly: main role and recent champions from the last 5 solo games of both top 100s. */
export async function enrichLadderPlayers(now: Date = new Date(), pauseMs = MATCH_PAUSE_MS): Promise<{ planned: number; saved: number }> {
	const ladders = Object.fromEntries(await Promise.all(PLATFORM_LIST.map(async (p) => [p, (await ladder(p)).entries] as const))) as Record<Platform, LadderEntry[]>;
	const puuids = Object.values(ladders).flat().map((e) => e.puuid);
	const [rows, accounts] = await Promise.all([
		prisma.ladderName.findMany({ where: { puuid: { in: puuids } }, select: { puuid: true, enrichedAt: true } }),
		prisma.account.findMany({ where: { puuid: { in: puuids }, gameName: { not: "" } }, select: { puuid: true, gameName: true, tagLine: true } }),
	]);
	const accountOf = new Map(accounts.map((a) => [a.puuid, a]));
	const hasRow = new Set(rows.map((r) => r.puuid));
	const plan = planEnrichment(ladders, new Map(rows.map((r) => [r.puuid, r.enrichedAt])), now);

	let saved = 0;
	for (const { puuid } of plan) {
		const account = accountOf.get(puuid);
		if (!hasRow.has(puuid) && !account) continue;
		try {
			const games = await recentGames(puuid, pauseMs);
			const role = mainRole(games.map((g) => g.position));
			const championIds = recentChampions(games.map((g) => g.championId));
			const details = { championIds, role: role?.role ?? null, roleShare: role?.share ?? null, enrichedAt: now };
			// Most ladder players have a LadderName row but no Account; only a missing row needs the Account's name
			if (hasRow.has(puuid)) await prisma.ladderName.update({ where: { puuid }, data: details });
			else if (account) await prisma.ladderName.create({ data: { puuid, gameName: account.gameName, tagLine: account.tagLine, ...details } });
			saved++;
		} catch (error) {
			if (error instanceof RiotApiError && [401, 403, 429].includes(error.status)) break;
			if (!(error instanceof RiotApiError)) throw error;
		}
		await pause(pauseMs);
	}
	return { planned: plan.length, saved };
}

/** Names first (the details need a row), then roles and recent champions; shared by both crons. */
export async function refreshLadderDetails(): Promise<{ names: Awaited<ReturnType<typeof fillLadderNames>>; details: Awaited<ReturnType<typeof enrichLadderPlayers>> }> {
	const names = await fillLadderNames();
	return { names, details: await enrichLadderPlayers() };
}

/** Starts the fill unless one is already running (manual and daily runs share the Riot budget); the caller keeps `done` alive with after(). */
export function startLadderDetails(label: string): { started: boolean; done: Promise<unknown> } {
	return runExclusive(async () => {
		try {
			console.log(`[${label}] ladder details:`, JSON.stringify(await refreshLadderDetails()));
		} catch (error) {
			console.error(`[${label}] ladder details failed:`, error);
		}
	});
}
