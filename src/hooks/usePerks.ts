import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { HttpError, retryUnlessNotFound } from "@/lib/shared/http-error";
import { type PerkInfo } from "@/lib/match/runes";

export const GAME_DATA = "https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default";
const PERKS_URL = `${GAME_DATA}/v1/perks.json`;

/** Address of a game file from its path in the client data. */
export const iconUrl = (path: string) => GAME_DATA + path.toLowerCase().replace("/lol-game-data/assets", "");

const rawPerks = z.array(z.object({ id: z.number(), name: z.string(), shortDesc: z.string().nullish(), endOfGameStatDescs: z.array(z.string()).nullish(), iconPath: z.string().nullish() }));

async function fetchPerks(): Promise<Map<number, PerkInfo>> {
	const res = await fetch(PERKS_URL);
	if (!res.ok) throw new HttpError("Rune data unavailable", res.status);
	const raw = rawPerks.parse(await res.json());
	return new Map(raw.map((p) => [p.id, { id: p.id, name: p.name, shortDesc: p.shortDesc ?? "", endOfGameStatDescs: p.endOfGameStatDescs ?? [], icon: p.iconPath ? iconUrl(p.iconPath) : "" }]));
}

/** Every rune and stat shard by id, with its short description and end-of-game stat templates (CommunityDragon). */
export function usePerks() {
	return useQuery({ queryKey: ["perks"], queryFn: fetchPerks, staleTime: Infinity, gcTime: Infinity, retry: retryUnlessNotFound });
}
