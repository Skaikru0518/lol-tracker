import { ChampionIcon } from "@/components/ui/champion-icon";
import { getRoleIcon } from "@/lib/game/icon-helpers";
import { ROLE_LABELS } from "@/lib/performance/roles";
import { cn } from "@/lib/utils";
import { type PatternsPayload } from "@/lib/validators/statistics";
import { MIN_BAR_GAMES, PatternCard } from "./pattern-card";

export function RoleCard({ patterns, version }: { patterns: PatternsPayload; version: string }) {
	const main = patterns.roles.find((r) => r.role === patterns.mainRole) ?? patterns.roles[0];
	if (!main) return null;
	return (
		<PatternCard
			title="Best role"
			games={patterns.games}
			headline={<span className={main.winRate >= 50 ? "text-win" : "text-loss"}>{ROLE_LABELS[main.role]}</span>}
			detail={`${main.winRate}% WR${main.avgScore !== null ? ` · avg score ${main.avgScore}` : ""}`}
			sub="Roles with fewer than 5 games are hidden · icons: your most played champions in that role"
		>
			<ul className="grid gap-3">
				{patterns.roles.map((r) => (
					<li key={r.role} className={cn("grid grid-cols-[1.1rem_1fr_2.5rem_auto] items-center gap-2.5", r.games < MIN_BAR_GAMES && "opacity-40")}>
						<img src={getRoleIcon(r.role)} alt="" width={18} height={18} className="size-4.5 opacity-85" />
						<div className="min-w-0">
							<div className="mb-1 flex justify-between gap-2 text-xs">
								<span>
									{ROLE_LABELS[r.role]}
									{r.role === patterns.mainRole && <span className="ml-1 text-3xs font-bold text-primary">MAIN</span>}
								</span>
								<span className="truncate text-3xs text-muted-foreground">
									{r.games} games{r.avgScore !== null && ` · score ${r.avgScore}`}
								</span>
							</div>
							<div className="relative h-3.5 overflow-hidden rounded bg-muted after:absolute after:inset-y-0 after:left-1/2 after:border-l after:border-dashed after:border-foreground/30">
								<div className={cn("h-full rounded", r.winRate >= 50 ? "bg-win" : "bg-loss")} style={{ width: `${r.winRate}%` }} />
							</div>
						</div>
						<span className={cn("text-right text-sm font-semibold tabular-nums", r.winRate >= 50 ? "text-win" : "text-loss")}>{r.winRate}%</span>
						<span className="flex gap-0.5">
							{r.champions.map((c) => (
								<ChampionIcon key={c} version={version} championName={c} size={24} />
							))}
						</span>
					</li>
				))}
			</ul>
			{patterns.offRole && (
				<div className="mt-4 flex flex-wrap items-center gap-2.5 rounded-md border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
					<span>
						<b className="text-sm text-win">{patterns.offRole.mainWinRate}%</b> on your main role
					</span>
					<span className="text-3xs uppercase tracking-wider opacity-70">vs</span>
					<span>
						<b className={cn("text-sm", patterns.offRole.offWinRate >= 50 ? "text-win" : "text-loss")}>{patterns.offRole.offWinRate}%</b> when autofilled / off-role · {patterns.offRole.offGames} games
					</span>
				</div>
			)}
		</PatternCard>
	);
}
