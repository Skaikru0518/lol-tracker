"use client";

import Link from "next/link";
import { CategoryBars } from "@/components/shared/performance/category-bars";
import { RadarChart } from "@/components/shared/performance/radar-chart";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { Skeleton } from "@/components/ui/skeleton";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useRecentPerformance } from "@/hooks/usePerformance";
import { type CategoryId } from "@/lib/performance/weights";
import { ChampionSplashCards } from "./champion-splash-cards";
import { SummaryHeadline } from "./summary-headline";

/** Score, win rate and top champions on top; the category radar and bars below, styled like the Statistics Playstyle. */
export function RecentPerformancePanel({ puuid, basePath, newestMatchId }: { puuid: string; basePath: string; newestMatchId?: string }) {
	const { data: summary, isLoading } = useRecentPerformance(puuid, newestMatchId);

	if (isLoading) return <Skeleton className="h-64" />;
	if (!summary || summary.games === 0) return null;
	const categories = [...summary.categories].sort((a, b) => b.score - a.score);

	return (
		<Panel className="relative isolate">
			<div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(35%_90%_at_50%_60%,color-mix(in_oklab,var(--primary)_14%,transparent),transparent_70%)]" />
			<PanelHeader
				title={`Last ${summary.games} ranked games`}
				actions={
					<Link href={`${basePath}/statistics`} className="text-xs font-medium text-primary hover:underline">
						Full statistics &rarr;
					</Link>
				}
			/>
			<PanelBody className="space-y-4">
				<div className="flex flex-wrap items-center gap-x-6 gap-y-4">
					<SummaryHeadline summary={summary} />
					<ChampionSplashCards champions={summary.champions} />
				</div>
				{summary.score && categories.length > 0 && (
					<TooltipProvider delayDuration={150}>
						<div className="grid items-center gap-6 border-t pt-4 md:grid-cols-[auto_1fr]">
							<div className="justify-self-center">
								<RadarChart scores={Object.fromEntries(categories.map((c) => [c.id, c.score])) as Record<CategoryId, number>} />
							</div>
							<CategoryBars categories={categories} />
						</div>
					</TooltipProvider>
				)}
			</PanelBody>
		</Panel>
	);
}
