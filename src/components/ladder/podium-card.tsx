import Link from "next/link";
import { RankEmblem } from "@/components/ui/rank-emblem";
import { RANK_COLORS, type Champion } from "@/lib/game/icon-helpers";
import { toSummonerSlug } from "@/lib/game/riot-id";
import { cn } from "@/lib/utils";
import { type LadderRow } from "@/lib/validators/ladder";
import { playerName, RecentChamps, RoleBadge } from "./ladder-bits";

const PLACE_COLORS = ["text-gold", "text-foreground", "text-orange-400"];

/** One of the top three, as a card. */
export function PodiumCard({ row, place, champions, version }: { row: LadderRow; place: number; champions?: Record<number, Champion>; version: string }) {
	const named = row.gameName !== null && row.tagLine !== null;
	const body = (
		<>
			<div className="flex items-start justify-between gap-2">
				<span className={cn("text-2xl font-bold tabular-nums", PLACE_COLORS[place] ?? "text-foreground")}>{row.position}</span>
				<div className="min-w-0 flex-1 text-center leading-tight">
					<p className={cn("truncate font-semibold", named ? "text-foreground" : "italic text-muted-foreground")}>{playerName(row)}</p>
					{named && <p className="truncate text-3xs text-muted-foreground">#{row.tagLine}</p>}
				</div>
				<RoleBadge row={row} />
			</div>
			<div className="flex items-center justify-center gap-2">
				<RankEmblem tier={row.tier} size={34} />
				<span className="text-3xl font-bold tabular-nums" style={{ color: RANK_COLORS[row.tier] }}>
					{row.leaguePoints} LP
				</span>
			</div>
			<p className="text-center text-xs tabular-nums text-muted-foreground">
				{row.wins}W – {row.losses}L ({row.winRate}%)
			</p>
			<div className="flex items-end justify-between">
				<span className="leading-tight">
					<span className="block text-sm font-semibold tabular-nums text-foreground">{row.wins + row.losses}</span>
					<span className="text-3xs text-muted-foreground">games</span>
				</span>
				<RecentChamps ids={row.championIds} champions={champions} version={version} size={26} />
			</div>
		</>
	);
	const className = "flex flex-col gap-3 rounded-lg border bg-card p-4";
	return named ? (
		<Link href={`/summoner/${toSummonerSlug(row.gameName!, row.tagLine!)}`} className={cn(className, "transition-colors hover:border-primary/50")}>
			{body}
		</Link>
	) : (
		<div className={className}>{body}</div>
	);
}
