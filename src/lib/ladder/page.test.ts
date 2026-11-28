import { describe, expect, it } from "vitest";
import { slicePage, winRate } from "./page";
import { type LadderEntry } from "./order";

const ladder: LadderEntry[] = Array.from({ length: 7 }, (_, i) => ({ position: i + 1, puuid: `p${i + 1}`, tier: "CHALLENGER", leaguePoints: 1000 - i, wins: 10, losses: 5 }));

describe("slicePage", () => {
	it("slices a page", () => {
		expect(slicePage(ladder, 2, 3).map((e) => e.position)).toEqual([3, 4, 5]);
	});

	it("returns an empty page past the end", () => {
		expect(slicePage(ladder, 50, 50)).toEqual([]);
	});
});

describe("winRate", () => {
	it("rounds the win rate", () => {
		expect(winRate(2, 1)).toBe(67);
		expect(winRate(0, 0)).toBe(0);
	});
});
