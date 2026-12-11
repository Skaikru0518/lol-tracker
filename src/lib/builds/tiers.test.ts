import { describe, expect, it } from "vitest";
import { tierGrade } from "./tiers";

describe("tierGrade", () => {
	it("splits tier 1 at rank 3 and maps the rest one to one", () => {
		const cases: [number, number, string][] = [[1, 1, "S+"], [1, 3, "S+"], [1, 4, "S"], [2, 1, "A"], [3, 20, "B"], [4, 30, "C"], [5, 40, "D"]];
		for (const [tier, rank, grade] of cases) expect(tierGrade(tier, rank)).toBe(grade);
	});

	it("treats an unseen tier as the nearest end", () => {
		expect(tierGrade(0, 9)).toBe("S+");
		expect(tierGrade(6, 60)).toBe("D");
	});
});
