import { prisma } from "@/lib/server/db";
import { PLATFORM_LIST } from "@/lib/game/platforms";
import { getAccountByPuuid } from "@/lib/riot/account";
import { RiotApiError } from "@/lib/riot/riot";
import { ladder } from "./ladder";
import { type LadderEntry } from "./order";

const BUDGET = 40;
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

/** One cron run: look up missing or stale Riot IDs for the ladders and drop names of players no longer on them. */
export async function fillLadderNames(now: Date = new Date()): Promise<{ looked: number; saved: number; pruned: number }> {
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
	for (const puuid of lookups) {
		try {
			const { gameName, tagLine } = await getAccountByPuuid(puuid);
			await prisma.ladderName.upsert({ where: { puuid }, update: { gameName, tagLine }, create: { puuid, gameName, tagLine } });
			saved++;
		} catch (error) {
			if (error instanceof RiotApiError && error.status === 429) break;
			if (!(error instanceof RiotApiError)) throw error;
		}
	}
	const { count: pruned } = await prisma.ladderName.deleteMany({ where: { puuid: { notIn: puuids } } });
	return { looked: lookups.length, saved, pruned };
}
