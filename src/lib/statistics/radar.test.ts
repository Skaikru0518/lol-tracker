import { describe, expect, it } from "vitest";
import { radarPoints } from "./radar";

describe("radarPoints", () => {
	it("puts the first value straight up", () => {
		expect(radarPoints([100, 0, 0, 0, 0, 0], 80).startsWith("0,-80 ")).toBe(true);
	});

	it("draws a regular hexagon for equal values", () => {
		expect(radarPoints(Array(6).fill(50), 80)).toBe("0,-40 34.64,-20 34.64,20 0,40 -34.64,20 -34.64,-20");
	});
});
