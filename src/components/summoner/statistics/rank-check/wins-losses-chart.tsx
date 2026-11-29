import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { type RankCheckPayload } from "@/lib/validators/statistics";

const W = 420;
const MID = 70;
const DIVISION = 100;
const signed = (d: number) => (Math.abs(d) < 0.5 ? "at your rank" : `${d > 0 ? "+" : "−"}${Math.abs(d)} div`);

/** Per-division counts (against the rank each game was played at) of wins above the axis and losses below it. */
export function WinsLossesChart({ rank }: { rank: RankCheckPayload }) {
	const offset = (g: RankCheckPayload["games"][number]) => Math.round((g.level.absolute - g.base) / DIVISION);
	const offsets = rank.games.map(offset);
	const [lo, hi] = [Math.min(...offsets), Math.max(...offsets)];
	const slots = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
	const count = (d: number, win: boolean) => rank.games.filter((g) => g.win === win && offset(g) === d).length;
	const max = Math.max(1, ...slots.flatMap((d) => [count(d, true), count(d, false)]));
	const slot = W / Math.max(slots.length, 1);
	const { win, loss, gapDivisions } = rank.winsVsLosses;
	const wins = rank.games.filter((g) => g.win).length;

	return (
		<Panel>
			<PanelHeader title="Wins vs. losses" actions={<span className="rounded-full border px-2 py-0.5 text-3xs text-muted-foreground">{wins} W · {rank.games.length - wins} L</span>} />
			<PanelBody>
				<svg viewBox={`0 0 ${W} 150`} className="w-full" role="img" aria-label="Level of wins and losses against your rank at the time">
					<line x1="0" x2={W} y1={MID} y2={MID} className="stroke-border" />
					{slots.map((d, i) => (
						<g key={d}>
							<rect x={i * slot + 2} width={slot - 4} y={MID - (count(d, true) / max) * 60} height={(count(d, true) / max) * 60} rx="2" className="fill-win/70" />
							<rect x={i * slot + 2} width={slot - 4} y={MID} height={(count(d, false) / max) * 60} rx="2" className="fill-loss/70" />
							<text x={i * slot + slot / 2} y="146" fontSize="8" textAnchor="middle" className={d === 0 ? "fill-primary" : "fill-muted-foreground"}>
								{d > 0 ? `+${d}` : d}
							</text>
						</g>
					))}
				</svg>
				<div className="mt-1 flex justify-between text-2xs font-semibold">
					<span className="text-win">Wins · {win === null ? "—" : signed(win)}</span>
					<span className="text-loss">Losses · {loss === null ? "—" : signed(loss)}</span>
				</div>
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
