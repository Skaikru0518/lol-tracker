import { describe, expect, it } from "vitest";
import { densityCurve } from "./density";

describe("densityCurve", () => {
	it("peaks at the value it is built from", () => {
		const points = densityCurve([1, 1, 1], { from: -3, to: 3, steps: 60, bandwidth: 0.6 });
		const peak = points.reduce((a, b) => (b.y > a.y ? b : a));
		expect(peak.x).toBeCloseTo(1, 1);
	});

	it("spans the range with evenly spaced points", () => {
		const points = densityCurve([0], { from: -2, to: 2, steps: 4, bandwidth: 0.5 });
		expect(points.map((p) => p.x)).toEqual([-2, -1, 0, 1, 2]);
		expect(points[2].y).toBeGreaterThan(points[0].y);
	});

	it("is flat zero without values", () => {
		expect(densityCurve([], { from: 0, to: 1, steps: 2, bandwidth: 1 }).every((p) => p.y === 0)).toBe(true);
	});
});
