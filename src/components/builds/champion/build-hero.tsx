import { HeroBanner } from "@/components/ui/hero-banner";
import { Skeleton } from "@/components/ui/skeleton";
import { getChampionIcon, getChampionSplash } from "@/lib/game/icon-helpers";
import { cn } from "@/lib/utils";

export interface HeroStat {
	label: string;
	value: string;
	tone?: "win" | "loss";
}

/** Large splash with the champion's name on the left and the headline numbers on the right. */
export function BuildHero({
	championId,
	version,
	badge,
	heading,
	nickname,
	source,
	stats,
}: {
	championId: string;
	version: string;
	badge: React.ReactNode;
	heading: React.ReactNode;
	nickname: string | undefined;
	source: React.ReactNode;
	/** null while loading. */
	stats: HeroStat[] | null;
}) {
	return (
		<HeroBanner splashUrl={getChampionSplash(championId)} objectPosition="center 16%" fade art className="flex min-h-76 items-end sm:min-h-96">
			<div className="mx-auto flex w-full max-w-6xl flex-wrap items-end gap-4 px-4 pb-5 sm:flex-nowrap sm:pb-6">
				<div className="relative size-15 shrink-0 sm:size-22">
					<img src={getChampionIcon(version, championId)} alt="" className="size-full rounded-xl border-2 border-primary/70" />
					{badge}
				</div>
				<div className="min-w-0 flex-1">
					<h1 className="text-2xl leading-tight font-bold tracking-tight text-foreground sm:text-4xl">{heading}</h1>
					{nickname && <p className="mb-0.5 text-sm font-medium text-primary sm:text-base dark:text-[color-mix(in_oklab,var(--primary)_60%,white)]">{nickname}</p>}
					{source}
				</div>
				<dl className="flex w-full justify-between gap-2 sm:w-auto sm:gap-7">
					{stats === null
						? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-10 w-14" />)
						: stats.map(({ label, value, tone }) => (
								<div key={label} className="flex flex-col-reverse">
									<dt className="text-xs text-muted-foreground">{label}</dt>
									<dd className={cn("text-lg font-bold tabular-nums sm:text-2xl sm:leading-7", tone === "win" ? "text-win" : tone === "loss" ? "text-loss" : "text-foreground")}>{value}</dd>
								</div>
							))}
				</dl>
			</div>
		</HeroBanner>
	);
}
