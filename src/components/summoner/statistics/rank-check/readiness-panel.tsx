import { ChampionIcon } from "@/components/ui/champion-icon";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { cn } from "@/lib/utils";
import { type ReadinessPayload } from "@/lib/validators/statistics";

const LABELS = { falling: "Falling", holding: "Holding", climbing: "Ready to climb" } as const;
const MAX_DIVISIONS = 3;

const divisionText = (d: number) => (Math.abs(d) < 0.5 ? "at your rank" : `${d > 0 ? "+" : "−"}${Math.abs(d)} div`);
const plural = (d: number) => `${Math.abs(d)} division${Math.abs(d) === 1 ? "" : "s"}`;

function Gauge({ score }: { score: number }) {
	const angle = Math.PI * (1 - score / 100);
	return (
		<svg viewBox="-110 -110 220 130" className="w-52" role="img" aria-label={`Climb readiness ${score}`}>
			<path d="M-90 0 A90 90 0 0 1 -45 -78" className="stroke-loss" strokeWidth="16" fill="none" />
			<path d="M-43 -79 A90 90 0 0 1 43 -79" className="stroke-muted" strokeWidth="16" fill="none" />
			<path d="M45 -78 A90 90 0 0 1 90 0" className="stroke-win" strokeWidth="16" fill="none" />
			<line x1="0" y1="0" x2={Math.cos(angle) * 70} y2={-Math.sin(angle) * 70} className="stroke-foreground" strokeWidth="3" strokeLinecap="round" />
			<circle r="6" className="fill-foreground" />
			<text y="-24" textAnchor="middle" fontSize="22" fontWeight="700" className="fill-foreground">
				{score}
			</text>
			<g fontSize="8" className="fill-muted-foreground">
				<text x="-100" y="14">Falling</text>
				<text y="14" textAnchor="middle">Holding</text>
				<text x="100" y="14" textAnchor="end">Climbing</text>
			</g>
		</svg>
	);
}

/** Bar from the centre (your rank): right and green above it, left and red below it. */
function DivisionBar({ divisions }: { divisions: number }) {
	const width = (Math.min(Math.abs(divisions), MAX_DIVISIONS) / MAX_DIVISIONS) * 50;
	return (
		<div className="relative h-2 rounded-full bg-muted after:absolute after:inset-y-[-0.125rem] after:left-1/2 after:border-l after:border-foreground/40">
			<div
				className={cn("absolute inset-y-0 rounded-full", divisions >= 0.5 ? "bg-win" : divisions <= -0.5 ? "bg-loss" : "bg-muted-foreground")}
				style={divisions >= 0 ? { left: "50%", width: `${Math.max(width, 1)}%` } : { right: "50%", width: `${Math.max(width, 1)}%` }}
			/>
		</div>
	);
}

export function ReadinessPanel({ readiness, version }: { readiness: ReadinessPayload; version: string }) {
	const { score, label, champions } = readiness;
	const top = champions[0];
	const bottom = champions.at(-1);

	return (
		<Panel>
			<PanelHeader
				title="Climb readiness"
				actions={<span className="rounded-full border px-2 py-0.5 text-3xs text-muted-foreground">{readiness.games} games · {champions.length} champions</span>}
			/>
			<PanelBody className="grid items-center gap-6 md:grid-cols-[15rem_1fr]">
				<div className="grid justify-items-center text-center">
					{score === null || label === null ? (
						<p className="py-8 text-sm text-muted-foreground">Not enough games yet</p>
					) : (
						<>
							<Gauge score={score} />
							<p className="text-base font-bold">{LABELS[label]}</p>
						</>
					)}
					<p className="mt-1 text-2xs text-muted-foreground">Based on our data (MMR, rank, form)</p>
				</div>
				<div>
					<p className="mb-1.5 text-2xs text-muted-foreground">Your level by champion, against your own rank · min. 5 games</p>
					{champions.length === 0 ? (
						<p className="text-xs text-muted-foreground">No champion with 5+ games yet.</p>
					) : (
						<ul className="grid gap-2">
							{champions.map((c) => (
								<li key={c.championName} className="grid grid-cols-[1.75rem_6rem_1fr_5.5rem] items-center gap-2.5 text-xs">
									<ChampionIcon version={version} championName={c.championName} size={28} />
									<span className="truncate">
										{c.championName} <span className="text-3xs text-muted-foreground">· {c.games}</span>
									</span>
									<DivisionBar divisions={c.divisions} />
									<span className={cn("text-right font-semibold tabular-nums", c.divisions >= 0.5 ? "text-win" : c.divisions <= -0.5 ? "text-loss" : "text-muted-foreground")}>
										{divisionText(c.divisions)}
									</span>
								</li>
							))}
						</ul>
					)}
					{top && top.divisions >= 0.5 && (
						<p className="mt-3 rounded-md border bg-muted/40 px-2.5 py-2 text-2xs">
							<b className="text-win">{top.championName} carries your climb</b> ({plural(top.divisions)} above your rank in {top.games} games).
							{bottom && bottom !== top && bottom.divisions <= -1 && ` ${bottom.championName} pulls you down – ${plural(bottom.divisions)} below in ${bottom.games} games.`}
						</p>
					)}
				</div>
			</PanelBody>
		</Panel>
	);
}
