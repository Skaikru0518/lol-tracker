import { opggCache } from "@/lib/builds/cache";
import { MASTER_TIERS_KEY } from "@/lib/builds/master-tiers";
import { buildsRoute, readRank } from "@/lib/builds/request";
import { sources } from "@/lib/builds/sources";
import { ROLES, type Role } from "@/lib/performance/roles";
import { type BuildTiersResponse, type TierList, tierListSchema } from "@/lib/validators/builds";

export const GET = buildsRoute<BuildTiersResponse>("tiers", async (query) => {
	const rank = readRank(query.get("rank"));
	if (!rank) return null;
	const emerald = await sources.getTierList();
	if (rank === "emerald") return { fetchedAt: emerald.fetchedAt, roles: emerald.data };
	// Only the nightly run fills the Master+ list: it takes a call per champion
	const master = await opggCache.peek(MASTER_TIERS_KEY, tierListSchema);
	if (!master) return { fetchedAt: null, roles: null };
	// Champion pages open only the roles on the Emerald+ list
	const opens = (role: Role, name: string) => emerald.data[role].some((c) => c.name === name);
	return { fetchedAt: master.fetchedAt, roles: Object.fromEntries(ROLES.map((role) => [role, master.data[role].filter((c) => opens(role, c.name))])) as TierList };
});
