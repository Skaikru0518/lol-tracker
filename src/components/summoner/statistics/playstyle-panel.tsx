import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { EmptyState } from "@/components/ui/empty-state";
import { getRoleIcon } from "@/lib/game/icon-helpers";
import { ROLE_LABELS } from "@/lib/performance/roles";
import { CATEGORY_LABELS, type CategoryId } from "@/lib/performance/weights";
import { factText } from "@/lib/statistics/facts";
import { cn } from "@/lib/utils";
import { type Fact, type PlaystylePayload } from "@/lib/validators/statistics";
import { CategoryBars } from "@/components/shared/performance/category-bars";
import { RadarChart } from "@/components/shared/performance/radar-chart";

function FactList({ title, facts, up, role }: { title: string; facts: Fact[]; up: boolean; role: PlaystylePayload["role"] }) {
	return (
		<div className="grid gap-1.5">
			<span className={cn("text-3xs font-bold tracking-wider", up ? "text-win" : "text-loss")}>{title}</span>
			{facts.map((f) => (
				<div key={f.category} className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
					<span
						className={cn(
							"shrink-0 rounded-full border px-2 py-0.5 text-2xs font-semibold",
							up ? "border-win/40 bg-win/10 text-win" : "border-loss/40 bg-loss/10 text-loss",
						)}
					>
						{CATEGORY_LABELS[f.category]}
					</span>
					<span className="truncate">{factText(f, role)}</span>
				</div>
			))}
		</div>
	);
}

export function PlaystylePanel({ playstyle, analysed }: { playstyle: PlaystylePayload | null; analysed: number }) {
	return (
		<Panel className="relative isolate">
			<div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(40%_90%_at_12%_40%,color-mix(in_oklab,var(--primary)_16%,transparent),transparent_70%)]" />
			<PanelHeader
				title="Playstyle"
				actions={
					playstyle && (
						<span className="flex items-center gap-1.5 text-xs text-muted-foreground">
							<img src={getRoleIcon(playstyle.role)} alt="" width={16} height={16} className="size-4" />
							{ROLE_LABELS[playstyle.role]} main · {playstyle.scoredGames} of {analysed} games · vs. other {ROLE_LABELS[playstyle.role]} players · 65 = average
						</span>
					)
				}
			/>
			{playstyle ? (
				<PanelBody className="grid items-center gap-6 md:grid-cols-[auto_1fr] lg:grid-cols-[auto_1fr_1fr]">
					<div className="justify-self-center">
						<RadarChart scores={Object.fromEntries(playstyle.categories.map((c) => [c.id, c.score])) as Record<CategoryId, number>} />
					</div>
					<CategoryBars categories={playstyle.categories} />
					<div className="grid gap-3 md:col-span-2 lg:col-span-1">
						<FactList title="▲ STRENGTHS" facts={playstyle.strengths} up role={playstyle.role} />
						<FactList title="▼ WORK ON" facts={playstyle.weaknesses} up={false} role={playstyle.role} />
					</div>
				</PanelBody>
			) : (
				<EmptyState title="Not enough scored games yet" description="Playstyle needs 5+ scored ranked games on your main role." />
			)}
		</Panel>
	);
}
