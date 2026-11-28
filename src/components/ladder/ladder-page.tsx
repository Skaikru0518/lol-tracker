"use client";

import { Fragment, useMemo } from "react";
import { Panel } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useDDragonVersion } from "@/hooks/useDDragonVersion";
import { useLadderPages } from "@/hooks/useLadder";
import { type Platform } from "@/lib/game/platforms";
import { formatRankLabel } from "@/lib/game/rank-calculator";
import { mergeLadderPages } from "@/lib/ladder/merge";
import { timeAgo } from "@/lib/shared/format";
import { LadderRow } from "./ladder-row";
import { ServerTabs } from "./server-tabs";

/** The platform's Solo/Duo ladder, 50 at a time, Challenger into Grandmaster into Master. */
export function LadderPage({ platform }: { platform: Platform }) {
	const { data: version } = useDDragonVersion();
	const { data, isLoading, isError, hasNextPage, fetchNextPage, isFetchingNextPage } = useLadderPages(platform);
	const rows = useMemo(() => mergeLadderPages(data?.pages.map((p) => p.rows) ?? []), [data]);
	const updatedAt = data?.pages[0]?.updatedAt;

	return (
		<div className="mx-auto max-w-4xl space-y-3 px-4 py-6">
			<div className="flex items-baseline justify-between gap-3">
				<h1 className="text-xl font-bold text-foreground">SoloQ Leaderboard</h1>
				{updatedAt && <span className="text-xs text-muted-foreground">Updated {timeAgo(updatedAt)}</span>}
			</div>
			<Panel className="overflow-hidden">
				<ServerTabs value={platform} hrefFor={(p) => `/leaderboard/${p}`} />
				{isLoading || !version ? (
					<div className="space-y-2 p-3">
						{Array.from({ length: 10 }, (_, i) => (
							<Skeleton key={i} className="h-12" />
						))}
					</div>
				) : isError || rows.length === 0 ? (
					<EmptyState title="Leaderboard unavailable" description="Try again in a moment." />
				) : (
					<div className="divide-y divide-border/50">
						{rows.map((row, i) => (
							<Fragment key={row.puuid}>
								{rows[i - 1]?.tier !== row.tier && (
									<p className="bg-muted/30 px-4 py-1.5 text-3xs font-semibold uppercase tracking-wide text-muted-foreground">{formatRankLabel(row.tier, "")}</p>
								)}
								<LadderRow row={row} version={version} />
							</Fragment>
						))}
					</div>
				)}
			</Panel>
			{hasNextPage && (
				<Button variant="outline" className="w-full" disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>
					{isFetchingNextPage ? "Loading…" : "Load more"}
				</Button>
			)}
		</div>
	);
}
