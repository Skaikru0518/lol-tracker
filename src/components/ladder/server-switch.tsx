import Link from "next/link";
import { PLATFORM_LIST, PLATFORMS, type Platform } from "@/lib/game/platforms";
import { cn } from "@/lib/utils";

/** Compact EUNE/EUW switch linking to each server's leaderboard. */
export function ServerSwitch({ value }: { value: Platform }) {
	return (
		<div className="flex rounded-lg border bg-card/80 p-1 backdrop-blur-sm">
			{PLATFORM_LIST.map((p) => (
				<Link
					key={p}
					href={`/leaderboard/${p}`}
					aria-current={p === value ? "page" : undefined}
					className={cn(
						"rounded-md px-3 py-1 text-xs font-semibold transition-colors",
						p === value ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
					)}
				>
					{PLATFORMS[p].label}
				</Link>
			))}
		</div>
	);
}
