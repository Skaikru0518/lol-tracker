import { type StatsQueue, type StatsRange } from "@/lib/statistics/window";
import { cn } from "@/lib/utils";

const QUEUES: { value: StatsQueue; label: string }[] = [
	{ value: "solo", label: "Ranked Solo" },
	{ value: "flex", label: "Ranked Flex" },
	{ value: "premade", label: "Ranked 5s" },
	{ value: "all", label: "All" },
];

const RANGES: { value: StatsRange; label: string }[] = [
	{ value: "season", label: "This season" },
	{ value: "50", label: "Last 50" },
	{ value: "20", label: "Last 20" },
];

function Segmented<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (value: T) => void; label: string }) {
	return (
		<div role="group" aria-label={label} className="flex max-w-full overflow-x-auto rounded-lg border bg-card p-1 [scrollbar-width:none]">
			{options.map((o) => (
				<button
					key={o.value}
					type="button"
					aria-pressed={o.value === value}
					onClick={() => onChange(o.value)}
					className={cn(
						"whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold transition-colors",
						o.value === value ? "bg-primary/35 text-foreground" : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
					)}
				>
					{o.label}
				</button>
			))}
		</div>
	);
}

export function StatisticsToolbar({ queue, range, onQueue, onRange }: { queue: StatsQueue; range: StatsRange; onQueue: (q: StatsQueue) => void; onRange: (r: StatsRange) => void }) {
	return (
		<div className="flex flex-wrap items-center justify-between gap-3">
			<Segmented options={QUEUES} value={queue} onChange={onQueue} label="Queue" />
			<Segmented options={RANGES} value={range} onChange={onRange} label="Games" />
		</div>
	);
}
