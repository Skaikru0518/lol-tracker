import { buildsRoute, findChampion } from "@/lib/builds/request";
import { sources } from "@/lib/builds/sources";
import { type BuildAramResponse } from "@/lib/validators/builds";

export const GET = buildsRoute<BuildAramResponse>("aram", async (_query, slug) => {
	const name = findChampion((await sources.getTierList()).data, slug);
	if (!name) return null;
	const [{ data, fetchedAt }, augments] = await Promise.all([sources.getAram(name), sources.getAugments(name).catch(() => null)]);
	return { ...data, augments: augments?.data ?? null, fetchedAt };
});
