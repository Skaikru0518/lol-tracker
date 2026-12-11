import { describe, expect, it } from "vitest";
import { championSlug, findBuildChampion, opggKey } from "./champions";

const champions = {
	62: { id: "MonkeyKing", key: "62", name: "Wukong" },
	20: { id: "Nunu", key: "20", name: "Nunu & Willump" },
	145: { id: "Kaisa", key: "145", name: "Kai'Sa" },
};

describe("opggKey", () => {
	it.each([
		["Kai'Sa", "KAISA"],
		["Dr. Mundo", "DR_MUNDO"],
		["Nunu & Willump", "NUNU_WILLUMP"],
		["Wukong", "WUKONG"],
		["Renata Glasc", "RENATA_GLASC"],
		["Jarvan IV", "JARVAN_IV"],
		["K'Sante", "KSANTE"],
	])("%s is %s", (name, key) => expect(opggKey(name)).toBe(key));
});

describe("championSlug", () => {
	it("keeps only letters and digits of the display name", () => {
		expect(["Kai'Sa", "Dr. Mundo", "Nunu & Willump"].map(championSlug)).toEqual(["kaisa", "drmundo", "nunuwillump"]);
	});
});

describe("findBuildChampion", () => {
	it("finds a champion by display name or Data Dragon id, in any case", () => {
		for (const slug of ["wukong", "monkeyking", "WuKong"]) expect(findBuildChampion(champions, slug)?.key).toBe("62");
		for (const slug of ["nunuwillump", "nunu"]) expect(findBuildChampion(champions, slug)?.key).toBe("20");
	});

	it("is null for anything else", () => {
		expect(findBuildChampion(champions, "notachamp")).toBeNull();
		expect(findBuildChampion(champions, "")).toBeNull();
		expect(findBuildChampion(champions, "%E0%A4%A")).toBeNull();
	});
});
