import { cn } from "@/lib/utils";

/** Win rate in percent, green from 50 up; a dash without games. */
export function WinRate({ value, digits = 1, className }: { value: number | null; digits?: number; className?: string }) {
	if (value === null) return <span className={cn("text-muted-foreground", className)}>—</span>;
	return <span className={cn("font-semibold tabular-nums", value >= 50 ? "text-win" : "text-loss", className)}>{value.toFixed(digits)}%</span>;
}
