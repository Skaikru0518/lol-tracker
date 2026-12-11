import { cn } from "@/lib/utils";
import { AbilityIcon } from "./build-icons";

/** Which ability to level at each of the first levels. */
export function SkillGrid({ championId, order }: { championId: string; order: string[] }) {
	return (
		<div className="grid gap-1.5" role="img" aria-label={`Skill order: ${order.join(", ")}`}>
			{["Q", "W", "E", "R"].map((key) => (
				<div key={key} className="grid items-center gap-0.5 sm:gap-1" style={{ gridTemplateColumns: `2.25rem repeat(${order.length}, minmax(0, 1fr))` }}>
					<AbilityIcon championId={championId} ability={key} className="size-6.5" />
					{order.map((ability, i) => (
						<span key={i} className="h-6.5 rounded bg-muted/60">
							{ability === key && (
								<span
									className={cn(
										"grid size-full place-items-center rounded text-3xs font-semibold tabular-nums sm:text-2xs motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-60 motion-safe:duration-200",
										key === "R" ? "bg-gold/30 text-gold" : "bg-primary/40 text-foreground",
									)}
								>
									{i + 1}
								</span>
							)}
						</span>
					))}
				</div>
			))}
		</div>
	);
}
