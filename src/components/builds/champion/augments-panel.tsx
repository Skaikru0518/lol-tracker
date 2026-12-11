import { EmptyState } from "@/components/ui/empty-state";
import IconTooltip from "@/components/ui/icon-tooltip";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { Skeleton } from "@/components/ui/skeleton";
import { useAugments } from "@/hooks/useAugments";
import { type Augment } from "@/lib/validators/builds";
import { UNAVAILABLE } from "./champion-list-panel";

const PER_RARITY = 5;
const RARITIES = [
	{ key: "kPrismatic", label: "Prismatic", color: "text-primary" },
	{ key: "kGold", label: "Gold", color: "text-gold" },
	{ key: "kSilver", label: "Silver", color: "text-muted-foreground" },
];

/** The champion's best augments in ARAM: Mayhem by rarity, in OP.GG's order. */
export function AugmentsPanel({ augments }: { augments: Augment[] | null }) {
	const { data: info, isError } = useAugments(!!augments?.length);

	function body() {
		if (!augments || isError) return <EmptyState title="Unavailable right now" description={UNAVAILABLE} />;
		if (augments.length === 0) return <EmptyState title="Not enough games yet" />;
		return (
			<div className="grid gap-x-4 gap-y-5 sm:grid-cols-3">
				{RARITIES.map(({ key, label, color }) => (
					<div key={key} className="min-w-0">
						<h3 className={`mb-2 text-xs font-semibold ${color}`}>{label}</h3>
						{!info ? (
							<Skeleton className="h-45" />
						) : (
							<ul className="space-y-1.5">
								{augments
									.filter((a) => info.get(a.id)?.rarity === key)
									.slice(0, PER_RARITY)
									.map((a) => (
										<li key={a.id}>
											<IconTooltip
												label={
													<div className="max-w-64">
														<p className="font-semibold">{a.name}</p>
														{a.description && <p className="mt-0.5">{a.description}</p>}
													</div>
												}
											>
												<button type="button" className="flex h-7.5 w-full items-center gap-2 text-left text-xs font-medium text-foreground">
													{/* The augment icons are drawn for a dark background */}
													<img src={info.get(a.id)?.icon} alt="" className="size-7.5 shrink-0 rounded-md border bg-[#0a0c15]" />
													<span className="truncate">{a.name}</span>
												</button>
											</IconTooltip>
										</li>
									))}
							</ul>
						)}
					</div>
				))}
			</div>
		);
	}

	return (
		<Panel>
			<PanelHeader title="Augments" actions={<span className="text-xs text-muted-foreground">ARAM: Mayhem</span>} />
			<PanelBody>{body()}</PanelBody>
		</Panel>
	);
}
