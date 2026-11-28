import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { type Platform } from "@/lib/game/platforms";
import { HttpError, retryUnlessNotFound } from "@/lib/shared/http-error";
import { ladderPageSchema, type LadderPage } from "@/lib/validators/ladder";

const PAGE = 50;
const STALE_MS = 5 * 60 * 1000;

async function fetchLadder(platform: Platform, start: number, count: number): Promise<LadderPage> {
	const res = await fetch(`/api/ladder?${new URLSearchParams({ platform, start: String(start), count: String(count) })}`);
	if (!res.ok) throw new HttpError("Failed to fetch the ladder", res.status);
	return ladderPageSchema.parse(await res.json());
}

export function useLadderPages(platform: Platform) {
	return useInfiniteQuery({
		queryKey: ["ladder", platform],
		queryFn: ({ pageParam }) => fetchLadder(platform, pageParam, PAGE),
		initialPageParam: 0,
		getNextPageParam: (last, _pages, lastStart) => (lastStart + PAGE < last.total ? lastStart + PAGE : undefined),
		staleTime: STALE_MS,
		retry: retryUnlessNotFound,
	});
}

export function useLadderTop(platform: Platform, count = 5) {
	return useQuery({
		queryKey: ["ladder-top", platform, count],
		queryFn: () => fetchLadder(platform, 0, count),
		staleTime: STALE_MS,
		retry: retryUnlessNotFound,
	});
}
