"use client";

import { usePerks } from "@/hooks/usePerks";
import { useRunes } from "@/hooks/useRunes";
import { type RuneStyle } from "@/lib/game/icon-helpers";
import { cn } from "@/lib/utils";
import { type Build } from "@/lib/validators/builds";
import { GameIcon, RuneIcon } from "./build-icons";

function Tree({ style, picked, keystones }: { style: RuneStyle | undefined; picked: number[]; keystones: boolean }) {
	return (
		<div>
			<p className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
				<RuneIcon rune={style} className="size-5" />
				{style?.name}
			</p>
			{(style?.slots ?? []).slice(keystones ? 0 : 1).map((slot, i) => {
				const key = keystones && i === 0;
				return (
					<div key={i} className={cn("mb-3 flex gap-2 sm:mb-4 sm:gap-3.5", key && "border-b pb-3")}>
						{slot.map((rune) => (
							<RuneIcon key={rune.id} rune={rune} off={!picked.includes(rune.id)} className={key ? "size-9 sm:size-12" : "size-7 sm:size-9"} />
						))}
					</div>
				);
			})}
		</div>
	);
}

/** Both rune trees with the chosen runes lit, and the three stat shards. */
export function RuneTrees({ runes }: { runes: NonNullable<Build["runes"]> }) {
	const { data } = useRunes();
	const { data: perks } = usePerks();
	return (
		<div className="flex min-h-56 justify-evenly gap-4 sm:min-h-68 sm:gap-8">
			<Tree style={data?.styles.get(runes.primary)} picked={runes.primaryIds} keystones />
			<div>
				<Tree style={data?.styles.get(runes.secondary)} picked={runes.secondaryIds} keystones={false} />
				<div className="flex gap-2 sm:gap-3">
					{runes.shards.map((id, i) => (
						// The shard icons are drawn for a dark background
						<GameIcon key={i} src={perks?.get(id)?.icon} name={perks?.get(id)?.name} className="size-7 rounded-full border bg-[#0a0c15] sm:size-7.5" />
					))}
				</div>
			</div>
		</div>
	);
}
