"use client";

import { useCallback, useMemo, useState } from "react";
import { Panel } from "@/components/ui/panel";
import { HeroBanner } from "@/components/ui/hero-banner";
import { EmptyState } from "@/components/ui/empty-state";
import { RankEmblem } from "@/components/ui/rank-emblem";
import { Skeleton } from "@/components/ui/skeleton";
import { useChampions } from "@/hooks/useChampions";
import { useDDragonVersion } from "@/hooks/useDDragonVersion";
import { useLadder } from "@/hooks/useLadder";
import { type Platform } from "@/lib/game/platforms";
import { getChampionSplash } from "@/lib/game/icon-helpers";
import { roleShares } from "@/lib/ladder/roles";
import { type Role } from "@/lib/performance/roles";
import { cn } from "@/lib/utils";
import { LadderTableRow, TABLE_COLUMNS } from "./ladder-table-row";
import { PodiumCard } from "./podium-card";
import { RoleFilter } from "./role-filter";
import { ServerSwitch } from "./server-switch";
import { UpdateCountdown } from "./update-countdown";

const FALLBACK_SPLASH = "Jinx";
// Shares mislead while the nightly pass is still filling roles in
const MIN_KNOWN_ROLES = 0.5;

function Cutoff({ label, tier, lp }: { label: string; tier: string; lp: number | null }) {
	return (
		<span className="flex items-center gap-1.5 text-xs text-muted-foreground">
			<RankEmblem tier={tier} size={20} />
			{label}
			<span className="text-sm font-bold tabular-nums text-foreground">{lp ?? "—"}</span> LP
		</span>
	);
}

/** Lowest LP still in Challenger and Grandmaster, from the daily cut-off run. */
function Cutoffs({ challenger, grandmaster }: { challenger: number | null; grandmaster: number | null }) {
	return (
		<div className="flex w-full flex-col gap-1 rounded-lg border bg-card/80 px-3 py-2 backdrop-blur-sm sm:w-auto sm:flex-row sm:items-center sm:gap-4">
			<span className="text-3xs font-semibold uppercase tracking-wide text-muted-foreground">Cut-off</span>
			<div className="flex items-center gap-4">
				<Cutoff label="Challenger" tier="CHALLENGER" lp={challenger} />
				<Cutoff label="Grandmaster" tier="GRANDMASTER" lp={grandmaster} />
			</div>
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
	const shares = useMemo(() => {
		const all = data?.rows ?? [];
		return all.length > 0 && all.filter((r) => r.role).length / all.length >= MIN_KNOWN_ROLES ? roleShares(all) : null;
	}, [data]);
	const refresh = useCallback(() => void refetch(), [refetch]);
	const [podium, table] = [rows.slice(0, 3), rows.slice(3)];
	// The #1 player's most played recent champion sets the backdrop, so it changes per server and per day
	const leaderChampion = data?.rows[0]?.championIds[0];
	const splash = (leaderChampion !== undefined && champions?.[leaderChampion]?.id) || FALLBACK_SPLASH;

	return (
		<>
			<HeroBanner splashUrl={getChampionSplash(splash)} objectPosition="center 20%" className="border-b">
				<div className="mx-auto max-w-6xl space-y-4 px-4 pt-6 pb-8">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div>
							<h1 className="text-xl font-bold text-foreground">Leaderboard</h1>
							<UpdateCountdown nextUpdateAt={data?.nextUpdateAt ?? null} onDue={refresh} />
						</div>
						<ServerSwitch value={platform} />
					</div>
					<div className="flex flex-wrap items-center justify-between gap-3">
						<RoleFilter value={role} onChange={setRole} shares={shares} />
						{data && <Cutoffs challenger={data.cutoffs.challenger} grandmaster={data.cutoffs.grandmaster} />}
					</div>
					{isLoading || !version ? (
						<div className="grid gap-3 md:grid-cols-3">
							{Array.from({ length: 3 }, (_, i) => (
								<Skeleton key={i} className="h-32" />
							))}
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
						<div className="grid gap-3 md:grid-cols-3">
							{podium.map((row, i) => (
								<PodiumCard key={row.puuid} row={row} place={i} champions={champions} version={version} />
							))}
						</div>
					)}
				</div>
			</HeroBanner>
			<div className="mx-auto max-w-6xl px-4 py-6">
				{isLoading ? (
					<Skeleton className="h-96" />
				) : (
					version &&
					table.length > 0 && (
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
					)
				)}
			</div>
		</>
	);
}
