import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/server/db", () => ({ prisma: {} }));

import { ME, games } from "./fixtures.test-utils";
import { assembleStatistics } from "./build";

const rank = { current: { tier: "PLATINUM", rank: "I", leaguePoints: 40 }, snapshots: [], cutoff: null, mmr: null, now: Date.now() };
const base = { scores: {}, puuid: ME, range: "season" as const, entry: null, rank: null };

describe("assembleStatistics", () => {
	it("empty window yields empty states", () => {
		const result = assembleStatistics({ ...base, games: [], queue: "solo" });
		expect(result.playstyle).toBeNull();
		expect(result.patterns).toBeNull();
		expect(result.teammates.best).toEqual([]);
		expect(result.coverage.analysed).toBe(0);
		expect(result.rank).toBeUndefined();
	});

	it("range slices before aggregating", () => {
		const result = assembleStatistics({ ...base, games: games(60), queue: "solo", range: "20" });
		expect(result.coverage.analysed).toBe(20);
		expect(result.patterns!.games).toBe(20);
	});

	it("rank is omitted for all queue even with rank input", () => {
		expect(assembleStatistics({ ...base, games: games(5), queue: "all", rank }).rank).toBeUndefined();
	});

	it("rank is present for solo, flex and premade with rank input", () => {
		for (const queue of ["solo", "flex", "premade"] as const) expect(assembleStatistics({ ...base, games: games(5), queue, rank }).rank).toBeDefined();
	});
});
