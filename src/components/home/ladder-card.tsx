"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { LadderRow } from "@/components/ladder/ladder-row";
import { ServerTabs } from "@/components/ladder/server-tabs";
import { useDDragonVersion } from "@/hooks/useDDragonVersion";
import { useLadderTop } from "@/hooks/useLadder";
import { readPlatformPreference, subscribePlatformPreference } from "@/lib/home/platform-preference";
import { DEFAULT_PLATFORM, type Platform } from "@/lib/game/platforms";

/** Top 5 of the SoloQ ladder with a server switch, linking to the full leaderboard. */
export function LadderCard() {
	const preferred = useSyncExternalStore(subscribePlatformPreference, readPlatformPreference, () => DEFAULT_PLATFORM);
	const [picked, setPicked] = useState<Platform | null>(null);
	const platform = picked ?? preferred;
	const { data: version } = useDDragonVersion();
	const { data, isLoading, isError } = useLadderTop(platform);

	return (
		<Panel className="overflow-hidden">
			<PanelHeader
				title="SoloQ Leaderboard"
				actions={
					<Link href={`/leaderboard/${platform}`} className="text-xs font-medium text-primary hover:underline">
						Full leaderboard &rarr;
					</Link>
				}
			/>
			<ServerTabs value={platform} onChange={setPicked} />
			{isLoading || !version ? (
				<div className="space-y-2 p-3">
					{Array.from({ length: 5 }, (_, i) => (
						<Skeleton key={i} className="h-11" />
					))}
				</div>
			) : isError || !data || data.rows.length === 0 ? (
				<EmptyState title="Leaderboard unavailable" description="Try again in a moment." />
			) : (
				<div className="divide-y divide-border/50">
					{data.rows.map((row) => (
						<LadderRow key={row.puuid} row={row} version={version} compact />
					))}
				</div>
			)}
		</Panel>
	);
}
