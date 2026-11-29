const GAP = 6;

/** Where a diverging bar's value label goes: past the bar end, or flipped to the other side of the centre when it would leave the frame. */
export function divergingLabel(winRate: number, { center, scale, min, max }: { center: number; scale: number; min: number; max: number }): { x: number; anchor: "start" | "end" } {
	const end = center + (winRate - 50) * scale;
	if (winRate >= 50) return end + GAP > max - 40 ? { x: max, anchor: "end" } : { x: end + GAP, anchor: "start" };
	return end - GAP < min + 40 ? { x: center + GAP, anchor: "start" } : { x: end - GAP, anchor: "end" };
}
