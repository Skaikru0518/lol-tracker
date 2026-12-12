import { TierBadge } from "@/components/builds/tier-badge";
import { type Grade } from "@/lib/performance/grades";
import { formatDuration, timeAgo } from "@/lib/shared/format";
import { type MetaDeck, type TftMatch } from "@/lib/tft/data";
import { cn } from "@/lib/utils";
import { type Lookup, TraitChips, UnitRow } from "./tft-board";

const GRADE_OF: Record<string, Grade> = { OP: "S+", S: "S", A: "A", B: "B", C: "C" };

function placementColor(placement: number): string {
	if (placement === 1) return "text-[#f5c542]";
	return placement <= 4 ? "text-win" : "text-muted-foreground";
}

/** One recent match: placement, game facts, traits and final board. */
export function MatchCard({ match, lookup }: { match: TftMatch; lookup: Lookup }) {
	return (
		<li className="grid gap-3 border-b px-4 py-3 last:border-0 sm:grid-cols-[4.5rem_minmax(0,1fr)]">
			<div className="flex items-baseline gap-2 sm:flex-col sm:gap-0.5">
				<span className={cn("text-2xl font-extrabold tabular-nums", placementColor(match.placement))}>#{match.placement}</span>
				<span className="text-xs font-semibold text-foreground">{match.queue}</span>
				<span className="text-2xs text-muted-foreground">{timeAgo(match.playedAt)}</span>
				<span className="text-2xs text-muted-foreground">
					{formatDuration(match.length)} · Lvl {match.level}
				</span>
			</div>
			<div className="space-y-2">
				<TraitChips traits={match.traits} />
				<UnitRow units={match.units} lookup={lookup} />
			</div>
		</li>
	);
}

/** One meta comp: tier, numbers, traits and final board. */
export function DeckCard({ deck, lookup }: { deck: MetaDeck; lookup: Lookup }) {
	return (
		<li className="space-y-2 border-b px-4 py-3 last:border-0">
			<div className="flex flex-wrap items-center gap-x-4 gap-y-1">
				<TierBadge grade={GRADE_OF[deck.tier] ?? "C"} className="size-8 text-sm" />
				<h3 className="text-sm font-semibold text-foreground">{deck.name}</h3>
				<dl className="ml-auto flex gap-4 text-xs tabular-nums [&_dt]:text-2xs [&_dt]:text-muted-foreground">
					<div>
						<dt>Avg place</dt>
						<dd className="font-semibold text-foreground">{deck.avgPlacement.toFixed(2)}</dd>
					</div>
					<div>
						<dt>Top 4</dt>
						<dd className="font-semibold text-win">{deck.top4Rate}%</dd>
					</div>
					<div>
						<dt>1st</dt>
						<dd className="font-semibold text-foreground">{deck.winRate}%</dd>
					</div>
					<div>
						<dt>Played</dt>
						<dd className="font-semibold text-foreground">{deck.pickRate}%</dd>
					</div>
				</dl>
			</div>
			<TraitChips traits={deck.traits} />
			<UnitRow units={deck.units} lookup={lookup} />
		</li>
	);
}
