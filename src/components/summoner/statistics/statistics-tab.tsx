"use client";

import { useState } from "react";
import { useSummonerContext } from "@/components/summoner/shell/summoner-provider";
import { Panel } from "@/components/ui/panel";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useStatistics } from "@/hooks/useStatistics";
import { type StatsQueue, type StatsRange } from "@/lib/statistics/window";
import { DataBar } from "./data-bar";
import { PlaystylePanel } from "./playstyle-panel";
import { StatisticsToolbar } from "./statistics-toolbar";
import { TeammatesPanel } from "./teammates-panel";

/** Self-improvement view over every stored game of the chosen queue and window. */
export function StatisticsTab() {
	const { puuid, basePath, version } = useSummonerContext();
	const [queue, setQueue] = useState<StatsQueue>("solo");
	const [range, setRange] = useState<StatsRange>("season");
	const { data, isLoading, isError } = useStatistics(puuid, queue, range);

	return (
		<TooltipProvider delayDuration={150}>
			<div className="space-y-4">
				<StatisticsToolbar queue={queue} range={range} onQueue={setQueue} onRange={setRange} />
				{isLoading ? (
					<>
						<Skeleton className="h-11" />
						<Skeleton className="h-64" />
						<Skeleton className="h-48" />
					</>
				) : isError || !data ? (
					<Panel>
						<EmptyState title="Statistics unavailable" description="Try again in a moment." />
					</Panel>
				) : (
					<>
						<DataBar coverage={data.coverage} queue={queue} />
						<PlaystylePanel playstyle={data.playstyle} analysed={data.coverage.analysed} />
						<TeammatesPanel teammates={data.teammates} basePath={basePath} version={version} />
					</>
				)}
			</div>
		</TooltipProvider>
	);
}
