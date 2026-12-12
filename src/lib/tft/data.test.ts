import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { resolveUnit, toItemNames, toMetaDecks, toTftMatches, traitName } from "./data";

const fixture = (name: string): unknown => JSON.parse(readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url), "utf8"));
const champions = [
	{ id: "Vi", name: "Vi" },
	{ id: "Viego", name: "Viego" },
	{ id: "KSante", name: "K'Sante" },
	{ id: "Akali", name: "Akali" },
	{ id: "Renata", name: "Renata Glasc" },
	{ id: "Fiddlesticks", name: "Fiddlesticks" },
];

describe("resolveUnit", () => {
	it("finds the League champion behind a TFT unit key, the longest name first", () => {
		expect(resolveUnit("DA_Viego19", champions)).toEqual({ name: "Viego", championId: "Viego" });
		expect(resolveUnit("DA_Vi19", champions)).toEqual({ name: "Vi", championId: "Vi" });
		expect(resolveUnit("DA_KSante19", champions)).toEqual({ name: "K'Sante", championId: "KSante" });
		expect(resolveUnit("DA_AkaliKDA19", champions)).toEqual({ name: "Akali", championId: "Akali" });
		expect(resolveUnit("DA_RenataGlasc19", champions)).toEqual({ name: "Renata Glasc", championId: "Renata" });
		expect(resolveUnit("DA_Fiddlesticks18", champions)).toEqual({ name: "Fiddlesticks", championId: "Fiddlesticks" });
	});

	it("spells out a TFT-only unit from its key, without a champion", () => {
		expect(resolveUnit("DA_Smeech19", champions)).toEqual({ name: "Smeech", championId: null });
		expect(resolveUnit("DA_18_Teemo", [])).toEqual({ name: "Teemo", championId: null });
		expect(resolveUnit("DA_BaronNashor19", champions)).toEqual({ name: "Baron Nashor", championId: null });
	});
});

describe("traitName", () => {
	it("drops the set prefix and number and spaces out the words", () => {
		expect(traitName("DA_Jazz19")).toBe("Jazz");
		expect(traitName("DA_18_Executioner")).toBe("Executioner");
		expect(traitName("DA_FloraFatalis18")).toBe("Flora Fatalis");
	});
});

describe("toTftMatches", () => {
	it("reads the player's board, placement and game for each recent match, newest first", () => {
		const matches = toTftMatches(fixture("play-style.json"));
		expect(matches.map((m) => m.placement)).toEqual([6, 2, 2]);
		const [last] = matches;
		expect(last).toMatchObject({ matchId: "EUN1_4017464490", queue: "Double Up", level: 9, lastRound: 31, playedAt: 1792456361852 });
		expect(last.units[2]).toEqual({ key: "DA_18_Azir", stars: 3, items: ["DA_GuinsoosRageblade", "DA_RabadonsDeathcap", "DA_HextechGunblade"] });
	});

	it("keeps only active traits, the highest style first", () => {
		const [last] = toTftMatches(fixture("play-style.json"));
		expect(last.traits.every((t) => t.style > 0)).toBe(true);
		expect(last.traits[0]).toEqual({ key: "DA_18_Executioner", style: 4, units: 4 });
		expect(last.traits.map((t) => t.style)).toEqual([...last.traits.map((t) => t.style)].sort((a, b) => b - a));
	});

	it("rejects another shape", () => {
		expect(() => toTftMatches({ items: {} })).toThrow();
	});
});

describe("toMetaDecks", () => {
	it("reads each comp's name, tier, numbers and board", () => {
		const [jhin] = toMetaDecks(fixture("meta-decks.json"));
		expect(jhin).toMatchObject({ name: "Classical Jhin", tier: "OP", avgPlacement: 2.7, top4Rate: 85.5, winRate: 29.2, pickRate: 2.9, difficulty: 2 });
		expect(jhin.units).toHaveLength(9);
		expect(jhin.units.find((u) => u.key === "DA_Jhin19")?.items).toEqual(["DA_Deathblade", "DA_InfinityEdge", "DA_LastWhisper"]);
		expect(jhin.traits.every((t) => t.style > 0)).toBe(true);
	});
});

describe("toItemNames", () => {
	it("maps each item key to its name", () => {
		expect(toItemNames(fixture("items.json")).get("DA_Deathblade")).toBe("Deathblade");
	});
});
