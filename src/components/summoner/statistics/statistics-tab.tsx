"use client";

import { useState } from "react";
import { useSummonerContext } from "@/components/summoner/shell/summoner-provider";
import { Panel } from "@/components/ui/panel";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useStatistics } from "@/hooks/useStatistics";
import { type StatsQueue, type StatsRange } from "@/lib/statistics/window";
import { SHOW_CLIMB_READINESS, SHOW_SKILL_ESTIMATES } from "@/lib/shared/features";
import { DataBar } from "./data-bar";
import { LengthCard } from "./length-card";
import { PlaystylePanel } from "./playstyle-panel";
import { RankCheckSection } from "./rank-check/rank-check-section";
import { ReadinessPanel } from "./rank-check/readiness-panel";
import { RoleCard } from "./role-card";
import { SideCard } from "./side-card";
import { StatisticsToolbar } from "./statistics-toolbar";
import { TeammatesPanel } from "./teammates-panel";
import { TiltCard } from "./tilt-card";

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
						{SHOW_CLIMB_READINESS && data.readiness && <ReadinessPanel readiness={data.readiness} version={version} />}
						{SHOW_SKILL_ESTIMATES && data.rank && <RankCheckSection rank={data.rank} puuid={puuid} />}
						<section className="space-y-3">
							<h2 className="text-base font-semibold">Patterns</h2>
							{data.patterns ? (
								<div className="grid gap-4 lg:grid-cols-2">
									<RoleCard patterns={data.patterns} version={version} />
									<LengthCard patterns={data.patterns} />
									<TiltCard patterns={data.patterns} />
									<SideCard patterns={data.patterns} />
								</div>
							) : (
								<Panel>
									<EmptyState title="Not enough games yet" description="Patterns need 10+ games in this window." />
								</Panel>
							)}
						</section>
					</>
				)}
			</div>
		</TooltipProvider>
	);
}
