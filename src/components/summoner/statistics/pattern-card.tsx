import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";

/** A Patterns card: game count in the header, then the finding, a sub-line and the chart. */
export function PatternCard({ title, games, headline, detail, sub, children }: { title: string; games: number; headline: React.ReactNode; detail: string; sub: React.ReactNode; children: React.ReactNode }) {
	return (
		<Panel>
			<PanelHeader title={title} actions={<span className="rounded-full border px-2 py-0.5 text-3xs text-muted-foreground">{games} games</span>} />
			<PanelBody>
				<div className="flex flex-wrap items-baseline gap-2">
					<span className="text-2xl font-bold leading-none">{headline}</span>
					<span className="text-xs text-muted-foreground">{detail}</span>
				</div>
				<p className="mb-3 mt-1 text-2xs text-muted-foreground">{sub}</p>
				{children}
			</PanelBody>
		</Panel>
	);
}

export const MIN_BAR_GAMES = 3;
