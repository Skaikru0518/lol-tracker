import Link from "next/link";
import { RankEmblem } from "@/components/ui/rank-emblem";
import { getSummonerIcon, RANK_COLORS } from "@/lib/game/icon-helpers";
import { toSummonerSlug } from "@/lib/game/riot-id";
import { cn } from "@/lib/utils";
import { type LadderRow as Row } from "@/lib/validators/ladder";

const DEFAULT_ICON = 29;

/** One ladder player; without a stored Riot ID the row shows a placeholder and does not link. */
export function LadderRow({ row, version, compact = false }: { row: Row; version: string; compact?: boolean }) {
	const named = row.gameName !== null && row.tagLine !== null;
	const body = (
		<>
			<span className={cn("w-7 shrink-0 text-center text-sm font-bold tabular-nums", row.position <= 3 ? "text-gold" : "text-muted-foreground")}>{row.position}</span>
			<img src={getSummonerIcon(version, row.profileIconId ?? DEFAULT_ICON)} alt="" width={36} height={36} className="size-9 shrink-0 rounded-lg" />
			<div className="min-w-0 flex-1 leading-tight">
				<p className={cn("truncate text-sm font-semibold", named ? "text-foreground" : "italic text-muted-foreground")}>{named ? row.gameName : "Name loading…"}</p>
				<p className="truncate text-3xs text-muted-foreground">
					{named && `#${row.tagLine}`}
					{!compact && (
						<span className="sm:hidden">
							{named && " · "}
							{row.wins}W {row.losses}L
						</span>
					)}
				</p>
			</div>
			<span className="flex shrink-0 items-center gap-1.5">
				<RankEmblem tier={row.tier} size={compact ? 22 : 26} />
				<span className="text-sm font-bold tabular-nums" style={{ color: RANK_COLORS[row.tier] }}>
					{row.leaguePoints} LP
				</span>
			</span>
			{!compact && (
				<span className="hidden w-24 shrink-0 text-right text-xs text-muted-foreground tabular-nums sm:inline">
					{row.wins}W {row.losses}L
				</span>
			)}
			<span
				className={cn(
					"w-12 shrink-0 rounded px-1.5 py-0.5 text-center text-xs font-semibold tabular-nums",
					row.winRate >= 55 ? "bg-primary/25 text-primary" : "bg-muted/60 text-muted-foreground",
				)}
			>
				{row.winRate}%
			</span>
		</>
	);
	const className = "flex items-center gap-2.5 px-3 py-2 sm:gap-3 sm:px-4";
	return named ? (
		<Link href={`/summoner/${toSummonerSlug(row.gameName!, row.tagLine!)}`} className={cn(className, "transition-colors hover:bg-accent/40")}>
			{body}
		</Link>
	) : (
		<div className={className}>{body}</div>
	);
}
