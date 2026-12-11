import { Info } from "lucide-react";
import { ChampionIcon } from "@/components/ui/champion-icon";
import { EmptyState } from "@/components/ui/empty-state";
import IconTooltip from "@/components/ui/icon-tooltip";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { Skeleton } from "@/components/ui/skeleton";
import { winRate } from "@/lib/builds/matchups";
import { cn } from "@/lib/utils";
import { type NamedTally } from "@/lib/validators/builds";
import { WinRate } from "../win-rate";

export const UNAVAILABLE = "Try again in a few minutes.";
const SAMPLE_NOTE = "From a larger sample than the numbers above. OP.GG does not say which ranks it covers.";

/** The ⓘ beside numbers that come from OP.GG's matchup guides. */
export function SampleNote() {
	return (
		<IconTooltip label={SAMPLE_NOTE}>
			<button type="button" aria-label={SAMPLE_NOTE} className="text-muted-foreground hover:text-foreground">
				<Info className="size-3.5" />
			</button>
		</IconTooltip>
	);
}

/** Five champions with games and win rate: matchups, which open their vs view, or partners. */
export function ChampionListPanel({
	title,
	note,
	sample = false,
	rows,
	failed,
	empty,
	current,
	onPick,
	championIds,
	version,
}: {
	title: string;
	note?: string;
	sample?: boolean;
	rows: NamedTally[] | undefined;
	failed: boolean;
	empty: string;
	current?: string | null;
	onPick?: (name: string) => void;
	championIds: Map<string, string>;
	version: string;
}) {
	return (
		<Panel>
			<PanelHeader
				title={
					<>
						<h2>{title}</h2>
						{sample && <SampleNote />}
					</>
				}
				actions={note && <span className="text-xs text-muted-foreground">{note}</span>}
			/>
			{failed ? (
				<EmptyState title="Unavailable right now" description={UNAVAILABLE} />
			) : !rows ? (
				<div className="space-y-1.5 p-2">
					{Array.from({ length: 5 }, (_, i) => (
						<Skeleton key={i} className="h-10" />
					))}
				</div>
			) : rows.length === 0 ? (
				<EmptyState title={empty} />
			) : (
				<div className="p-2">
					{rows.map((row) => {
						const id = championIds.get(row.name);
						const active = row.name === current;
						const body = (
							<>
								{id && <ChampionIcon version={version} championName={id} size={32} />}
								<span className="truncate text-sm font-semibold text-foreground">{row.name}</span>
								<span className="shrink-0 text-2xs tabular-nums text-muted-foreground">{row.play.toLocaleString("en-US")} games</span>
								<WinRate value={winRate(row)} className="ml-auto text-sm" />
							</>
						);
						const className = "flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left";
						return onPick ? (
							<button key={row.name} type="button" onClick={() => onPick(row.name)} aria-current={active || undefined} className={cn(className, active ? "bg-primary/15" : "hover:bg-muted")}>
								{body}
							</button>
						) : (
							<div key={row.name} className={className}>
								{body}
							</div>
						);
					})}
				</div>
			)}
		</Panel>
	);
}
