import { describe, expect, it } from "vitest";
import { type TierEntry, type TierList } from "@/lib/validators/builds";
import { findChampion, findInRole } from "./request";

const entry = (name: string): TierEntry => ({ name, play: 200, winRate: 50, roleShare: 50, tier: 3, rank: 9, moved: null });
const list: TierList = { TOP: [entry("Pantheon")], JUNGLE: [], MIDDLE: [entry("Kai'Sa")], BOTTOM: [entry("Kai'Sa")], UTILITY: [entry("Karma"), entry("Pantheon")] };

describe("findInRole", () => {
	it("finds a champion only in the roles it is played in", () => {
		expect(findInRole(list, "support", "karma")).toEqual({ name: "Karma", role: "UTILITY" });
		expect(findInRole(list, "bot", "kaisa")).toEqual({ name: "Kai'Sa", role: "BOTTOM" });
		expect(findInRole(list, "mid", "karma")).toBeNull();
	});

	it("is null for an unknown role or champion", () => {
		for (const [role, slug] of [["adc", "karma"], [null, "karma"], ["support", "nobody"], ["support", ""], ["support", null]] as const) expect(findInRole(list, role, slug)).toBeNull();
	});
});

describe("findChampion", () => {
	it("looks through every role", () => {
		expect(findChampion(list, "pantheon")).toBe("Pantheon");
		expect(findChampion(list, "nobody")).toBeNull();
	});
});
