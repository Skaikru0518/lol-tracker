import { ChevronDown, ChevronUp } from "lucide-react";
import Link from "next/link";
import { championSlug } from "@/lib/builds/champions";
import { getChampionIcon } from "@/lib/game/icon-helpers";
import { type Grade } from "@/lib/performance/grades";
import { cn } from "@/lib/utils";
import { type TierEntry } from "@/lib/validators/builds";
import { TierBadge } from "./tier-badge";
import { WinRate } from "./win-rate";

const MIN_MOVE = 5;
const FADE = ["opacity-100", "opacity-60", "opacity-30"];

/** Three stacked chevrons, fading from top to bottom. */
export function MoveArrows({ up, className }: { up: boolean; className?: string }) {
	const Chevron = up ? ChevronUp : ChevronDown;
	return (
		<span className={cn("flex flex-col", up ? "text-win" : "text-loss", className)} aria-hidden>
			{FADE.map((fade) => (
				<Chevron key={fade} className={cn("-my-1 size-3.5", fade)} strokeWidth={3.5} />
			))}
		</span>
	);
}

function Tile({ entry, href, championId, version, digits }: { entry: TierEntry; href: string; championId: string | undefined; version: string; digits: number }) {
	const moved = entry.moved !== null && Math.abs(entry.moved) >= MIN_MOVE ? entry.moved : null;
	return (
		<Link href={href} prefetch={false} className="group flex flex-col items-center gap-0.5 rounded-lg border border-transparent py-2 sm:px-1 transition-colors hover:border-primary/50 hover:bg-card">
			<span className="relative mb-1 size-12" title={moved === null ? undefined : `Moved ${moved > 0 ? "up" : "down"} since the last patch`}>
				<span className="block size-full overflow-hidden rounded-lg bg-muted">
					{championId && (
						<img src={getChampionIcon(version, championId)} alt="" width={48} height={48} loading="lazy" className="size-full transition-transform duration-300 group-hover:scale-106 motion-reduce:transition-none" />
					)}
				</span>
				{moved !== null && (
					<>
						<MoveArrows up={moved > 0} className="absolute -top-2 -right-2 rounded-md bg-background py-1 ring-1 ring-border" />
						<span className="sr-only">{moved > 0 ? "Moved up" : "Moved down"} since the last patch</span>
					</>
				)}
			</span>
			<span className="max-w-full truncate text-xs font-medium text-foreground">{entry.name}</span>
			<span className="text-2xs">
				<WinRate value={entry.winRate} digits={digits} />
			</span>
		</Link>
	);
}

/** One tier of the list: its badge, then its champions in rank order. */
export function TierRow({
	grade,
	entries,
	hrefFor,
	championIds,
	version,
	digits,
}: {
	grade: Grade;
	entries: TierEntry[];
	hrefFor: (slug: string) => string;
	championIds: Map<string, string>;
	version: string;
	digits: number;
}) {
	return (
		<section className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-3 border-b py-4 last:border-0 sm:grid-cols-[2.75rem_minmax(0,1fr)] sm:gap-4" aria-label={`${grade} tier`}>
			<TierBadge grade={grade} className="size-9 sm:size-11 sm:text-lg" />
			<div className="grid grid-cols-[repeat(auto-fill,minmax(4rem,1fr))] gap-1 sm:grid-cols-[repeat(auto-fill,minmax(5.25rem,1fr))] sm:gap-2">
				{entries.map((entry) => (
					<Tile key={entry.name} entry={entry} href={hrefFor(championSlug(entry.name))} championId={championIds.get(entry.name)} version={version} digits={digits} />
				))}
			</div>
		</section>
	);
}
