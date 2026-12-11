import { buildsRoute, findInRole } from "@/lib/builds/request";
import { sources } from "@/lib/builds/sources";
import { type BuildVsResponse } from "@/lib/validators/builds";

export const GET = buildsRoute<BuildVsResponse>("vs", async (query, slug) => {
	const list = (await sources.getTierList()).data;
	const target = findInRole(list, query.get("role"), slug);
	const opponent = findInRole(list, query.get("role"), query.get("opponent"));
	if (!target || !opponent || opponent.name === target.name) return null;
	const { data, fetchedAt } = await sources.getGuide(target.name, target.role, opponent.name);
	return data.play > 0 ? { ...data, fetchedAt } : null;
});
