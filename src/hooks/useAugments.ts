import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { HttpError, retryUnlessNotFound } from "@/lib/shared/http-error";
import { GAME_DATA, iconUrl } from "./usePerks";

const rawAugments = z.array(z.object({ id: z.number(), rarity: z.string().nullish(), augmentSmallIconPath: z.string().nullish() }));

interface AugmentInfo {
	rarity: string;
	icon: string;
}

/** Rarity and icon of every augment by id (CommunityDragon). */
export function useAugments(enabled: boolean) {
	return useQuery({
		queryKey: ["augments"],
		queryFn: async () => {
			const res = await fetch(`${GAME_DATA}/v1/cherry-augments.json`);
			if (!res.ok) throw new HttpError("Augment data unavailable", res.status);
			const complete = rawAugments.parse(await res.json()).flatMap(({ id, rarity, augmentSmallIconPath: icon }) => (rarity && icon ? [[id, { rarity, icon: iconUrl(icon) }] as const] : []));
			return new Map<number, AugmentInfo>(complete);
		},
		staleTime: Infinity,
		gcTime: Infinity,
		retry: retryUnlessNotFound,
		enabled,
	});
}
