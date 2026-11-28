import { prisma } from "@/lib/server/db";
import { type Platform } from "@/lib/game/platforms";
import { type LadderPage } from "@/lib/validators/ladder";
import { ladder } from "./ladder";
import { pickName } from "./names";
import { type LadderEntry } from "./order";

export function slicePage(entries: LadderEntry[], start: number, count: number): LadderEntry[] {
	return entries.slice(start, start + count);
}

export function winRate(wins: number, losses: number): number {
	const games = wins + losses;
	return games > 0 ? Math.round((wins / games) * 100) : 0;
}

/** One page of the ladder with Riot IDs and icons from Postgres. */
export async function ladderPage(platform: Platform, start: number, count: number): Promise<LadderPage> {
	const { entries, updatedAt } = await ladder(platform);
	const page = slicePage(entries, start, count);
	const puuids = page.map((e) => e.puuid);
	const [accounts, names, summoners] = await Promise.all([
		prisma.account.findMany({ where: { puuid: { in: puuids } }, select: { puuid: true, gameName: true, tagLine: true } }),
		prisma.ladderName.findMany({ where: { puuid: { in: puuids } }, select: { puuid: true, gameName: true, tagLine: true } }),
		prisma.summoner.findMany({ where: { puuid: { in: puuids } }, select: { puuid: true, profileIconId: true } }),
	]);
	const byPuuid = <T extends { puuid: string }>(rows: T[]) => new Map(rows.map((r) => [r.puuid, r]));
	const [accountOf, nameOf, iconOf] = [byPuuid(accounts), byPuuid(names), byPuuid(summoners)];
	return {
		total: entries.length,
		updatedAt,
		rows: page.map((e) => {
			const name = pickName(accountOf.get(e.puuid) ?? null, nameOf.get(e.puuid) ?? null);
			return {
				...e,
				winRate: winRate(e.wins, e.losses),
				gameName: name?.gameName ?? null,
				tagLine: name?.tagLine ?? null,
				profileIconId: iconOf.get(e.puuid)?.profileIconId ?? null,
			};
		}),
	};
}
