import { describe, expect, it } from "vitest";
import { type PerformanceScore } from "@/lib/performance/score";
import { type LPSnapshot } from "@/lib/validators/lp-history";
import { ME, game, score } from "./fixtures.test-utils";
import { lpChange14d, rankCheck, readinessScore, type RankCheckInput } from "./rank-check";

const NOW = Date.parse("2026-06-01T12:00:00Z");
const DAY = 86_400_000;
const PLAT1 = { tier: "PLATINUM", rank: "I", leaguePoints: 40 };
const CUTOFF = { grandmaster: 200, challenger: 500 };

/** Games newest first with the given totals; `wins` marks which are won. */
function setup(totals: number[], { wins = totals.map(() => true), champion = () => "Jinx" }: { wins?: boolean[]; champion?: (i: number) => string } = {}) {
	const games = totals.map((_, i) => game(`g${i}`, { win: wins[i], created: NOW - (i + 1) * DAY, me: { championName: champion(i) } }));
	const scores: Record<string, PerformanceScore> = Object.fromEntries(totals.map((t, i) => [`g${i}`, score({}, t)]));
	return { games, scores };
}

const input = (parts: Pick<RankCheckInput, "games" | "scores">, overrides: Partial<RankCheckInput> = {}): RankCheckInput => ({
	puuid: ME,
	current: PLAT1,
	snapshots: [],
	cutoff: CUTOFF,
	mmr: null,
	now: NOW,
	...parts,
	...overrides,
});

describe("rankCheck", () => {
	it("landing splits games above, at and below the current division", () => {
		const result = rankCheck(input(setup([73, 65, 49])));
		expect(result.games.map((g) => `${g.level.tier} ${g.level.rank}`)).toEqual(["EMERALD IV", "PLATINUM I", "PLATINUM III"]);
		expect(result.landing).toEqual({ above: 33, at: 33, below: 33 });
		expect(result.current).toEqual({ absolute: 1900, tier: "PLATINUM", rank: "I" });
	});

	it("apex current rank measures divisions in LP", () => {
		const result = rankCheck(input(setup([65, 81, 49]), { current: { tier: "MASTER", rank: "I", leaguePoints: 250 } }));
		expect(result.current.absolute).toBe(3050);
		expect(result.games.map((g) => g.level.absolute)).toEqual([3050, 3250, 2850]);
		expect(result.games[1].level.tier).toBe("GRANDMASTER");
		expect(result.landing).toEqual({ above: 33, at: 33, below: 33 });
	});

	it("wins vs losses gap in divisions", () => {
		const { winsVsLosses } = rankCheck(input(setup([73, 81, 89, 49, 57, 65], { wins: [true, true, true, false, false, false] })));
		expect(winsVsLosses.win).toMatchObject({ absolute: 2100, tier: "EMERALD", rank: "III" });
		expect(winsVsLosses.loss).toMatchObject({ absolute: 1800, tier: "PLATINUM", rank: "II" });
		expect(winsVsLosses.gapDivisions).toBe(3);
	});

	it("readiness is null under 20 games", () => {
		expect(rankCheck(input(setup(Array(19).fill(65)))).readiness).toEqual({ score: null, label: null });
		expect(rankCheck(input(setup(Array(20).fill(65)))).readiness).toEqual({ score: 63, label: "climbing" });
	});

	it("champions need 5 games", () => {
		const { champions } = rankCheck(input(setup(Array(9).fill(73), { champion: (i) => (i < 5 ? "Jinx" : "Ezreal") })));
		expect(champions).toEqual([{ championName: "Jinx", games: 5, level: { absolute: 2000, tier: "EMERALD", rank: "IV" } }]);
	});
});

describe("readinessScore", () => {
	it("weights performance, MMR and form", () => {
		expect(readinessScore({ divisions: 1, mmrDivisions: 0.5, recentWinRate: 55, lpChange: 86 })).toBe(72);
		expect(readinessScore({ divisions: 0, mmrDivisions: null, recentWinRate: 50, lpChange: null })).toBe(50);
		expect(readinessScore({ divisions: 9, mmrDivisions: 9, recentWinRate: 100, lpChange: 900 })).toBe(100);
		expect(readinessScore({ divisions: -9, mmrDivisions: -9, recentWinRate: 0, lpChange: -900 })).toBe(0);
	});
});

describe("lpChange14d", () => {
	const snap = (daysAgo: number, tier: string, rank: string, lp: number): LPSnapshot => ({
		id: String(daysAgo),
		tier,
		rank,
		lp,
		wins: null,
		losses: null,
		createdAt: new Date(NOW - daysAgo * DAY).toISOString(),
	});

	it("picks the snapshot 14 days back", () => {
		const snapshots = [snap(20, "PLATINUM", "II", 50), snap(10, "PLATINUM", "I", 0), snap(0, "PLATINUM", "I", 40)];
		expect(lpChange14d(snapshots, NOW)).toBe(90);
		expect(lpChange14d([snap(5, "GOLD", "I", 0), snap(0, "GOLD", "I", 30)], NOW)).toBe(30);
		expect(lpChange14d([snap(0, "GOLD", "I", 30)], NOW)).toBeNull();
	});
});
