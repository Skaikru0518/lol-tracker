import { prisma } from "@/lib/server/db";
import { getAccountById, getAccountByPuuid } from "@/lib/riot/account";
import { isRecent, revalidateInBackground } from "@/lib/server/cache-utils";
import { type Account } from "@/lib/validators/summoner";
import { likeLiteral } from "@/lib/summoner/search/search-query";

const ACCOUNT_MAX_AGE_SECONDS = 600;

async function storeAccount(account: Account): Promise<Account> {
	await prisma.account.upsert({
		where: { puuid: account.puuid },
		update: { gameName: account.gameName, tagLine: account.tagLine },
		create: { puuid: account.puuid, gameName: account.gameName, tagLine: account.tagLine },
	});
	return account;
}

/** Case-insensitive equality; Prisma runs it as ILIKE, so `_` and `%` would otherwise match any character. */
export function sameText(value: string) {
	return { equals: likeLiteral(value), mode: "insensitive" as const };
}

/** Account by Riot ID: DB first (revalidated in the background when stale), else Riot. */
export async function resolveAccount(gameName: string, tagLine: string): Promise<Account> {
	// Riot IDs are case-insensitive; an exact match missed every differently cased URL and went to Riot
	const cached = await prisma.account.findFirst({ where: { gameName: sameText(gameName), tagLine: sameText(tagLine) } });
	if (!cached) return storeAccount(await getAccountById(gameName, tagLine));

	if (!isRecent(cached.updatedAt, ACCOUNT_MAX_AGE_SECONDS)) {
		revalidateInBackground(async () => {
			await storeAccount(await getAccountByPuuid(cached.puuid));
		});
	}

	return { puuid: cached.puuid, gameName: cached.gameName, tagLine: cached.tagLine };
}
