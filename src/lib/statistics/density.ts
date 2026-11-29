/** Gaussian kernel density of `values`, sampled at `steps + 1` evenly spaced points from `from` to `to`. */
export function densityCurve(values: number[], { from, to, steps, bandwidth }: { from: number; to: number; steps: number; bandwidth: number }): { x: number; y: number }[] {
	return Array.from({ length: steps + 1 }, (_, i) => {
		const x = from + ((to - from) * i) / steps;
		const y = values.reduce((sum, v) => sum + Math.exp(-0.5 * ((x - v) / bandwidth) ** 2), 0) / Math.max(values.length, 1);
		return { x: Math.round(x * 1000) / 1000, y };
	});
}
