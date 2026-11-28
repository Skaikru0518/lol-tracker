import Link from "next/link";
import { PLATFORM_LIST, PLATFORMS, type Platform } from "@/lib/game/platforms";
import { cn } from "@/lib/utils";

/** EUNE/EUW tabs: links when `hrefFor` is given (the leaderboard page), buttons otherwise (the home card). */
export function ServerTabs({ value, onChange, hrefFor }: { value: Platform; onChange?: (p: Platform) => void; hrefFor?: (p: Platform) => string }) {
	return (
		<div className="grid grid-cols-2 border-b">
			{PLATFORM_LIST.map((p) => {
				const className = cn(
					"flex items-center justify-center border-b-2 py-2.5 text-sm font-semibold transition-colors",
					p === value ? "border-primary bg-accent/30 text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
				);
				const label = PLATFORMS[p].label;
				return hrefFor ? (
					<Link key={p} href={hrefFor(p)} className={className} aria-current={p === value ? "page" : undefined}>
						{label}
					</Link>
				) : (
					<button key={p} type="button" onClick={() => onChange?.(p)} className={className} aria-pressed={p === value}>
						{label}
					</button>
				);
			})}
		</div>
	);
}
