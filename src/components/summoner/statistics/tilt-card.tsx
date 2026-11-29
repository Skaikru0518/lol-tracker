import { divergingLabel } from "@/lib/statistics/chart";
import { type PatternsPayload } from "@/lib/validators/statistics";
import { MIN_BAR_GAMES, PatternCard } from "./pattern-card";

const LABEL = { w2: "After 2+ wins", w1: "After 1 win", l1: "After 1 loss", l2: "After 2 losses", l3: "After 3+ losses" } as const;
const CENTER = 230;
const SCALE = 3.4;
const ROW = 25;

export function TiltCard({ patterns }: { patterns: PatternsPayload }) {
	const { rows, overallWinRate } = patterns.tilt;
	const streak = rows.filter((r) => r.id === "l2" || r.id === "l3");
	const streakGames = streak.reduce((n, r) => n + r.games, 0);
	const streakWinRate = streakGames ? Math.round(streak.reduce((n, r) => n + r.winRate * r.games, 0) / streakGames) : null;
	const diff = streakWinRate === null ? null : streakWinRate - overallWinRate;

	return (
		<PatternCard
			title="Tilt check"
			games={patterns.games}
			headline={diff === null ? "—" : <span className={diff >= 0 ? "text-win" : "text-loss"}>{diff >= 0 ? `+${diff}` : `−${Math.abs(diff)}`}%</span>}
			detail={diff === null ? "no losing streaks yet" : "win rate after 2+ losses in a row"}
			sub={diff !== null && diff <= -10 ? "Take a break after the second loss" : "Your next game after a streak, compared with your overall win rate"}
		>
			<svg viewBox={`0 0 420 ${ROW * rows.length + 4}`} className="w-full" role="img" aria-label="Win rate after streaks">
				<line x1={CENTER} x2={CENTER} y1="0" y2={ROW * rows.length} className="stroke-foreground/30" strokeDasharray="4 3" />
				{rows.map((r, i) => {
					const offset = (r.winRate - 50) * SCALE;
					const up = r.winRate >= 50;
					const yTop = i * ROW + 5;
					const tag = divergingLabel(r.winRate, { center: CENTER, scale: SCALE, min: 70, max: 416 });
					return (
						<g key={r.id} opacity={r.games < MIN_BAR_GAMES ? 0.4 : 1}>
							<text x="0" y={yTop + 11} fontSize="9" className="fill-muted-foreground">
								{LABEL[r.id]}
							</text>
							{r.games > 0 && (
								<>
									<rect x={up ? CENTER : CENTER + offset} y={yTop} width={Math.max(Math.abs(offset), 2)} height="15" rx="3" className={up ? "fill-win" : "fill-loss"} />
									<text x={tag.x} y={yTop + 11} fontSize="9" fontWeight="600" textAnchor={tag.anchor} className={up ? "fill-win" : "fill-loss"}>
										{r.winRate}% · {r.games}
									</text>
								</>
							)}
						</g>
					);
				})}
			</svg>
		</PatternCard>
	);
}
