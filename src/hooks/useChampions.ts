import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useDDragonVersion } from "./useDDragonVersion";
import { type Champion, getChampionMap } from "@/lib/game/icon-helpers";

export function useChampions() {
	const { data: version } = useDDragonVersion();

	return useQuery<Record<number, Champion>>({
		queryKey: ["champions", version],
		queryFn: () => getChampionMap(version!),
		staleTime: Infinity,
		enabled: !!version,
	});
}

/** Data Dragon ids by display name, the name OP.GG uses. */
export function useChampionIds(): Map<string, string> {
	const { data } = useChampions();
	return useMemo(() => new Map(Object.values(data ?? {}).map((c) => [c.name, c.id])), [data]);
}
