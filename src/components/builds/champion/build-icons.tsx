"use client";

import IconTooltip from "@/components/ui/icon-tooltip";
import { useChampionSpells } from "@/hooks/useChampionSpells";
import { useDDragonVersion } from "@/hooks/useDDragonVersion";
import { useItems } from "@/hooks/useItems";
import { getItemIcon, getRuneIcon, getSpellIcon, getSummonerSpellIcon, getSummonerSpellName, type RuneData } from "@/lib/game/icon-helpers";
import { cn } from "@/lib/utils";

const FRESH = "border-gold ring-1 ring-gold/50";

/** Icon with its name on hover; a muted block while the address is unknown. */
export function GameIcon({ src, name, className }: { src: string | null | undefined; name: string | null | undefined; className?: string }) {
	if (!src) return <span className={cn("inline-block shrink-0 rounded-md bg-muted", className)} />;
	const image = <img src={src} alt={name ?? ""} className={cn("shrink-0 rounded-md transition-transform duration-150 hover:scale-110 motion-reduce:transition-none", name && "cursor-pointer", className)} />;
	return name ? <IconTooltip label={name}>{image}</IconTooltip> : image;
}

export function ItemIcon({ id, fresh = false, className }: { id: number; fresh?: boolean; className?: string }) {
	const { data: version } = useDDragonVersion();
	const { data: items } = useItems();
	return <GameIcon src={version && getItemIcon(version, id)} name={items?.get(id)} className={cn("border", className, fresh && FRESH)} />;
}

export function SummonerSpellIcon({ id, fresh = false, className }: { id: number; fresh?: boolean; className?: string }) {
	const { data: version } = useDDragonVersion();
	return <GameIcon src={version && getSummonerSpellIcon(version, id)} name={getSummonerSpellName(id)} className={cn("border", className, fresh && FRESH)} />;
}

export function RuneIcon({ rune, off = false, className }: { rune: Pick<RuneData, "icon" | "name"> | undefined; off?: boolean; className?: string }) {
	return <GameIcon src={rune && getRuneIcon(rune.icon)} name={rune?.name} className={cn("rounded-full", off && "opacity-30 grayscale", className)} />;
}

const KEYS = ["Q", "W", "E", "R"];

export function AbilityIcon({ championId, ability, className }: { championId: string; ability: string; className?: string }) {
	const { data: version } = useDDragonVersion();
	const { data } = useChampionSpells(version, championId);
	const file = data?.spells[KEYS.indexOf(ability)];
	return (
		<span className={cn("relative inline-block shrink-0", className)}>
			{version && file ? <img src={getSpellIcon(version, file)} alt={ability} className="size-full rounded-md" /> : <span className="block size-full rounded-md bg-muted" />}
			<span className="absolute -right-1 -bottom-1 min-w-4 rounded bg-background px-0.5 text-center text-3xs leading-4 font-bold text-foreground" aria-hidden>
				{ability}
			</span>
		</span>
	);
}
