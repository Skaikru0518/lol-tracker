import { describe, expect, it } from "vitest";
import { type TierEntry, type TierList } from "@/lib/validators/builds";
import { matchesName, rolesMatching, searchChampions, searchOpponents } from "./search";

const opponents = [["Leona", 9], ["Vel'Koz", 30], ["Lulu", 20], ["Lux", 15], ["Nautilus", 40], ["Thresh", 50], ["Bard", 5]].map(([name, play]) => ({ name: String(name), play: Number(play) }));

describe("searchChampions", () => {
	const names = ["Karthus", "Karma", "Kai'Sa", "Kalista", "Kayle", "Akali", "Dr. Mundo", "Nunu & Willump"];

	it("puts names starting with the query first, then names containing it, three at most", () => {
		expect(searchChampions(names, "ka")).toEqual(["Kai'Sa", "Kalista", "Karma"]);
		expect(searchChampions(names, "kal")).toEqual(["Kalista", "Akali"]);
	});

	it("ignores case, spaces and punctuation", () => {
		expect(searchChampions(names, "KAIS")).toEqual(["Kai'Sa"]);
		expect(searchChampions(names, "dr mun")).toEqual(["Dr. Mundo"]);
	});

	it("finds nothing for a blank query or a Riot ID", () => {
		expect(searchChampions(names, " ")).toEqual([]);
		expect(searchChampions(names, "Karma#EUNE")).toEqual([]);
	});
});

describe("searchOpponents", () => {
	it("shows the five most played first and counts the rest", () => {
		const { shown, more } = searchOpponents(opponents, "");
		expect(shown.map((o) => o.name)).toEqual(["Thresh", "Nautilus", "Vel'Koz", "Lulu", "Lux"]);
		expect(more).toBe(2);
	});

	it("ignores case, spaces and apostrophes", () => {
		for (const query of ["velkoz", "Vel'K", "vel k"]) expect(searchOpponents(opponents, query)).toEqual({ shown: [{ name: "Vel'Koz", play: 30 }], more: 0 });
		expect(searchOpponents(opponents, "zz").shown).toEqual([]);
	});

	it("matches nothing for a query without letters or digits", () => {
		expect(matchesName("Karma", "'")).toBe(false);
		expect(matchesName("Karma", "  ")).toBe(true);
	});
});

describe("rolesMatching", () => {
	it("finds where else a searched champion is played", () => {
		const entry = (name: string): TierEntry => ({ name, play: 200, winRate: 50, roleShare: 50, tier: 3, rank: 9, moved: null });
		const list: TierList = { TOP: [], JUNGLE: [], MIDDLE: [entry("Karma")], BOTTOM: [], UTILITY: [entry("Karma"), entry("Karthus")] };
		expect(rolesMatching(list, "karm")).toEqual(["MIDDLE", "UTILITY"]);
		expect(rolesMatching(list, "")).toEqual([]);
	});
});
