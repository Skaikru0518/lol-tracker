import { useQuery } from "@tanstack/react-query";
import { HttpError, retryUnlessNotFound } from "@/lib/shared/http-error";
import { type StatsQueue, type StatsRange } from "@/lib/statistics/window";
import { statisticsSchema, type StatisticsPayload } from "@/lib/validators/statistics";

const STALE_MS = 5 * 60 * 1000;

export function useStatistics(puuid: string, queue: StatsQueue, range: StatsRange) {
	return useQuery<StatisticsPayload>({
		queryKey: ["statistics", puuid, queue, range],
		queryFn: async () => {
			const res = await fetch(`/api/statistics?${new URLSearchParams({ puuid, queue, range })}`);
			if (!res.ok) throw new HttpError(`Failed to fetch statistics`, res.status);
			return statisticsSchema.parse(await res.json());
		},
		staleTime: STALE_MS,
		retry: retryUnlessNotFound,
	});
}
