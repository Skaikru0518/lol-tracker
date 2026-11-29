import Link from "next/link";
import { RankEmblem } from "@/components/ui/rank-emblem";
import { type Champion } from "@/lib/game/icon-helpers";
import { toSummonerSlug } from "@/lib/game/riot-id";
import { cn } from "@/lib/utils";
import { type LadderRow } from "@/lib/validators/ladder";
import { playerName, RecentChamps, RoleBadge, WinrateBar } from "./ladder-bits";

export const TABLE_COLUMNS = "grid grid-cols-[2rem_minmax(0,1fr)_5.5rem_3.5rem] items-center gap-3 md:grid-cols-[2rem_minmax(0,1fr)_3rem_6.5rem_minmax(0,12rem)_3.5rem_7rem]";

/** A row of the leaderboard table; role, games and champions show from md up. */
export function LadderTableRow({ row, champions, version }: { row: LadderRow; champions?: Record<number, Champion>; version: string }) {
	const named = row.gameName !== null && row.tagLine !== null;
	const body = (
		<>
			<span className="text-center text-sm font-bold tabular-nums text-muted-foreground">{row.position}</span>
			<div className="min-w-0 leading-tight">
				<p className={cn("truncate text-sm font-semibold", named ? "text-foreground" : "italic text-muted-foreground")}>{playerName(row)}</p>
				{named && <p className="truncate text-3xs text-muted-foreground">#{row.tagLine}</p>}
				<p className="text-3xs tabular-nums text-muted-foreground md:hidden">
					{row.wins}W {row.losses}L
				</p>
			</div>
			<span className="hidden justify-center md:flex">
				<RoleBadge row={row} />
			</span>
			<span className="flex items-center gap-1.5">
				<RankEmblem tier={row.tier} size={22} />
				<span className="text-sm font-bold tabular-nums text-foreground">
					{row.leaguePoints} <span className="text-3xs font-normal text-muted-foreground">LP</span>
				</span>
			</span>
			<WinrateBar row={row} className="hidden md:flex" />
			<span className={cn("text-center text-xs font-semibold tabular-nums md:hidden", row.winRate >= 55 ? "text-primary" : "text-muted-foreground")}>{row.winRate}%</span>
			<span className="hidden text-center text-xs tabular-nums text-muted-foreground md:block">{row.wins + row.losses}</span>
			<span className="hidden md:flex">
				<RecentChamps ids={row.championIds} champions={champions} version={version} />
			</span>
		</>
	);
	const className = cn(TABLE_COLUMNS, "px-3 py-2 sm:px-4");
	return named ? (
		<Link href={`/summoner/${toSummonerSlug(row.gameName!, row.tagLine!)}`} prefetch={false} className={cn(className, "transition-colors hover:bg-accent/40")}>
			{body}
		</Link>
	) : (
		<div className={className}>{body}</div>
	);
}
