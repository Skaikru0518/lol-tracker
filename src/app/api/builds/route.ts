import { opggCache } from "@/lib/builds/cache";
import { MASTER_TIERS_KEY } from "@/lib/builds/master-tiers";
import { buildsRoute, readRank } from "@/lib/builds/request";
import { sources } from "@/lib/builds/sources";
import { type BuildTiersResponse, tierListSchema } from "@/lib/validators/builds";

export const GET = buildsRoute<BuildTiersResponse>("tiers", async (query) => {
	const rank = readRank(query.get("rank"));
	if (!rank) return null;
	// Only the nightly run fills the Master+ list: it takes a call per champion
	const list = rank === "master" ? await opggCache.peek(MASTER_TIERS_KEY, tierListSchema) : await sources.getTierList();
	return { fetchedAt: list?.fetchedAt ?? null, roles: list?.data ?? null };
});
