import Link from "next/link";
import { cn } from "@/lib/utils";
import { ChampionIcon } from "@/components/ui/champion-icon";
import { ItemSlots } from "@/components/ui/item-slots";
import { RankEmblem } from "@/components/ui/rank-emblem";
import { Skeleton } from "@/components/ui/skeleton";
import { formatThousands } from "@/lib/shared/format";
import { formatRankLabel } from "@/lib/game/rank-calculator";
import { toSummonerSlug } from "@/lib/game/riot-id";
import { participantItems, runeIcons, type RuneMaps } from "@/lib/summoner/matches/match-row";
import { BadgeStack } from "./badge-stack";
import { remSize } from "@/lib/ui/size";
import { type Participant } from "@/lib/validators/match";
import { type RankedEntry } from "@/lib/validators/ranked";

/** One player on one side of the scoreboard; the red side is mirrored. */
export function ScoreboardRow({
	participant,
	side,
	version,
	highlighted,
	rank,
	ranksLoading = false,
	runeData,
	itemNames,
	badgeIds = [],
}: {
	participant: Participant | null;
	side: "blue" | "red";
	version: string;
	highlighted: boolean;
	rank?: RankedEntry;
	ranksLoading?: boolean;
	runeData?: RuneMaps;
	itemNames?: Map<number, string>;
	badgeIds?: string[];
}) {
	if (!participant) return <div className="h-13" />;
	const p = participant;

	return (
		<div className={cn("flex h-13 items-center gap-2 px-2", side === "red" && "@[44rem]/scoreboard:flex-row-reverse", highlighted && "bg-gold/10")}>
			{ranksLoading ? (
				<Skeleton className="size-5 shrink-0 rounded-full @max-sm:hidden" />
			) : (
				<span title={rank ? `${formatRankLabel(rank.tier, rank.rank)} · ${rank.leaguePoints} LP` : "Unranked"} className="shrink-0 @max-sm:hidden">
					<RankEmblem tier={rank?.tier} size={20} />
				</span>
			)}
			<ChampionIcon version={version} championName={p.championName} size={28} level={p.champLevel} />
			<div className="flex shrink-0 flex-col gap-0.5">
				{runeIcons(p, runeData).map((src, i) =>
					src ? (
						<img key={i} src={src} alt="" width={13} height={13} style={{ width: remSize(13), height: remSize(13) }} className={cn("rounded-full", i === 0 && "bg-black/40")} />
					) : (
						<span key={i} className="rounded-full bg-muted" style={{ width: remSize(13), height: remSize(13) }} />
					),
				)}
			</div>
			<div className={cn("w-24 min-w-0 leading-tight @max-sm:flex-1 @sm:w-28", side === "red" && "@[44rem]/scoreboard:text-right")}>
				<Link
					prefetch={false}
					href={`/summoner/${toSummonerSlug(p.riotIdGameName, p.riotIdTagline)}`}
					onClick={(e) => e.stopPropagation()}
					className={cn("block truncate text-xs font-semibold hover:text-primary", highlighted ? "text-gold" : "text-foreground")}
				>
					{p.riotIdGameName}
				</Link>
				<div className="block truncate text-3xs text-muted-foreground">
					{ranksLoading ? <Skeleton className="mt-0.5 h-2.5 w-14" /> : rank ? formatRankLabel(rank.tier, rank.rank) : "Unranked"}
				</div>
			</div>
			<div className="w-20 shrink-0 whitespace-nowrap text-center leading-tight @max-sm:order-last @sm:w-24">
				<p className="text-xs font-semibold text-foreground">
					{p.kills}/{p.deaths}/{p.assists}
				</p>
				<p className="text-3xs text-muted-foreground">
					{p.totalMinionsKilled + p.neutralMinionsKilled} CS · {formatThousands(p.goldEarned)}
				</p>
			</div>
			<ItemSlots version={version} items={participantItems(p)} size={17} itemNames={itemNames} className="grid shrink-0 grid-cols-4 @sm:flex" />
			<BadgeStack badgeIds={badgeIds} side={side} className="hidden @[34rem]:flex" />
		</div>
	);
}
