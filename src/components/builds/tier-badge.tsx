import { GRADE_COLORS, type Grade } from "@/lib/performance/grades";
import { cn } from "@/lib/utils";

export function TierBadge({ grade, className }: { grade: Grade; className?: string }) {
	const color = GRADE_COLORS[grade];
	return (
		<span
			className={cn("inline-grid place-items-center rounded-md border font-extrabold leading-none", className)}
			style={{ color, backgroundColor: `color-mix(in oklab, ${color} 16%, var(--card))`, borderColor: `color-mix(in oklab, ${color} 50%, transparent)` }}
		>
			{grade}
		</span>
	);
}
