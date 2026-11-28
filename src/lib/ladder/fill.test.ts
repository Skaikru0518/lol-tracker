import { describe, expect, it } from "vitest";
import { namesToPrune, planEnrichment, planLookups } from "./fill";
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

describe("planEnrichment", () => {
	const now = new Date("2026-11-29T00:00:00Z");
	const hoursAgo = (h: number) => new Date(now.getTime() - h * 3_600_000);

	it("picks players without details or with day-old ones, paired with their server", () => {
		const ladders = { euw: [row("a", 1), row("b", 2)], eune: [row("c", 1)] };
		const checked = new Map([["a", hoursAgo(2)], ["b", hoursAgo(30)]]);
		expect(planEnrichment(ladders, checked, now)).toEqual([
			{ platform: "euw", puuid: "b" },
			{ platform: "eune", puuid: "c" },
		]);
	});
});
