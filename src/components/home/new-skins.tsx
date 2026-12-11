"use client";

import { Panel, PanelHeader } from "@/components/ui/panel";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useNewSkins } from "@/hooks/useNewSkins";
import { rarityLabel } from "@/lib/home/new-skins";
import { SkinCard } from "./skin-card";

/** Skins released this patch as splash cards with their name and rarity. */
export function NewSkins() {
	const { data, isLoading, isError } = useNewSkins();

	return (
		<Panel>
			<PanelHeader title="New skins" actions={data && <span className="text-xs text-muted-foreground">Patch {data.patch}</span>} />
			{isLoading ? (
				<div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
					{Array.from({ length: 4 }).map((_, i) => (
						<Skeleton key={i} className="aspect-video" />
					))}
				</div>
			) : isError || !data || data.skins.length === 0 ? (
				<EmptyState title="No new skins this patch" />
			) : (
				<ul className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
					{data.skins.map((skin) => (
						<SkinCard key={skin.id} splash={skin.splash} name={skin.name}>
							{rarityLabel(skin.rarity) && <p className="text-2xs text-gold">{rarityLabel(skin.rarity)}</p>}
						</SkinCard>
					))}
				</ul>
			)}
		</Panel>
	);
}
