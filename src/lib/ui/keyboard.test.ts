import { describe, expect, it } from "vitest";
import { stepActive } from "./keyboard";

describe("stepActive", () => {
	it("moves down and up through the list and wraps at both ends", () => {
		expect(stepActive(-1, 3, 1)).toBe(0);
		expect(stepActive(2, 3, 1)).toBe(0);
		expect(stepActive(-1, 3, -1)).toBe(2);
		expect(stepActive(0, 3, -1)).toBe(2);
	});

	it("selects nothing in an empty list", () => {
		expect(stepActive(1, 0, 1)).toBe(-1);
	});
});
