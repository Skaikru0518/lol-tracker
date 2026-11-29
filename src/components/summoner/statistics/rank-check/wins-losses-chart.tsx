import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { type Level, type RankCheckPayload } from "@/lib/validators/statistics";

const W = 420;
const MID = 70;
const DIVISION = 100;
const name = (l: Level) => `${l.tier.charAt(0)}${l.tier.slice(1).toLowerCase()} ${l.rank}`.trim();

/** Per-division counts of won games above the axis and lost games below it, with the two medians named. */
export function WinsLossesChart({ rank }: { rank: RankCheckPayload }) {
	const divisions = rank.games.map((g) => Math.floor(g.level.absolute / DIVISION));
	const [lo, hi] = [Math.min(...divisions), Math.max(...divisions)];
	const slots = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
	const count = (d: number, win: boolean) => rank.games.filter((g) => g.win === win && Math.floor(g.level.absolute / DIVISION) === d).length;
	const max = Math.max(1, ...slots.flatMap((d) => [count(d, true), count(d, false)]));
	const slot = W / Math.max(slots.length, 1);
	const { win, loss, gapDivisions } = rank.winsVsLosses;
	const wins = rank.games.filter((g) => g.win).length;

	return (
		<Panel>
			<PanelHeader title="Wins vs. losses" actions={<span className="rounded-full border px-2 py-0.5 text-3xs text-muted-foreground">{wins} W · {rank.games.length - wins} L</span>} />
			<PanelBody>
				<svg viewBox={`0 0 ${W} 140`} className="w-full" role="img" aria-label="Rank level of wins and losses">
					<line x1="0" x2={W} y1={MID} y2={MID} className="stroke-border" />
					{slots.map((d, i) => (
						<g key={d}>
							<rect x={i * slot + 2} width={slot - 4} y={MID - (count(d, true) / max) * 60} height={(count(d, true) / max) * 60} rx="2" className="fill-win/70" />
							<rect x={i * slot + 2} width={slot - 4} y={MID} height={(count(d, false) / max) * 60} rx="2" className="fill-loss/70" />
						</g>
					))}
				</svg>
				<div className="mt-1 flex justify-between text-2xs font-semibold">
					<span className="text-win">Wins · {win ? name(win) : "—"}</span>
					<span className="text-loss">Losses · {loss ? name(loss) : "—"}</span>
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
