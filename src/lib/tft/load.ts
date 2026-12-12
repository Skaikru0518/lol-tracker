import { z } from "zod";
import { type CacheRow, createCache } from "@/lib/builds/cache";
import { callOpgg } from "@/lib/builds/opgg-client";
import { type MetaDeck, type TftMatch, toItemNames, toMetaDecks, toTftMatches } from "./data";

const rows = new Map<string, CacheRow>();
// shortcut: memory only, so each pod and each restart asks OP.GG again; move to the OpggCache table if the page ships
const memoryCache = createCache({
	get: async (key) => rows.get(key) ?? null,
	set: async (key, data, fetchedAt) => void rows.set(key, { data, fetchedAt }),
	deleteBefore: async () => 0,
});

const metaDeckSchema = z.array(z.custom<MetaDeck>());

/** OP.GG's meta comps, asked once a day. */
export async function getMetaDecks(): Promise<MetaDeck[]> {
	return (await memoryCache.read("TFT_META_DECKS", metaDeckSchema, async () => toMetaDecks(await callOpgg("tft_list_meta_decks", {})))).data;
}

/** Item names by key, asked once a day. */
export async function getItemNames(): Promise<Map<string, string>> {
	const { data } = await memoryCache.read("TFT_ITEM_NAMES", z.array(z.tuple([z.string(), z.string()])), async () => [
		...toItemNames(await callOpgg("tft_list_item_combinations", {})),
	]);
	return new Map(data);
}

const profileSchema = z.object({ data: z.object({ summoner: z.object({ puuid: z.string(), game_name: z.string(), tagline: z.string(), level: z.number() }) }) });

export type TftPlayer = { gameName: string; tagLine: string; level: number; matches: TftMatch[] };

/** A player's Riot ID, level and three most recent TFT matches; two OP.GG calls, not cached. */
export async function getTftPlayer(gameName: string, tagLine: string, region: string): Promise<TftPlayer> {
	const { summoner } = profileSchema.parse(
		await callOpgg("lol_get_summoner_profile", { game_name: gameName, tag_line: tagLine, region, desired_output_fields: ["data.summoner.{puuid,game_name,tagline,level}"] }),
	).data;
	const matches = toTftMatches(await callOpgg("tft_get_play_style", { region, puuid: summoner.puuid }));
	return { gameName: summoner.game_name, tagLine: summoner.tagline, level: summoner.level, matches };
}
