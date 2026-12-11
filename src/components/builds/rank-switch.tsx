import { RankEmblem } from "@/components/ui/rank-emblem";
import { cn } from "@/lib/utils";
import { BUILD_RANKS, type BuildRank } from "@/lib/validators/builds";
import { SEGMENT, segmentButton } from "./segment";

const LABELS: Record<BuildRank, string> = { emerald: "Emerald+", master: "Master+" };

export function RankSwitch({ value, onChange, className }: { value: BuildRank; onChange: (rank: BuildRank) => void; className?: string }) {
	return (
		<div className={cn(SEGMENT, className)} role="group" aria-label="Rank">
			{BUILD_RANKS.map((rank) => (
				<button key={rank} type="button" onClick={() => onChange(rank)} aria-pressed={rank === value} className={segmentButton(rank === value)}>
					<RankEmblem tier={rank} size={18} />
					{LABELS[rank]}
				</button>
			))}
		</div>
	);
}
