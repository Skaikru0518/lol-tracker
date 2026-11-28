"use client";

import { useCallback, useMemo, useState } from "react";
import { Panel } from "@/components/ui/panel";
import { EmptyState } from "@/components/ui/empty-state";
import { RankEmblem } from "@/components/ui/rank-emblem";
import { Skeleton } from "@/components/ui/skeleton";
import { useChampions } from "@/hooks/useChampions";
import { useDDragonVersion } from "@/hooks/useDDragonVersion";
import { useLadder } from "@/hooks/useLadder";
import { type Platform } from "@/lib/game/platforms";
import { roleShares } from "@/lib/ladder/roles";
import { type Role } from "@/lib/performance/roles";
import { cn } from "@/lib/utils";
import { LadderTableRow, TABLE_COLUMNS } from "./ladder-table-row";
import { PodiumCard } from "./podium-card";
import { RoleFilter } from "./role-filter";
import { ServerTabs } from "./server-tabs";
import { UpdateCountdown } from "./update-countdown";

function Cutoff({ label, tier, lp }: { label: string; tier: string; lp: number | null }) {
	return (
		<div className="flex items-center justify-between rounded-lg border bg-card px-4 py-2.5">
			<span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
			<span className="flex items-center gap-1.5 text-lg font-bold tabular-nums text-foreground">
				<RankEmblem tier={tier} size={24} />
				{lp ?? "—"} <span className="text-xs font-normal text-muted-foreground">LP</span>
			</span>
		</div>
	);
}

/** The platform's top 100: cut-offs, a role filter, the top three as cards, then the table. */
export function LadderPage({ platform }: { platform: Platform }) {
	const { data: version } = useDDragonVersion();
	const { data: champions } = useChampions();
	const { data, isLoading, isError, refetch } = useLadder(platform);
	const [role, setRole] = useState<Role | null>(null);
	const rows = useMemo(() => (data?.rows ?? []).filter((r) => role === null || r.role === role), [data, role]);
	const shares = useMemo(() => roleShares(data?.rows ?? []), [data]);
	const refresh = useCallback(() => void refetch(), [refetch]);
	const [podium, table] = [rows.slice(0, 3), rows.slice(3)];

	return (
		<div className="mx-auto max-w-6xl space-y-4 px-4 py-6">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h1 className="text-xl font-bold text-foreground">Leaderboard</h1>
					<UpdateCountdown nextUpdateAt={data?.nextUpdateAt ?? null} onDue={refresh} />
				</div>
				<RoleFilter value={role} onChange={setRole} shares={shares} />
			</div>
			<Panel className="overflow-hidden">
				<ServerTabs value={platform} hrefFor={(p) => `/leaderboard/${p}`} />
			</Panel>
			{data && (
				<div className="grid gap-3 sm:grid-cols-2">
					<Cutoff label="Challenger cut-off" tier="CHALLENGER" lp={data.cutoffs.challenger} />
					<Cutoff label="Grandmaster cut-off" tier="GRANDMASTER" lp={data.cutoffs.grandmaster} />
				</div>
			)}
			{isLoading || !version ? (
				<div className="space-y-3">
					<div className="grid gap-3 md:grid-cols-3">
						{Array.from({ length: 3 }, (_, i) => (
							<Skeleton key={i} className="h-44" />
						))}
					</div>
					<Skeleton className="h-96" />
				</div>
			) : isError || !data ? (
				<Panel>
					<EmptyState title="Leaderboard unavailable" description="Try again in a moment." />
				</Panel>
			) : rows.length === 0 ? (
				<Panel>
					<EmptyState title="No players in this role" description="Roles fill in overnight with the daily ladder update." />
				</Panel>
			) : (
				<>
					<div className="grid gap-3 md:grid-cols-3">
						{podium.map((row, i) => (
							<PodiumCard key={row.puuid} row={row} place={i} champions={champions} version={version} />
						))}
					</div>
					{table.length > 0 && (
						<Panel className="overflow-hidden">
							<div className={cn(TABLE_COLUMNS, "border-b px-3 py-2 text-3xs font-semibold uppercase tracking-wide text-muted-foreground sm:px-4")}>
								<span />
								<span>Player</span>
								<span className="hidden text-center md:block">Role</span>
								<span>Rank</span>
								<span className="hidden md:block">Winrate</span>
								<span className="text-center md:hidden">WR</span>
								<span className="hidden text-center md:block">Games</span>
								<span className="hidden md:block">Recent champs</span>
							</div>
							<div className="divide-y divide-border/50">
								{table.map((row) => (
									<LadderTableRow key={row.puuid} row={row} champions={champions} version={version} />
								))}
							</div>
						</Panel>
					)}
				</>
			)}
		</div>
	);
}
