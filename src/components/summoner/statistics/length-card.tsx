import { type PatternsPayload } from "@/lib/validators/statistics";
import { MIN_BAR_GAMES, PatternCard } from "./pattern-card";

const LABEL = { lt20: "<20m", "20-25": "20–25", "25-30": "25–30", "30-35": "30–35", "35+": "35m+" } as const;
const PHRASE = { lt20: "in games under 20 min", "20-25": "in 20–25 min games", "25-30": "in 25–30 min games", "30-35": "in 30–35 min games", "35+": "in games over 35 min" } as const;
const W = 420;
const BASE = 118;
const TOP = 20;
const SLOT = W / 5;
const y = (winRate: number) => BASE - ((BASE - TOP) * winRate) / 100;

export function LengthCard({ patterns }: { patterns: PatternsPayload }) {
	const { buckets, averageMinutes } = patterns.length;
	const filled = buckets.filter((b) => b.games >= MIN_BAR_GAMES);
	const best = [...filled].sort((a, b) => b.winRate - a.winRate)[0];
	const worst = [...filled].sort((a, b) => a.winRate - b.winRate)[0];
	const maxGames = Math.max(1, ...buckets.map((b) => b.games));
	// Each slot spans five minutes (the outer ones 15–20 and 35–40), so the marker lands inside its bucket
	const avgX = Math.min(Math.max((averageMinutes - 15) / 5, 0), 5) * SLOT;
	const points = buckets.map((b, i) => ({ ...b, x: SLOT * i + SLOT / 2, y: y(b.winRate) }));

	return (
		<PatternCard
			title="Game length"
			games={patterns.games}
			headline={best ? <span className={best.winRate >= 50 ? "text-win" : "text-loss"}>{best.winRate}%</span> : "—"}
			detail={best ? PHRASE[best.id] : "not enough games per length yet"}
			sub={
				<>
					{worst && worst !== best && (
						<>
							Falls to <b className="text-loss">{worst.winRate}%</b> {PHRASE[worst.id]} ·{" "}
						</>
					)}
					your average game: {averageMinutes} min
				</>
			}
		>
			<svg viewBox={`0 0 ${W} 140`} className="w-full" role="img" aria-label="Win rate by game length">
				<line x1="0" x2={W} y1={y(50)} y2={y(50)} className="stroke-foreground/25" strokeDasharray="4 3" />
				<line x1="0" x2={W} y1={BASE} y2={BASE} className="stroke-border" />
				{points.map((p) => (
					<rect key={p.id} x={p.x - 31} width="62" y={BASE - (p.games / maxGames) * 70} height={(p.games / maxGames) * 70} rx="4" className="fill-muted" />
				))}
				<line x1={avgX} x2={avgX} y1="14" y2={BASE} className="stroke-primary" strokeDasharray="3 3" />
				<text x={avgX} y="10" fontSize="8" textAnchor="middle" className="fill-primary">
					avg {averageMinutes}m
				</text>
				<polyline points={points.filter((p) => p.games > 0).map((p) => `${p.x},${p.y}`).join(" ")} fill="none" className="stroke-foreground" strokeWidth="2" />
				{points.map((p) =>
					p.games > 0 ? <circle key={p.id} cx={p.x} cy={p.y} r="4" className={p.winRate >= 50 ? "fill-win" : "fill-loss"} opacity={p.games < MIN_BAR_GAMES ? 0.4 : 1} /> : null,
				)}
				{points.map((p) => (
					<text key={p.id} x={p.x} y="134" fontSize="8.5" textAnchor="middle" className="fill-muted-foreground">
						{LABEL[p.id]} · {p.games}
					</text>
				))}
			</svg>
		</PatternCard>
	);
}
