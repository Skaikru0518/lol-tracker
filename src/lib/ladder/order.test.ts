import { describe, expect, it } from "vitest";
import { buildLadder } from "./order";

const e = (puuid: string, leaguePoints: number, wins = 10, losses = 5) => ({ puuid, leaguePoints, wins, losses });

describe("buildLadder", () => {
	it("orders tiers then LP desc, wins desc, puuid", () => {
		const ladder = buildLadder({
			GRANDMASTER: [e("gm", 1200)],
			CHALLENGER: [e("c2", 900, 50), e("c1", 1500), e("c3", 900, 80)],
			MASTER: [e("m", 600)],
		});
		expect(ladder.map((r) => [r.position, r.puuid, r.tier])).toEqual([
			[1, "c1", "CHALLENGER"],
			[2, "c3", "CHALLENGER"],
			[3, "c2", "CHALLENGER"],
			[4, "gm", "GRANDMASTER"],
			[5, "m", "MASTER"],
		]);
	});

	it("keeps one row per puuid, in the higher tier", () => {
		const ladder = buildLadder({ CHALLENGER: [e("x", 700)], GRANDMASTER: [e("x", 700), e("y", 650)], MASTER: [] });
		expect(ladder.map((r) => [r.puuid, r.tier])).toEqual([
			["x", "CHALLENGER"],
			["y", "GRANDMASTER"],
		]);
	});
});
