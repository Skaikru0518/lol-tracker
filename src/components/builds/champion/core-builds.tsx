import { ChevronRight } from "lucide-react";
import { winRate } from "@/lib/builds/matchups";
import { cn } from "@/lib/utils";
import { type BuildOption } from "@/lib/validators/builds";
import { WinRate } from "../win-rate";
import { ItemIcon } from "./build-icons";
import { Games } from "./build-strip";

/** Core builds to choose from; the chosen one shows in the strip. */
export function CoreBuilds({ cores, selected, onSelect, fresh }: { cores: BuildOption[]; selected: number; onSelect: (index: number) => void; fresh: number[] }) {
	return (
		<div className="grid gap-1 p-2">
			{cores.map((core, i) => (
				<button
					key={core.ids.join()}
					type="button"
					onClick={() => onSelect(i)}
					aria-pressed={i === selected}
					className={cn("flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 rounded-lg border px-2.5 py-1.5", i === selected ? "border-primary/50 bg-primary/15" : "border-transparent hover:bg-muted")}
				>
					<span className="flex items-center gap-1">
						{core.ids.map((id, j) => (
							<span key={j} className="flex items-center gap-1">
								{j > 0 && <ChevronRight aria-hidden className="size-3.5 text-muted-foreground" />}
								<ItemIcon id={id} fresh={fresh.includes(id)} className="size-8.5" />
							</span>
						))}
					</span>
					<span className="flex gap-3 text-xs">
						<WinRate value={winRate(core)} />
						<Games play={core.play} />
					</span>
				</button>
			))}
		</div>
	);
}
