import { useQuery } from "@tanstack/react-query";
import { type Platform } from "@/lib/game/platforms";
import { HttpError, retryUnlessNotFound } from "@/lib/shared/http-error";
import { ladderPageSchema, type LadderPage } from "@/lib/validators/ladder";

const TOP = 100;
const STALE_MS = 5 * 60 * 1000;

async function fetchLadder(platform: Platform, count: number): Promise<LadderPage> {
	const res = await fetch(`/api/ladder?${new URLSearchParams({ platform, start: "0", count: String(count) })}`);
	if (!res.ok) throw new HttpError("Failed to fetch the ladder", res.status);
	return ladderPageSchema.parse(await res.json());
}

/** The whole top 100 at once: the role filter works on all of it. */
export function useLadder(platform: Platform) {
	return useQuery({
		queryKey: ["ladder", platform],
		queryFn: () => fetchLadder(platform, TOP),
		staleTime: STALE_MS,
		retry: retryUnlessNotFound,
	});
}

export function useLadderTop(platform: Platform, count = 5) {
	return useQuery({
		queryKey: ["ladder-top", platform, count],
		queryFn: () => fetchLadder(platform, count),
		staleTime: STALE_MS,
		retry: retryUnlessNotFound,
	});
}
