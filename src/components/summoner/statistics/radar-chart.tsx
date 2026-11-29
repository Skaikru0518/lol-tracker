import { radarPoints } from "@/lib/statistics/radar";
import { CATEGORIES, CATEGORY_LABELS, type CategoryId } from "@/lib/performance/weights";

const RADIUS = 80;
const RINGS = [100, 66, 33];
const LABEL_RADIUS = 88;
const SIDE_GAP = 6;

/** Hexagon of the six category scores in their fixed order. */
export function RadarChart({ scores }: { scores: Record<CategoryId, number> }) {
	const axis = (i: number) => (Math.PI * 2 * i) / CATEGORIES.length - Math.PI / 2;
	return (
		<svg viewBox="-140 -105 280 210" className="h-48 w-64 max-w-full shrink-0" role="img" aria-label="Category scores">
			<g fill="none" className="stroke-border">
				{RINGS.map((r) => (
					<polygon key={r} points={radarPoints(Array(CATEGORIES.length).fill(r), RADIUS)} />
				))}
				{CATEGORIES.map((id, i) => (
					<line key={id} x1="0" y1="0" x2={Math.cos(axis(i)) * RADIUS} y2={Math.sin(axis(i)) * RADIUS} />
				))}
			</g>
			<polygon points={radarPoints(CATEGORIES.map((id) => scores[id]), RADIUS)} className="fill-primary/30 stroke-primary" strokeWidth="2" />
			<g className="fill-muted-foreground" fontSize="9">
				{CATEGORIES.map((id, i) => {
					const cos = Math.cos(axis(i));
					// Side labels hang outward from their corner so they never sit on the hexagon
					const side = Math.abs(cos) < 0.1 ? 0 : Math.sign(cos);
					return (
						<text
							key={id}
							x={cos * LABEL_RADIUS + side * SIDE_GAP}
							y={Math.sin(axis(i)) * LABEL_RADIUS + (side === 0 ? (Math.sin(axis(i)) > 0 ? 9 : -2) : 3)}
							textAnchor={side === 0 ? "middle" : side > 0 ? "start" : "end"}
						>
							{CATEGORY_LABELS[id]}
						</text>
					);
				})}
			</g>
		</svg>
	);
}
