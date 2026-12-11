import { timeAgo } from "@/lib/shared/format";
import { cn } from "@/lib/utils";

/** `… · updated 5h ago · Data from OP.GG`, linking to the matching OP.GG page. */
export function SourceLine({ parts, fetchedAt, championId, className }: { parts: (string | null | undefined)[]; fetchedAt: number | null | undefined; championId?: string; className?: string }) {
	const href = championId ? `https://op.gg/lol/champions/${championId.toLowerCase()}/build` : "https://op.gg/lol/champions";
	const text = [...parts, fetchedAt && `updated ${timeAgo(fetchedAt).toLowerCase()}`].filter(Boolean).join(" · ");
	return (
		<p className={cn("text-xs text-muted-foreground", className)}>
			{text && `${text} · `}
			<a href={href} target="_blank" rel="noreferrer" className="text-foreground transition-colors hover:text-primary">
				Data from <span className="font-semibold">OP.GG</span> ↗
			</a>
		</p>
	);
}
