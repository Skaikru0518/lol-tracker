import { describe, expect, it } from "vitest";
import { recentSearchRank } from "./format";

const search = (soloTier: string | null, soloRank: string | null, soloLp: number | null) => ({
	puuid: "p",
	gameName: "Skaikru",
	tagLine: "HEAVN",
	platform: "eune" as const,
	profileIconId: 1,
	soloTier,
	soloRank,
	soloLp,
});

describe("recentSearchRank", () => {
	it("formats tier, division and LP", () => {
		expect(recentSearchRank(search("EMERALD", "I", 42))).toBe("Emerald I · 42 LP");
	});

	it("drops the division for apex tiers", () => {
		expect(recentSearchRank(search("MASTER", "I", 212))).toBe("Master · 212 LP");
	});

	it("is Unranked without a solo entry", () => {
		expect(recentSearchRank(search(null, null, null))).toBe("Unranked");
	});
});
