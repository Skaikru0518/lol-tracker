import { ChampionIcon } from "@/components/ui/champion-icon";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { RankEmblem } from "@/components/ui/rank-emblem";
import { cn } from "@/lib/utils";
import { type RankCheckPayload } from "@/lib/validators/statistics";

const LABELS = { falling: "Falling", holding: "Holding", climbing: "Ready to climb" } as const;
const name = (tier: string, rank: string) => `${tier.charAt(0)}${tier.slice(1).toLowerCase()} ${rank}`.trim();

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

export function ReadinessPanel({ rank, version }: { rank: RankCheckPayload; version: string }) {
	const { score, label } = rank.readiness;
	const top = rank.champions[0];
	const bottom = rank.champions.at(-1);
	const max = Math.max(1, ...rank.champions.map((c) => c.level.absolute - rank.current.absolute + 400));

	return (
		<Panel className="lg:col-span-2">
			<PanelHeader title="Climb readiness" actions={<span className="rounded-full border px-2 py-0.5 text-3xs text-muted-foreground">{rank.games.length} games · {rank.champions.length} champions</span>} />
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
					<p className="mb-1.5 text-2xs text-muted-foreground">Rank level by champion · min. 5 games</p>
					<ul className="grid gap-2">
						{rank.champions.map((c) => {
							const diff = c.level.absolute - rank.current.absolute;
							return (
								<li key={c.championName} className="grid grid-cols-[1.75rem_6rem_1fr_7rem] items-center gap-2.5 text-xs">
									<ChampionIcon version={version} championName={c.championName} size={28} />
									<span className="truncate">
										{c.championName} <span className="text-3xs text-muted-foreground">· {c.games}</span>
									</span>
									<div className="h-2 overflow-hidden rounded-full bg-muted">
										<div className={cn("h-full rounded-full", diff >= 100 ? "bg-win" : diff <= -100 ? "bg-loss" : "bg-muted-foreground")} style={{ width: `${Math.max(5, ((diff + 400) / max) * 100)}%` }} />
									</div>
									<span className="flex items-center gap-1.5 font-semibold">
										<RankEmblem tier={c.level.tier} size={20} />
										{name(c.level.tier, c.level.rank)}
									</span>
								</li>
							);
						})}
					</ul>
					{top && (
						<p className="mt-3 rounded-md border bg-muted/40 px-2.5 py-2 text-2xs">
							<b className="text-win">{top.championName} carries your climb</b> ({name(top.level.tier, top.level.rank)} level in {top.games} games).
							{bottom && bottom !== top && bottom.level.absolute - rank.current.absolute <= -100 && ` ${bottom.championName} pulls you down – ${bottom.games} games below your rank.`}
						</p>
					)}
				</div>
			</PanelBody>
		</Panel>
	);
}
