import { describe, expect, it } from "vitest";
import { mergeLadderPages } from "./merge";

const r = (puuid: string, position: number) => ({ position, puuid, tier: "CHALLENGER" as const, leaguePoints: 1, wins: 1, losses: 1, winRate: 50, gameName: null, tagLine: null, profileIconId: null });

describe("mergeLadderPages", () => {
	it("drops a player repeated on the next page", () => {
		expect(mergeLadderPages([[r("a", 1), r("b", 2)], [r("b", 3), r("c", 4)]]).map((x) => x.puuid)).toEqual(["a", "b", "c"]);
	});
});
