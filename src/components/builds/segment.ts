import { cn } from "@/lib/utils";

export const SEGMENT = "flex gap-0.5 rounded-lg border bg-card/80 p-1 backdrop-blur-sm";

export function segmentButton(active: boolean): string {
	return cn(
		"flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-semibold disabled:pointer-events-none disabled:opacity-35 sm:px-2.5",
		active ? "bg-primary/35 text-foreground" : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
	);
}
