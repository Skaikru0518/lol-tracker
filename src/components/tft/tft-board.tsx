import { Star } from "lucide-react";
import { traitName, type TftTrait, type TftUnit } from "@/lib/tft/data";
import { cn } from "@/lib/utils";

export type Look = { name: string; icon: string | null };
export type Lookup = { unit: (key: string) => Look; item: (key: string) => Look };

// Riot's trait styles: 1 bronze, 2 silver, 3 gold, 4 prismatic, 5 unique
const STYLE_COLORS = ["", "#c0855b", "#a8b2bd", "#f5c542", "#c084fc", "#fb923c"];
const STAR_COLORS = ["", "#a8b2bd", "#c0c8d2", "#f5c542", "#34d3c3"];

function Initials({ name, className }: { name: string; className?: string }) {
	return <span className={cn("grid place-items-center bg-muted font-bold text-muted-foreground", className)}>{name.slice(0, 2)}</span>;
}

/** Active traits as chips in their style's colour. */
export function TraitChips({ traits }: { traits: TftTrait[] }) {
	return (
		<ul className="flex flex-wrap gap-1">
			{traits.map((t) => (
				<li
					key={t.key}
					className="rounded border px-1.5 py-0.5 text-2xs font-semibold"
					style={{ color: STYLE_COLORS[t.style], borderColor: `color-mix(in oklab, ${STYLE_COLORS[t.style]} 45%, transparent)` }}
				>
					{t.units} {traitName(t.key)}
				</li>
			))}
		</ul>
	);
}

/** A board's units: stars over the icon, items under it. */
export function UnitRow({ units, lookup }: { units: TftUnit[]; lookup: Lookup }) {
	return (
		<ul className="flex flex-wrap gap-1.5">
			{units.map((u, i) => {
				const unit = lookup.unit(u.key);
				return (
					<li key={`${u.key}-${i}`} className="flex w-11 flex-col items-center gap-0.5" title={unit.name}>
						<span className="flex h-2.5" style={{ color: STAR_COLORS[u.stars] }} aria-label={`${u.stars} star`}>
							{Array.from({ length: u.stars }, (_, s) => (
								<Star key={s} className="size-2.5 fill-current" strokeWidth={0} />
							))}
						</span>
						{unit.icon ? (
							<img src={unit.icon} alt={unit.name} width={44} height={44} loading="lazy" className="size-11 rounded-md border" />
						) : (
							<Initials name={unit.name} className="size-11 rounded-md border text-xs" />
						)}
						<span className="flex h-3.5 gap-px">
							{u.items.map((key, j) => {
								const item = lookup.item(key);
								return item.icon ? (
									<img key={j} src={item.icon} alt={item.name} title={item.name} width={14} height={14} loading="lazy" className="size-3.5 rounded-sm" />
								) : (
									<Initials key={j} name={item.name} className="size-3.5 rounded-sm text-[0.45rem]" />
								);
							})}
						</span>
					</li>
				);
			})}
		</ul>
	);
}
