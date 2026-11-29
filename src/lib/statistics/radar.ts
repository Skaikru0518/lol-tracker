const round = (n: number) => Math.round(n * 100) / 100 || 0;

/** SVG polygon points for 0–100 values on evenly spaced axes, the first pointing straight up, clockwise. */
export function radarPoints(values: number[], radius: number): string {
	return values
		.map((value, i) => {
			const angle = (Math.PI * 2 * i) / values.length - Math.PI / 2;
			const r = (Math.min(Math.max(value, 0), 100) / 100) * radius;
			return `${round(Math.cos(angle) * r)},${round(Math.sin(angle) * r)}`;
		})
		.join(" ");
}
