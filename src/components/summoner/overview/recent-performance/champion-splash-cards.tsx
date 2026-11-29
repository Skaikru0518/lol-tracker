import { getChampionDisplayName, getChampionSplash } from "@/lib/game/icon-helpers";
import { cn } from "@/lib/utils";
import { type RecentSummaryPayload } from "@/lib/validators/performance";

/** The top champions as small cards over their splash art. */
export function ChampionSplashCards({ champions }: { champions: RecentSummaryPayload["champions"] }) {
	return (
		<ul className="flex flex-wrap gap-2.5 sm:ml-auto">
			{champions.map((c) => (
				<li key={c.championName} className="relative isolate h-[4.6rem] w-[10.5rem] overflow-hidden rounded-lg border">
					<img src={getChampionSplash(c.championName)} alt="" className="absolute inset-0 -z-20 size-full object-cover object-[center_20%]" />
					<div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-background/95 to-background/40" />
					<div className="absolute bottom-2 left-2.5 grid leading-tight">
						<span className="text-sm font-semibold text-foreground">{getChampionDisplayName(c.championName)}</span>
						<span className="text-2xs text-muted-foreground">
							<b className={cn(c.winRate >= 50 ? "text-win" : "text-loss")}>{c.winRate}%</b> · {c.wins}W–{c.games - c.wins}L · {c.kda} KDA
						</span>
					</div>
				</li>
			))}
		</ul>
	);
}
