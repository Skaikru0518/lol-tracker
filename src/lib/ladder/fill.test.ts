import { describe, expect, it } from "vitest";
import { namesToPrune, planLookups } from "./fill";
import { type LadderEntry } from "./order";

const row = (puuid: string, position: number): LadderEntry => ({ position, puuid, tier: "CHALLENGER", leaguePoints: 1000, wins: 1, losses: 1 });

describe("planLookups", () => {
	it("interleaves platforms top-down", () => {
		expect(planLookups([[row("a1", 1), row("a2", 2)], [row("b1", 1), row("b2", 2)]], new Set(), [])).toEqual(["a1", "b1", "a2", "b2"]);
	});

	it("skips named players and caps at the budget", () => {
		expect(planLookups([[row("a1", 1), row("a2", 2), row("a3", 3)]], new Set(["a1"]), [], 1)).toEqual(["a2"]);
	});

	it("adds stale names after the unnamed ones", () => {
		expect(planLookups([[row("a1", 1), row("a2", 2)]], new Set(["a1"]), ["a1"])).toEqual(["a2", "a1"]);
	});
});

describe("namesToPrune", () => {
	it("lists stored names no longer on either ladder", () => {
		expect(namesToPrune(["a", "b", "c"], new Set(["b", "x"]))).toEqual(["a", "c"]);
	});

	it("prunes nothing when the ladders came back empty", () => {
		expect(namesToPrune(["a", "b"], new Set())).toEqual([]);
	});
});
