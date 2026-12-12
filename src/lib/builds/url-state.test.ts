import { describe, expect, it } from "vitest";
import { type TierEntry, type TierList } from "@/lib/validators/builds";
import { buildHref, lanesOf, readBuildState } from "./url-state";

const entry = (name: string, play: number): TierEntry => ({ name, play, winRate: 50, roleShare: 50, tier: 3, rank: 9, moved: null });
const list: TierList = {
	TOP: [entry("Pantheon", 300)],
	JUNGLE: [],
	MIDDLE: [entry("Vel'Koz", 200)],
	BOTTOM: [],
	UTILITY: [entry("Karma", 900), entry("Pantheon", 700), entry("Vel'Koz", 400)],
};
const read = (query: string, slug = "karma") => readBuildState(new URLSearchParams(query), list, slug);

describe("lanesOf", () => {
	it("lists the roles a champion is played in, most games first", () => {
		expect(lanesOf(list, "pantheon").map((l) => l.role)).toEqual(["UTILITY", "TOP"]);
		expect(lanesOf(list, "nobody")).toEqual([]);
	});
});

describe("readBuildState", () => {
	it("opens the most played role when the URL has none, an unknown one or one without games", () => {
		expect(read("", "pantheon").role).toBe("UTILITY");
		expect(read("role=top", "pantheon").role).toBe("TOP");
		expect(read("role=mid").role).toBe("UTILITY");
		expect(read("role=nonsense").role).toBe("UTILITY");
		expect(read("", "nobody").role).toBeNull();
	});

	it("falls back to Emerald+", () => {
		expect(read("rank=foo").rank).toBe("emerald");
		expect(read("rank=master").rank).toBe("master");
	});

	it("opens SoloQ unless the URL asks for ARAM, which has no opponents", () => {
		expect(read("").mode).toBe("soloq");
		expect(read("mode=urf").mode).toBe("soloq");
		expect(read("mode=aram&vs=velkoz")).toMatchObject({ mode: "aram", vs: null });
	});

	it("reads an opponent only from the role's list, never the champion itself", () => {
		expect(read("vs=velkoz").vs).toBe("Vel'Koz");
		expect(read("vs=karma").vs).toBeNull();
		expect(read("vs=nobody").vs).toBeNull();
		expect(read("role=top&vs=velkoz", "pantheon").vs).toBeNull();
	});
});

describe("buildHref", () => {
	it("leaves out Emerald+ and an empty opponent", () => {
		expect(buildHref("karma", { role: "UTILITY", rank: "emerald" })).toBe("/builds/karma?role=support");
		expect(buildHref("karma", { role: "UTILITY", rank: "master", vs: "Vel'Koz" })).toBe("/builds/karma?role=support&rank=master&vs=velkoz");
		expect(buildHref("karma", { role: "UTILITY", rank: "emerald", mode: "soloq" })).toBe("/builds/karma?role=support");
		expect(buildHref("karma", { role: "UTILITY", rank: "emerald", mode: "aram" })).toBe("/builds/karma?role=support&mode=aram");
		expect(buildHref(null, { role: "TOP", rank: "master" })).toBe("/builds?role=top&rank=master");
	});
});
