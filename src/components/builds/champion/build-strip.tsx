"use client";

import { ChevronRight } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { Skeleton } from "@/components/ui/skeleton";
import { useRunes } from "@/hooks/useRunes";
import { winRate } from "@/lib/builds/matchups";
import { cn } from "@/lib/utils";
import { type Build, type BuildOption, type Tally } from "@/lib/validators/builds";
import { WinRate } from "../win-rate";
import { AbilityIcon, ItemIcon, RuneIcon, SummonerSpellIcon } from "./build-icons";

const MIN_LATE_GAMES = 10;
export const FEW_GAMES = 50;

export function Games({ play }: { play: number }) {
	return <span className={cn("tabular-nums", play < FEW_GAMES ? "text-gold" : "text-muted-foreground")}>{play.toLocaleString("en-US")} games</span>;
}

function Node({ label, tally, games = false, className, children }: { label: string; tally?: Tally; games?: boolean; className?: string; children: React.ReactNode }) {
	return (
		<div className={className}>
			<div className="flex h-10 items-center gap-1.5 sm:h-13">{children}</div>
			<p className="mt-1.5 text-xs text-muted-foreground">{label}</p>
			{tally && (
				<p className="flex gap-2 text-xs">
					<WinRate value={winRate(tally)} />
					{games && <Games play={tally.play} />}
				</p>
			)}
		</div>
	);
}

const Then = () => <ChevronRight aria-hidden className="mt-4 hidden size-4 shrink-0 text-muted-foreground sm:block" />;

/** The whole build in one line: runes, spells and skills, then items in buying order. */
export function BuildStrip({
	championId,
	build,
	core,
	fresh,
}: {
	championId: string;
	build: Build;
	/** undefined while the core builds load, null without one. */
	core: BuildOption | null | undefined;
	fresh: { spells: number[]; items: number[] };
}) {
	const { data } = useRunes();
	const { runes, spells, skillMax, start, boots } = build;
	const taken = [...(core?.ids ?? []), ...(boots?.ids ?? [])];
	const worthIt = (options: BuildOption[]) => options.filter((o) => o.play >= MIN_LATE_GAMES && !taken.includes(o.ids[0])).slice(0, 3);
	const fourth = worthIt(build.fourth);
	const late = fourth.length > 0 ? fourth : worthIt(build.late);
	const isFresh = (id: number) => fresh.items.includes(id);

	return (
		<Panel className="grid lg:grid-cols-[auto_minmax(0,1fr)]">
			<div className="flex justify-between gap-3 border-b p-4 sm:justify-start sm:gap-7 lg:border-r lg:border-b-0 lg:p-5">
				{runes && (
					<Node label="Runes" tally={runes}>
						<RuneIcon rune={data?.runes.get(runes.primaryIds[0])} className="size-10 sm:size-12" />
						<RuneIcon rune={data?.styles.get(runes.secondary)} className="size-5 sm:size-6.5" />
					</Node>
				)}
				{spells && (
					<Node label="Spells" tally={spells}>
						{spells.ids.map((id) => (
							<SummonerSpellIcon key={id} id={id} fresh={fresh.spells.includes(id)} className="size-8 sm:size-10" />
						))}
					</Node>
				)}
				{skillMax && (
					<Node label="Max first">
						{skillMax.keys.map((key, i) => (
							<span key={key} className="flex items-center gap-1.5">
								{i > 0 && <ChevronRight aria-hidden className="size-3 text-muted-foreground" />}
								<AbilityIcon championId={championId} ability={key} className="size-8 sm:size-10" />
							</span>
						))}
					</Node>
				)}
			</div>
			<div className="grid grid-cols-[auto_1fr] gap-x-7 gap-y-4 p-4 sm:flex sm:justify-between sm:gap-3 lg:p-5">
				{start && (
					<>
						<Node label="Start" tally={start}>
							{start.ids.map((id, i) => (
								<ItemIcon key={i} id={id} fresh={isFresh(id)} className="size-9 sm:size-11" />
							))}
						</Node>
						<Then />
					</>
				)}
				{boots && (
					<>
						<Node label="Boots" tally={boots}>
							{boots.ids.map((id) => (
								<ItemIcon key={id} id={id} fresh={isFresh(id)} className="size-9 sm:size-11" />
							))}
						</Node>
						<Then />
					</>
				)}
				{core === undefined ? (
					<Node label="Core" className="max-sm:col-span-2">
						<Skeleton className="h-10 w-34 sm:h-13 sm:w-43" />
					</Node>
				) : (
					core && (
						<Node key={core.ids.join()} label="Core" tally={core} games className="max-sm:col-span-2">
							{core.ids.map((id, i) => (
								<span key={i} className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1.5 motion-safe:fill-mode-both motion-safe:duration-200" style={{ animationDelay: `${i * 40}ms` }}>
									<ItemIcon id={id} fresh={isFresh(id)} className="block size-10 border-primary/75 sm:size-13" />
								</span>
							))}
						</Node>
					)
				)}
				{late.length > 0 && (
					<>
						{core !== null && <Then />}
						<div className="max-sm:col-span-2">
							<div className="flex gap-2.5">
								{late.map((option) => (
									<div key={option.ids[0]} className="grid justify-items-center gap-1 text-2xs">
										<ItemIcon id={option.ids[0]} className="size-8" />
										<WinRate value={winRate(option)} />
									</div>
								))}
							</div>
							<p className="mt-1 text-xs text-muted-foreground">{fourth.length > 0 ? "4th item" : "Also built"}</p>
						</div>
					</>
				)}
			</div>
		</Panel>
	);
}
