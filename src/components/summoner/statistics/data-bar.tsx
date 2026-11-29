import { type StatsQueue } from "@/lib/statistics/window";
import { type StatisticsPayload } from "@/lib/validators/statistics";

const QUEUE_WORD: Record<StatsQueue, string> = { solo: "solo", flex: "flex", premade: "5s", all: "" };

/** How many games the page is based on and, for one ranked queue, how much of the season that is. */
export function DataBar({ coverage, queue }: { coverage: StatisticsPayload["coverage"]; queue: StatsQueue }) {
	const pct = coverage.total ? Math.min(100, Math.round((coverage.analysed / coverage.total) * 100)) : null;
	return (
		<div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border bg-gradient-to-r from-primary/12 to-card/60 px-3.5 py-2.5 text-2xs">
			<span className="font-semibold text-foreground">Data</span>
			{coverage.total !== null && pct !== null ? (
				<>
					<span className="text-foreground">
						<b className="tabular-nums">{coverage.analysed}</b> of <b className="tabular-nums">{coverage.total}</b> ranked {QUEUE_WORD[queue]} games this season analysed
					</span>
					<div className="h-1.5 min-w-24 flex-1 overflow-hidden rounded-full bg-muted">
						<div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
					</div>
					<span className="text-muted-foreground">{pct}% · the rest load as you play and update</span>
				</>
			) : (
				<span className="text-foreground">
					<b className="tabular-nums">{coverage.analysed}</b> games analysed{coverage.range !== "season" && ` (last ${coverage.range})`}
				</span>
			)}
		</div>
	);
}
