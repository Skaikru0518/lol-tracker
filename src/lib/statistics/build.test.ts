import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/server/db", () => ({ prisma: {} }));

import { ME, games } from "./fixtures.test-utils";
import { assembleStatistics } from "./build";

const rank = { current: { tier: "PLATINUM", rank: "I", leaguePoints: 40 }, snapshots: [], cutoff: null, mmr: null, now: Date.now() };
const both = { rank: true, readiness: true };
const base = { scores: {}, puuid: ME, range: "season" as const, entry: null, rank: null, show: both };

describe("assembleStatistics", () => {
	it("empty window yields empty states", () => {
		const result = assembleStatistics({ ...base, games: [], queue: "solo" });
		expect(result.playstyle).toBeNull();
		expect(result.patterns).toBeNull();
		expect(result.teammates.best).toEqual([]);
		expect(result.coverage.analysed).toBe(0);
		expect(result.rank).toBeUndefined();
		expect(result.readiness).toBeUndefined();
	});

	it("range slices before aggregating", () => {
		const result = assembleStatistics({ ...base, games: games(60), queue: "solo", range: "20" });
		expect(result.coverage.analysed).toBe(20);
		expect(result.patterns!.games).toBe(20);
	});

	it("rank and readiness are omitted for all queue even with rank input", () => {
		const result = assembleStatistics({ ...base, games: games(5), queue: "all", rank });
		expect(result.rank).toBeUndefined();
		expect(result.readiness).toBeUndefined();
	});

	it("rank and readiness are present for solo, flex and premade with rank input", () => {
		for (const queue of ["solo", "flex", "premade"] as const) {
			const result = assembleStatistics({ ...base, games: games(5), queue, rank });
			expect(result.rank).toBeDefined();
			expect(result.readiness).toBeDefined();
		}
	});

	it("each flag controls only its own part", () => {
		const readinessOnly = assembleStatistics({ ...base, games: games(5), queue: "solo", rank, show: { rank: false, readiness: true } });
		expect(readinessOnly.rank).toBeUndefined();
		expect(readinessOnly.readiness).toBeDefined();
		const rankOnly = assembleStatistics({ ...base, games: games(5), queue: "solo", rank, show: { rank: true, readiness: false } });
		expect(rankOnly.rank).toBeDefined();
		expect(rankOnly.readiness).toBeUndefined();
	});
});
