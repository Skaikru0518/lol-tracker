import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { densityCurve } from "@/lib/statistics/density";
import { type RankCheckPayload } from "@/lib/validators/statistics";

const W = 420;
const BASE = 110;
const TOP = 26;
const DIVISION = 100;
const STEPS = 80;
const BANDWIDTH = 1;
const signed = (d: number) => (Math.abs(d) < 0.5 ? "at your rank" : `${d > 0 ? "+" : "−"}${Math.abs(d)} div`);

/** Smoothed spread of wins and losses, in divisions against the rank each game was played at. */
export function WinsLossesChart({ rank }: { rank: RankCheckPayload }) {
	const gap = (g: RankCheckPayload["games"][number]) => (g.level.absolute - g.base) / DIVISION;
	const winGaps = rank.games.filter((g) => g.win).map(gap);
	const lossGaps = rank.games.filter((g) => !g.win).map(gap);
	const all = [...winGaps, ...lossGaps];
	const from = Math.min(-3, Math.floor(Math.min(...all)) - 1);
	const to = Math.max(3, Math.ceil(Math.max(...all)) + 1);
	const options = { from, to, steps: STEPS, bandwidth: BANDWIDTH };
	// Weighted by game count, so the side with more games stands taller
	const curves = [
		{ key: "loss", points: densityCurve(lossGaps, options).map((p) => ({ ...p, y: p.y * lossGaps.length })) },
		{ key: "win", points: densityCurve(winGaps, options).map((p) => ({ ...p, y: p.y * winGaps.length })) },
	];
	const max = Math.max(1e-9, ...curves.flatMap((c) => c.points.map((p) => p.y)));
	const x = (d: number) => ((d - from) / (to - from)) * W;
	const y = (v: number) => BASE - (v / max) * (BASE - TOP);
	const path = (points: { x: number; y: number }[]) => `M${x(points[0].x)},${BASE} ${points.map((p) => `L${x(p.x)},${y(p.y)}`).join(" ")} L${x(points.at(-1)!.x)},${BASE} Z`;
	const peak = (points: { x: number; y: number }[]) => points.reduce((a, b) => (b.y > a.y ? b : a));
	const ticks = Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((d) => d !== 0 && d !== from && d !== to);
	const { win, loss, gapDivisions } = rank.winsVsLosses;

	return (
		<Panel>
			<PanelHeader title="Wins vs. losses" actions={<span className="rounded-full border px-2 py-0.5 text-3xs text-muted-foreground">{winGaps.length} W · {lossGaps.length} L</span>} />
			<PanelBody>
				<svg viewBox={`0 0 ${W} 140`} className="w-full" role="img" aria-label="Spread of wins and losses against your rank at the time">
					{ticks.map((d) => (
						<g key={d}>
							<line x1={x(d)} x2={x(d)} y1={TOP} y2={BASE} className="stroke-border" />
							<text x={x(d)} y={BASE + 16} fontSize="9" textAnchor="middle" className="fill-muted-foreground">
								{d > 0 ? `+${d}` : `−${Math.abs(d)}`}
							</text>
						</g>
					))}
					<line x1="0" x2={W} y1={BASE} y2={BASE} className="stroke-border" />
					{curves.map((c) =>
						(c.key === "win" ? winGaps : lossGaps).length > 0 ? (
							<path key={c.key} d={path(c.points)} className={c.key === "win" ? "fill-win/25 stroke-win" : "fill-loss/25 stroke-loss"} strokeWidth="1.5" />
						) : null,
					)}
					<line x1={x(0)} x2={x(0)} y1="14" y2={BASE} className="stroke-primary" strokeDasharray="4 3" />
					<text x={x(0)} y={BASE + 16} fontSize="8.5" textAnchor="middle" className="fill-primary">
						your rank
					</text>
					{loss !== null && (
						<text x={x(peak(curves[0].points).x)} y={y(peak(curves[0].points).y) - 6} fontSize="9" fontWeight="700" textAnchor="middle" className="fill-loss">
							Losses · {signed(loss)}
						</text>
					)}
					{win !== null && (
						<text x={x(peak(curves[1].points).x)} y={y(peak(curves[1].points).y) - 6} fontSize="9" fontWeight="700" textAnchor="middle" className="fill-win">
							Wins · {signed(win)}
						</text>
					)}
				</svg>
				<p className="mt-2 rounded-md border bg-muted/40 px-2.5 py-2 text-2xs">
					{gapDivisions === null
						? "Not enough wins and losses yet."
						: gapDivisions >= 3
							? `Big gap between your good and bad games (${gapDivisions} divisions). Consistency, not peak, is holding you back.`
							: `Steady: your wins and losses are ${gapDivisions} division${gapDivisions === 1 ? "" : "s"} apart.`}
				</p>
			</PanelBody>
		</Panel>
	);
}
