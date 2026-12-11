import { buildsRoute, findInRole, readRank } from "@/lib/builds/request";
import { sources } from "@/lib/builds/sources";
import { type BuildAnalysisResponse } from "@/lib/validators/builds";

export const GET = buildsRoute<BuildAnalysisResponse>("analysis", async (query, slug) => {
	const rank = readRank(query.get("rank"));
	const target = findInRole((await sources.getTierList()).data, query.get("role"), slug);
	if (!target || !rank) return null;
	const { data, fetchedAt } = await sources.getAnalysis(target.name, target.role, rank);
	return { ...data, fetchedAt };
});
