"use client";

import { Panel, PanelHeader } from "@/components/ui/panel";
import { Skeleton } from "@/components/ui/skeleton";
import { useChampions } from "@/hooks/useChampions";
import { useSkinSales } from "@/hooks/useSkinSales";
import { getChampionSplash } from "@/lib/game/icon-helpers";
import { SkinCard } from "./skin-card";

const GRID = "grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-5";

// In UTC: OP.GG dates the end to midnight UTC, which is still the day before in America
const endDate = (time: number) => new Date(time).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

/** This week's discounted skins; not shown at all while no sale is known. */
export function SkinSales() {
	const { data, isLoading } = useSkinSales();
	const { data: champions, isPending } = useChampions();
	const loading = isLoading || isPending;
	const skins = (data?.skins ?? []).filter((s) => isPending || champions?.[s.championId]);
	if (!isLoading && skins.length === 0) return null;

	return (
		<Panel>
			<PanelHeader
				title="Skins on sale"
				actions={
					skins.length > 0 && (
						<span className="text-right text-xs text-muted-foreground">
							Ends {endDate(Math.min(...skins.map((s) => s.endsAt)))} ·{" "}
							<a href="https://op.gg" target="_blank" rel="noreferrer" className="text-foreground transition-colors hover:text-primary">
								Data from <span className="font-semibold">OP.GG</span> ↗
							</a>
						</span>
					)
				}
			/>
			<ul className={GRID}>
				{loading || !champions
					? Array.from({ length: skins.length || 15 }).map((_, i) => <Skeleton key={i} className="aspect-video" />)
					: skins.map((s) => (
							<SkinCard key={`${s.championId}-${s.skin}`} splash={getChampionSplash(champions[s.championId].id, s.skin)} name={s.name}>
								<p className="flex items-baseline gap-1.5 text-xs tabular-nums">
									<span className="font-semibold text-gold">{s.price} RP</span>
									{s.original && <s className="text-2xs text-foreground/70">{s.original}</s>}
									<span className="ml-auto text-2xs font-semibold text-win">-{s.percentOff}%</span>
								</p>
							</SkinCard>
						))}
			</ul>
		</Panel>
	);
}
