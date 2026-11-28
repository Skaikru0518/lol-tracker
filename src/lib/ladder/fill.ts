import { prisma } from "@/lib/server/db";
import { PLATFORM_LIST } from "@/lib/game/platforms";
import { getAccountByPuuid } from "@/lib/riot/account";
import { RiotApiError } from "@/lib/riot/riot";
import { ladder } from "./ladder";
import { type LadderEntry } from "./order";

// Both top 100s fit in one run; the pause keeps the shared europe budget free for match loading
const BUDGET = 200;
const PAUSE_MS = 3000;
const DELETE_CHUNK = 5000;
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
			const { gameName, tagLine } = await getAccountByPuuid(puuid);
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
