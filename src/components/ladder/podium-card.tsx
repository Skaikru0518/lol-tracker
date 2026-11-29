import Link from "next/link";
import { RankEmblem } from "@/components/ui/rank-emblem";
import { getRoleIcon, type Champion } from "@/lib/game/icon-helpers";
import { toSummonerSlug } from "@/lib/game/riot-id";
import { cn } from "@/lib/utils";
import { type LadderRow } from "@/lib/validators/ladder";
import { playerName, RecentChamps } from "./ladder-bits";

const PLACE_COLORS = ["text-gold", "text-slate-300", "text-orange-400"];

/** One of the top three, as a compact card. */
export function PodiumCard({ row, place, champions, version }: { row: LadderRow; place: number; champions?: Record<number, Champion>; version: string }) {
	const named = row.gameName !== null && row.tagLine !== null;
	const body = (
		<>
			<div className="flex items-center gap-3">
				<span className={cn("text-xl font-bold tabular-nums", PLACE_COLORS[place] ?? "text-foreground")}>{row.position}</span>
				<div className="min-w-0 flex-1 leading-tight">
					<p className={cn("truncate text-sm font-semibold", named ? "text-foreground" : "italic text-muted-foreground")}>{playerName(row)}</p>
					{named && <p className="truncate text-3xs text-muted-foreground">#{row.tagLine}</p>}
				</div>
				{row.role && (
					<span className="flex items-center gap-1 text-3xs tabular-nums text-muted-foreground">
						<img src={getRoleIcon(row.role)} alt={row.role} width={16} height={16} className="size-4 opacity-80" />
						{row.roleShare !== null && `${row.roleShare}%`}
					</span>
				)}
			</div>
			<div className="flex items-baseline justify-center gap-2">
				<RankEmblem tier={row.tier} size={26} className="self-center" />
				<span className="text-2xl font-bold tabular-nums text-foreground">{row.leaguePoints}</span>
				<span className="text-xs text-muted-foreground">LP</span>
			</div>
			<div className="flex items-center justify-between text-xs text-muted-foreground">
				<span className="tabular-nums">
					{row.wins}W {row.losses}L · <span className={row.winRate >= 55 ? "text-primary" : ""}>{row.winRate}%</span>
				</span>
				<RecentChamps ids={row.championIds} champions={champions} version={version} size={22} />
			</div>
		</>
	);
	const className = "flex flex-col gap-2.5 rounded-lg border bg-card/85 p-3 backdrop-blur-sm";
	return named ? (
		<Link href={`/summoner/${toSummonerSlug(row.gameName!, row.tagLine!)}`} prefetch={false} className={cn(className, "transition-colors hover:border-primary/50")}>
			{body}
		</Link>
	) : (
		<div className={className}>{body}</div>
	);
}
