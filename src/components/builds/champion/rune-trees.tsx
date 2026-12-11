"use client";

import { usePerks } from "@/hooks/usePerks";
import { useRunes } from "@/hooks/useRunes";
import { type RuneStyle } from "@/lib/game/icon-helpers";
import { cn } from "@/lib/utils";
import { type Build } from "@/lib/validators/builds";
import { GameIcon, RuneIcon } from "./build-icons";

const ROW = "grid auto-cols-fr grid-flow-col place-items-center";

/** Name and four rows of equal height, so the two trees line up: keystones first on the left, stat shards last on the right. */
function Tree({ style, picked, keystones = false, children }: { style: RuneStyle | undefined; picked: number[]; keystones?: boolean; children?: React.ReactNode }) {
	return (
		<div className="mx-auto grid w-full max-w-60 grid-rows-[auto_repeat(4,minmax(3rem,1fr))] sm:grid-rows-[auto_repeat(4,minmax(4rem,1fr))]">
			<p className="flex items-center justify-center gap-2 pb-2 text-sm font-semibold text-foreground">
				<RuneIcon rune={style} className="size-5" />
				{style?.name}
			</p>
			{(style?.slots ?? []).slice(keystones ? 0 : 1).map((slot, i) => {
				const key = keystones && i === 0;
				return (
					<div key={i} className={cn(ROW, key && "border-b")}>
						{slot.map((rune) => (
							<RuneIcon key={rune.id} rune={rune} off={!picked.includes(rune.id)} className={key ? "size-9 sm:size-12" : "size-7 sm:size-9"} />
						))}
					</div>
				);
			})}
			{children}
		</div>
	);
}

/** Both rune trees with the chosen runes lit, and the three stat shards. */
export function RuneTrees({ runes }: { runes: NonNullable<Build["runes"]> }) {
	const { data } = useRunes();
	const { data: perks } = usePerks();
	return (
		<div className="grid h-full min-h-56 grid-cols-2 gap-4 sm:min-h-73 sm:gap-8">
			<Tree style={data?.styles.get(runes.primary)} picked={runes.primaryIds} keystones />
			<Tree style={data?.styles.get(runes.secondary)} picked={runes.secondaryIds}>
				<div className={cn(ROW, "border-t")}>
					{runes.shards.map((id, i) => (
						// The shard icons are drawn for a dark background
						<GameIcon key={i} src={perks?.get(id)?.icon} name={perks?.get(id)?.name} className="size-7 rounded-full border bg-[#0a0c15] sm:size-7.5" />
					))}
				</div>
			</Tree>
		</div>
	);
}
