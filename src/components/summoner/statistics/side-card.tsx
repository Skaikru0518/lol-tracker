import { type PatternsPayload, type SidePayload } from "@/lib/validators/statistics";
import { PatternCard } from "./pattern-card";

const ROWS: { key: keyof SidePayload; label: string; percent: boolean }[] = [
	{ key: "firstBlood", label: "First blood", percent: true },
	{ key: "firstDragon", label: "First dragon", percent: true },
	{ key: "firstTower", label: "First tower", percent: true },
	{ key: "kda", label: "Your KDA", percent: false },
];

function Bar({ value, max, side }: { value: number; max: number; side: "blue" | "red" }) {
	return (
		<div className={`flex h-2 overflow-hidden rounded-full bg-muted ${side === "blue" ? "justify-end" : ""}`}>
			<div className={`rounded-full ${side === "blue" ? "bg-team-blue" : "bg-team-red"}`} style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
		</div>
	);
}

export function SideCard({ patterns }: { patterns: PatternsPayload }) {
	const { blue, red } = patterns.sides;
	const better = blue.winRate >= red.winRate ? "Blue" : "Red";
	const diff = Math.abs(blue.winRate - red.winRate);
	const total = Math.max(1, blue.games + red.games);
	const kdaMax = Math.max(blue.kda, red.kda, 1) * 1.4;

	return (
		<PatternCard
			title="Side"
			games={patterns.games}
			headline={<span className={better === "Blue" ? "text-team-blue" : "text-team-red"}>{better}</span>}
			detail={diff === 0 ? "even on both sides" : `+${diff}% over ${better === "Blue" ? "red" : "blue"} side`}
			sub="Your team's early game per side explains the gap"
		>
			<div className="flex h-10 overflow-hidden rounded-md text-sm font-bold">
				<div className="flex items-center justify-between gap-2 bg-team-blue/25 px-3 text-team-blue" style={{ width: `${(blue.games / total) * 100}%`, minWidth: "35%" }}>
					<span>{blue.winRate}%</span>
					<span className="truncate text-3xs font-medium">Blue · {blue.games} games</span>
				</div>
				<div className="flex flex-1 items-center justify-between gap-2 bg-team-red/25 px-3 text-team-red">
					<span className="truncate text-3xs font-medium">Red · {red.games} games</span>
					<span>{red.winRate}%</span>
				</div>
			</div>
			<ul className="mt-3 grid gap-2">
				{ROWS.map((r) => (
					<li key={r.key} className="grid grid-cols-[2.25rem_1fr_5.5rem_1fr_2.25rem] items-center gap-1.5 text-2xs">
						<span className="text-right font-semibold tabular-nums text-team-blue">{blue[r.key]}{r.percent && "%"}</span>
						<Bar value={blue[r.key]} max={r.percent ? 100 : kdaMax} side="blue" />
						<span className="text-center text-muted-foreground">{r.label}</span>
						<Bar value={red[r.key]} max={r.percent ? 100 : kdaMax} side="red" />
						<span className="font-semibold tabular-nums text-team-red">{red[r.key]}{r.percent && "%"}</span>
					</li>
				))}
			</ul>
		</PatternCard>
	);
}
