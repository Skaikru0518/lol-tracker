import { buildsRoute, findChampion } from "@/lib/builds/request";
import { sources } from "@/lib/builds/sources";
import { isPlatform } from "@/lib/game/platforms";
import { type ChampionPlayersResponse } from "@/lib/validators/builds";

export const GET = buildsRoute<ChampionPlayersResponse>("players", async (query, slug) => {
	const platform = query.get("platform");
	const name = findChampion((await sources.getTierList()).data, slug);
	if (!name || !isPlatform(platform)) return null;
	return { rows: (await sources.getPlayers(name, platform)).data };
});
