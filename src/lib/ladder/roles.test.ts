import { describe, expect, it } from "vitest";
import { mainRole, recentChampions, roleShares } from "./roles";

describe("mainRole", () => {
	it("is the most played position with its share of the games", () => {
		expect(mainRole(["MIDDLE", "MIDDLE", "TOP", "MIDDLE", "MIDDLE"])).toEqual({ role: "MIDDLE", share: 80 });
	});

	it("ignores games without a position and gives null without any", () => {
		expect(mainRole(["", "JUNGLE", ""])).toEqual({ role: "JUNGLE", share: 100 });
		expect(mainRole(["", ""])).toBeNull();
		expect(mainRole([])).toBeNull();
	});
});

describe("roleShares", () => {
	it("gives each role's share of the players with a known role", () => {
		expect(roleShares([{ role: "TOP" }, { role: "TOP" }, { role: "MIDDLE" }, { role: null }])).toEqual({ TOP: 66.7, JUNGLE: 0, MIDDLE: 33.3, BOTTOM: 0, UTILITY: 0 });
	});
});

describe("recentChampions", () => {
	it("lists the champions of the recent games, most played first, then most recent, at most four", () => {
		expect(recentChampions([103, 84, 103, 245, 7, 99])).toEqual([103, 84, 245, 7]);
	});
});
