"use client";

import { useEffect, useRef } from "react";
import { Loader2, Search } from "lucide-react";
import { useDDragonVersion } from "@/hooks/useDDragonVersion";
import { recentSearchRank } from "@/lib/home/format";
import { getChampionIcon, getSummonerIcon, RANK_COLORS } from "@/lib/game/icon-helpers";
import { suggestionStatus } from "@/lib/summoner/search/search-results";
import { cn } from "@/lib/utils";
import { MarqueeText } from "@/components/widget/widget-motion";
import { PLATFORMS, type Platform } from "@/lib/game/platforms";
import { type RecentSearch } from "@/lib/validators/recent-searches";

const HEADING = "px-3 pt-1.5 pb-0.5 text-3xs font-semibold uppercase tracking-wide text-muted-foreground";

/** Id of a dropdown row, for the input's `aria-activedescendant`. */
export const optionId = (listId: string, index: number) => `${listId}-${index}`;

/** Dropdown of champions and stored summoners matching the typed text, a "Searching…" row while waiting, and a Riot lookup row for an unknown full Riot ID. Rows are counted champions first, then summoners, then the lookup. */
export function SearchSuggestions({
	listId,
	active,
	lookup,
	results,
	pending,
	stale,
	isError,
	champions,
	onPickChampion,
	onPick,
}: {
	listId: string;
	active: number;
	lookup: { gameName: string; tagLine: string } | null;
	results: RecentSearch[];
	pending: boolean;
	stale: boolean;
	isError: boolean;
	champions: { name: string; id: string }[];
	onPickChampion: (name: string) => void;
	onPick: (gameName: string, tagLine: string, platform?: Platform) => void;
}) {
	const { data: version } = useDDragonVersion();
	const status = suggestionStatus({ pending, isError, resultCount: results.length, hasLookup: !!lookup });

	const list = useRef<HTMLUListElement>(null);
	useEffect(() => {
		list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
	}, [active]);
	const option = (index: number) => ({ id: optionId(listId, index), role: "option", "aria-selected": active === index });
	const row = (index: number) => cn("flex w-full items-center gap-2.5 px-3 py-1.5 text-left transition-colors hover:bg-accent/50", active === index && "bg-accent/50");

	return (
		<ul ref={list} id={listId} role="listbox" className="max-h-80 overflow-y-auto py-1" onMouseDown={(e) => e.preventDefault()}>
			{champions.length > 0 && (
				<>
					<li role="presentation" className={HEADING}>
						Champions
					</li>
					{champions.map((c, i) => (
						<li key={c.id} {...option(i)}>
							<button type="button" tabIndex={-1} onClick={() => onPickChampion(c.name)} className={row(i)}>
								{version ? <img src={getChampionIcon(version, c.id)} alt="" width={24} height={24} className="size-6 rounded" /> : <span className="size-6 rounded bg-muted" />}
								<span className="flex-1 text-sm text-foreground">{c.name}</span>
								<span className="text-xs text-muted-foreground">Builds</span>
							</button>
						</li>
					))}
					<li role="presentation" className={HEADING}>
						Summoners
					</li>
				</>
			)}
			{pending && (
				<li className="flex items-center gap-2 px-3 py-1.5 text-xs text-muted-foreground">
					<Loader2 className="size-3.5 animate-spin" />
					Searching…
				</li>
			)}
			{results.map((r, i) => (
				<li key={r.puuid} {...option(champions.length + i)} className={cn(stale && "pointer-events-none opacity-60")}>
					<button type="button" tabIndex={-1} onClick={() => onPick(r.gameName, r.tagLine, r.platform)} className={row(champions.length + i)}>
						{version && r.profileIconId !== null ? (
							<img src={getSummonerIcon(version, r.profileIconId)} alt="" width={24} height={24} className="size-6 rounded" />
						) : (
							<span className="size-6 rounded bg-muted" />
						)}
						{/* MarqueeText measures its outer span, so that span must be a shrinkable flex item */}
						<span className="flex min-w-0 flex-1 text-sm text-foreground [&>span]:min-w-0 [&>span]:overflow-hidden">
							<MarqueeText animate>
								{r.gameName}
								<span className="text-muted-foreground">#{r.tagLine}</span>
							</MarqueeText>
						</span>
						<span className="shrink-0 text-3xs font-semibold text-muted-foreground">{PLATFORMS[r.platform].label}</span>
						<span className="shrink-0 whitespace-nowrap text-xs" style={{ color: r.soloTier ? RANK_COLORS[r.soloTier] : undefined }}>
							{recentSearchRank(r)}
						</span>
					</button>
				</li>
			))}
			{lookup && (
				<li {...option(champions.length + results.length)}>
					<button type="button" tabIndex={-1} onClick={() => onPick(lookup.gameName, lookup.tagLine)} className={cn(row(champions.length + results.length), "text-sm text-primary")}>
						<Search className="size-4" />
						Look up {lookup.gameName}#{lookup.tagLine}
					</button>
				</li>
			)}
			{status === "error" && <li className="px-3 py-1.5 text-xs text-loss">Search is unavailable right now. Type the full Name#TAG and press Search.</li>}
			{status === "empty" && <li className="px-3 py-1.5 text-xs text-muted-foreground">No stored summoner matches. Type the full Name#TAG.</li>}
		</ul>
	);
}
