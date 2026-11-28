import { prisma } from "@/lib/server/db";
import { getAppSetting } from "@/lib/server/app-settings";
import { cachedApexCutoffs } from "@/lib/summoner/profile/apex-cutoffs-store";
import { type Platform } from "@/lib/game/platforms";
import { type LadderPage } from "@/lib/validators/ladder";
import { ladder } from "./ladder";
import { pickName } from "./names";
import { type LadderEntry } from "./order";
import { LADDER_RUN_KEY, nextUpdateAt } from "./schedule";

export function slicePage(entries: LadderEntry[], start: number, count: number): LadderEntry[] {
	return entries.slice(start, start + count);
}

export function winRate(wins: number, losses: number): number {
	const games = wins + losses;
	return games > 0 ? Math.round((wins / games) * 100) : 0;
}

/** One page of the ladder with Riot IDs from Postgres. */
export async function ladderPage(platform: Platform, start: number, count: number): Promise<LadderPage> {
	const { entries, updatedAt } = await ladder(platform);
	const page = slicePage(entries, start, count);
	const puuids = page.map((e) => e.puuid);
	const [accounts, names, lastRun, cutoffs] = await Promise.all([
		prisma.account.findMany({ where: { puuid: { in: puuids } }, select: { puuid: true, gameName: true, tagLine: true } }),
		prisma.ladderName.findMany({ where: { puuid: { in: puuids } }, select: { puuid: true, gameName: true, tagLine: true, role: true, roleShare: true, championIds: true } }),
		getAppSetting(LADDER_RUN_KEY),
		cachedApexCutoffs(platform),
	]);
	const byPuuid = <T extends { puuid: string }>(rows: T[]) => new Map(rows.map((r) => [r.puuid, r]));
	const [accountOf, nameOf] = [byPuuid(accounts), byPuuid(names)];
	return {
		total: entries.length,
		updatedAt,
		nextUpdateAt: nextUpdateAt(lastRun === null ? null : Number(lastRun)),
		cutoffs: { challenger: cutoffs.RANKED_SOLO_5x5?.challenger ?? null, grandmaster: cutoffs.RANKED_SOLO_5x5?.grandmaster ?? null },
		rows: page.map((e) => {
			const stored = nameOf.get(e.puuid);
			const name = pickName(accountOf.get(e.puuid) ?? null, stored ?? null);
			return {
				...e,
				winRate: winRate(e.wins, e.losses),
				gameName: name?.gameName ?? null,
				tagLine: name?.tagLine ?? null,
				role: stored?.role ?? null,
				roleShare: stored?.roleShare ?? null,
				championIds: stored?.championIds ?? [],
			};
		}),
	};
}
