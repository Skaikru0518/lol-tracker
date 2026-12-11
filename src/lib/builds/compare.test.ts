import { describe, expect, it } from "vitest";
import { type Build } from "@/lib/validators/builds";
import { changedFrom } from "./compare";

const n = { play: 1, win: 1, pickRate: 1 };
const usual: Build = {
	runes: { primary: 1, primaryIds: [10, 11], secondary: 2, secondaryIds: [20, 21], shards: [5, 6, 7], ...n },
	spells: { ids: [4, 7], ...n },
	skillMax: null,
	skills: { order: ["Q", "E", "W"], ...n },
	start: { ids: [2003, 2003], ...n },
	boots: { ids: [3158], ...n },
	cores: [{ ids: [1001, 1002, 1003], ...n }],
	fourth: [],
	late: [],
};

describe("changedFrom", () => {
	it("ignores the order of runes, spells and items", () => {
		const current: Build = { ...usual, runes: { ...usual.runes!, secondaryIds: [21, 20] }, spells: { ids: [7, 4], ...n }, cores: [{ ids: [1003, 1001, 1002], ...n }] };
		expect(changedFrom(usual, current)).toEqual({ runes: false, skills: false, spells: [], items: [] });
	});

	it("names what is new, and counts another skill order as a change", () => {
		const current: Build = { ...usual, runes: { ...usual.runes!, shards: [5, 5, 7] }, skills: { order: ["Q", "W", "E"], ...n }, spells: { ids: [4, 14], ...n }, boots: { ids: [3111], ...n }, cores: [{ ids: [1001, 1002, 1009], ...n }, { ids: [1010], ...n }] };
		expect(changedFrom(usual, current)).toEqual({ runes: true, skills: true, spells: [14], items: [3111, 1009, 1010] });
	});

	it("does not call a build changed when one side is missing", () => {
		expect(changedFrom({ ...usual, runes: null, skills: null, spells: null }, usual)).toMatchObject({ runes: false, skills: false, spells: [] });
	});
});
