"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";
import { RankEmblem } from "@/components/ui/rank-emblem";
import { Skeleton } from "@/components/ui/skeleton";
import { useChampionPlayers } from "@/hooks/useBuilds";
import { winRate } from "@/lib/builds/matchups";
import { DEFAULT_PLATFORM, PLATFORM_LIST, PLATFORMS, type Platform } from "@/lib/game/platforms";
import { formatRankLabel } from "@/lib/game/rank-calculator";
import { toSummonerSlug } from "@/lib/game/riot-id";
import { readPlatformPreference, subscribePlatformPreference } from "@/lib/home/platform-preference";
import { cn } from "@/lib/utils";
import { type ChampionPlayer } from "@/lib/validators/builds";
import { SEGMENT, segmentButton } from "../segment";
import { WinRate } from "../win-rate";
import { UNAVAILABLE } from "./champion-list-panel";

const PLACE_COLORS = ["text-gold", "text-slate-400 dark:text-slate-300", "text-orange-400"];
const DIVISIONS = ["I", "II", "III", "IV"];

const profileHref = (player: ChampionPlayer) => `/summoner/${toSummonerSlug(player.gameName, player.tagLine)}`;

function rankText({ tier, division, lp }: ChampionPlayer): string {
	if (!tier) return "Unranked";
	return [formatRankLabel(tier, DIVISIONS[(division ?? 1) - 1] ?? ""), lp !== null && `${lp} LP`].filter(Boolean).join(" · ");
}

function Rank({ player, size }: { player: ChampionPlayer; size: number }) {
	return (
		<span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground" title={rankText(player)}>
			<RankEmblem tier={player.tier} size={size} />
			<span className="max-sm:hidden">{rankText(player)}</span>
		</span>
	);
}

function Name({ player }: { player: ChampionPlayer }) {
	return (
		<span className="min-w-0 leading-tight">
			<span className="block truncate text-sm font-semibold text-foreground">{player.gameName}</span>
			<span className="block truncate text-3xs text-muted-foreground">#{player.tagLine}</span>
		</span>
	);
}

/** The ten players with the most games on a champion, per server. */
export function ChampionPlayers({ slug, championName }: { slug: string; championName: string }) {
	const preferred = useSyncExternalStore(subscribePlatformPreference, readPlatformPreference, () => DEFAULT_PLATFORM);
	const [picked, setPicked] = useState<Platform | null>(null);
	const platform = picked ?? preferred;
	const { data, isError } = useChampionPlayers(slug, platform);
	const rows = data?.rows;

	return (
		<section>
			<div className="mb-3 flex items-center justify-between gap-3">
				<h2 className="text-base font-semibold text-foreground">Most {championName} games</h2>
				<div className={SEGMENT} role="group" aria-label="Server">
					{PLATFORM_LIST.map((p) => (
						<button key={p} type="button" onClick={() => setPicked(p)} aria-pressed={p === platform} className={segmentButton(p === platform)}>
							{PLATFORMS[p].label}
						</button>
					))}
				</div>
			</div>
			{isError && !rows ? (
				<Panel>
					<EmptyState title="Unavailable right now" description={UNAVAILABLE} />
				</Panel>
			) : !rows ? (
				<div className="space-y-3">
					<Skeleton className="h-60 md:h-21" />
					<Skeleton className="h-84 md:h-48" />
				</div>
			) : rows.length === 0 ? (
				<Panel>
					<EmptyState title={`No ${championName} players on ${PLATFORMS[platform].label} yet`} />
				</Panel>
			) : (
				<div key={platform} className="space-y-3 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200">
					<div className="grid gap-3 md:grid-cols-3">
						{rows.slice(0, 3).map((player, i) => (
							<Link key={player.rank} href={profileHref(player)} prefetch={false} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-lg border bg-card p-3 transition-colors hover:border-primary/50">
								<span className={cn("text-xl font-bold tabular-nums", PLACE_COLORS[i])}>{player.rank}</span>
								<Name player={player} />
								<Rank player={player} size={26} />
								<span className="col-start-2 col-end-4 text-xs tabular-nums text-muted-foreground">
									<span className="font-semibold text-foreground">{player.play.toLocaleString("en-US")}</span> games · <WinRate value={winRate(player)} />
								</span>
							</Link>
						))}
					</div>
					{rows.length > 3 && (
						<Panel className="grid py-1 md:grid-cols-2">
							{rows.slice(3).map((player) => (
								<Link key={player.rank} href={profileHref(player)} prefetch={false} className="flex items-center gap-3 px-4 py-2 transition-colors hover:bg-accent/40">
									<span className="w-5 shrink-0 text-center text-sm font-bold tabular-nums text-muted-foreground">{player.rank}</span>
									<span className="min-w-0 flex-1">
										<Name player={player} />
									</span>
									<Rank player={player} size={22} />
									<span className="shrink-0 text-right text-xs font-semibold tabular-nums text-foreground sm:w-20">{player.play.toLocaleString("en-US")} games</span>
									<WinRate value={winRate(player)} className="w-12 shrink-0 text-right text-xs" />
								</Link>
							))}
						</Panel>
					)}
				</div>
			)}
		</section>
	);
}
