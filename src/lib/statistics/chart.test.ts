import { describe, expect, it } from "vitest";
import { divergingLabel } from "./chart";

const frame = { center: 230, scale: 3.4, min: 70, max: 416 };

describe("divergingLabel", () => {
	it("sits past the bar end when it fits", () => {
		expect(divergingLabel(60, frame)).toEqual({ x: 230 + 34 + 6, anchor: "start" });
		expect(divergingLabel(40, frame)).toEqual({ x: 230 - 34 - 6, anchor: "end" });
	});

	it("never runs into the row labels on the left", () => {
		expect(divergingLabel(0, frame)).toEqual({ x: 236, anchor: "start" });
	});

	it("never runs past the right edge", () => {
		expect(divergingLabel(100, frame)).toEqual({ x: 416, anchor: "end" });
	});
});
