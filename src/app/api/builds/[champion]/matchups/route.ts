import { buildsRoute, findInRole } from "@/lib/builds/request";
import { sources } from "@/lib/builds/sources";
import { type BuildMatchupsResponse } from "@/lib/validators/builds";

// Up to ten OP.GG guides per request, so a tighter budget than the other builds routes
export const GET = buildsRoute<BuildMatchupsResponse>(
	"matchups",
	async (query, slug) => {
		const target = findInRole((await sources.getTierList()).data, query.get("role"), slug);
		return target && sources.getMatchups(target.name, target.role);
	},
	6,
);
