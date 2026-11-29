import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { TIERS } from "@/lib/summoner/profile/lp-change";
import { type RankCheckPayload } from "@/lib/validators/statistics";

const W = 420;
const H = 160;
const LEFT = 58;
const TIER_LP = 400;
const label = (tier: string) => tier.charAt(0) + tier.slice(1).toLowerCase();

export function LandingChart({ rank, puuid }: { rank: RankCheckPayload; puuid: string }) {
	const levels = rank.games.flatMap((g) => [g.level.absolute, g.base]);
	const lo = Math.floor((Math.min(...levels) - 100) / TIER_LP) * TIER_LP;
	const hi = Math.ceil((Math.max(...levels) + 100) / TIER_LP) * TIER_LP;
	const times = rank.games.map((g) => g.gameCreation);
	const [t0, t1] = [Math.min(...times), Math.max(...times)];
	const x = (t: number) => LEFT + (t1 === t0 ? 0.5 : (t - t0) / (t1 - t0)) * (W - LEFT - 6);
	const y = (lp: number) => H - ((lp - lo) / Math.max(hi - lo, 1)) * (H - 10);
	// Step line of the rank each game was judged against, oldest first
	const rankLine = [...rank.games]
		.sort((a, b) => a.gameCreation - b.gameCreation)
		.flatMap((g, i, all) => [`${x(g.gameCreation)},${y(g.base + 50)}`, ...(all[i + 1] && all[i + 1].base !== g.base ? [`${x(all[i + 1].gameCreation)},${y(g.base + 50)}`] : [])])
		.join(" ");
	const tiers = Array.from({ length: (hi - lo) / TIER_LP }, (_, i) => lo + i * TIER_LP);

	return (
		<Panel>
			<PanelHeader title="Where your games land" actions={<span className="rounded-full border px-2 py-0.5 text-3xs text-muted-foreground">{rank.games.length} games</span>} />
			<PanelBody>
				<svg viewBox={`0 0 ${W} ${H + 14}`} className="w-full" role="img" aria-label="Rank level of each game">
					{tiers.map((t) => (
						<g key={t}>
							<line x1={LEFT} x2={W} y1={y(t)} y2={y(t)} className="stroke-border" />
							<text x="0" y={y(t + TIER_LP / 2) + 3} fontSize="9" className="fill-muted-foreground">
								{label(TIERS[Math.min(t / TIER_LP, 7)] ?? "")}
							</text>
						</g>
					))}
					<polyline points={rankLine} fill="none" className="stroke-primary/60" strokeWidth="7" strokeLinejoin="round" />
					{rank.games.map((g) => {
						const diff = g.level.absolute - g.base;
						return (
							<a key={g.matchId} href={`/match/${g.matchId}?puuid=${puuid}`}>
								<title>{`${g.championName} · ${g.kills}/${g.deaths}/${g.assists} · ${label(g.level.tier)} ${g.level.rank}`}</title>
								<circle cx={x(g.gameCreation)} cy={y(g.level.absolute + 50)} r="3.5" className={diff >= 100 ? "fill-win" : diff <= -100 ? "fill-loss" : "fill-muted-foreground"} opacity="0.85" />
							</a>
						);
					})}
					<text x={LEFT} y={H + 12} fontSize="8" className="fill-muted-foreground">
						season start
					</text>
					<text x={W} y={H + 12} fontSize="8" textAnchor="end" className="fill-muted-foreground">
						today
					</text>
				</svg>
				<p className="mt-2 rounded-md border bg-muted/40 px-2.5 py-2 text-2xs">
					<b className="text-win">{rank.landing.above}%</b> of your games above the rank you had at the time, <b className="text-loss">{rank.landing.below}%</b> below. The purple line is your rank over the season.
				</p>
			</PanelBody>
		</Panel>
	);
}
