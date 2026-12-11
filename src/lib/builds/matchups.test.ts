import { describe, expect, it } from "vitest";
import { type Build, type Guide } from "@/lib/validators/builds";
import { bestAndWorst, bestPartners, rateOpponents, sumCores, winRate } from "./matchups";

const build: Build = { runes: null, spells: null, skillMax: null, skills: null, start: null, boots: null, cores: [], late: [] };
const guide = (play: number, win: number, cores: [number[], number, number][] = []): Guide => ({
	build: { ...build, cores: cores.map(([ids, p, w]) => ({ ids, play: p, win: w, pickRate: 0 })) },
	play,
	win,
	opponents: [],
	tip: null,
	laneEdge: null,
	soloKills: null,
});

describe("rateOpponents", () => {
	it("orders by win rate and leaves out opponents without games", () => {
		const rated = rateOpponents([
			{ name: "Bard", guide: guide(100, 40) },
			{ name: "Lux", guide: guide(50, 30) },
			{ name: "Rell", guide: guide(0, 0) },
		]);
		expect(rated).toEqual([
			{ name: "Lux", play: 50, win: 30 },
			{ name: "Bard", play: 100, win: 40 },
		]);
	});
});

describe("bestAndWorst", () => {
	const rated = (n: number) => Array.from({ length: n }, (_, i) => ({ name: `c${i}`, play: 100, win: 90 - i }));

	it("takes five from each end, hardest first", () => {
		const { best, worst } = bestAndWorst(rated(10));
		expect(best.map((c) => c.name)).toEqual(["c0", "c1", "c2", "c3", "c4"]);
		expect(worst.map((c) => c.name)).toEqual(["c9", "c8", "c7", "c6", "c5"]);
	});

	it("never lists a champion on both sides", () => {
		const { best, worst } = bestAndWorst(rated(7));
		expect([best.length, worst.length]).toEqual([4, 3]);
		expect(bestAndWorst(rated(1))).toEqual({ best: rated(1), worst: [] });
		expect(bestAndWorst([])).toEqual({ best: [], worst: [] });
	});
});

describe("winRate", () => {
	it("is a percentage with one decimal, and nothing without games", () => {
		expect(winRate({ play: 3, win: 2 })).toBe(66.7);
		expect(winRate({ play: 0, win: 0 })).toBeNull();
	});
});

describe("bestPartners", () => {
	it("takes the five best of those with at least 100 games", () => {
		const rows = [["a", 99, 90], ["b", 100, 51], ["c", 100, 60], ["d", 100, 40], ["e", 100, 52], ["f", 100, 53], ["g", 100, 54]].map(([name, play, win]) => ({ name: String(name), play: Number(play), win: Number(win) }));
		expect(bestPartners(rows).map((r) => r.name)).toEqual(["c", "g", "f", "e", "b"]);
	});
});

describe("sumCores", () => {
	it("adds up the same build across guides and keeps the three most played", () => {
		const cores = sumCores([
			guide(1, 1, [[[1, 2, 3], 10, 6], [[4, 5, 6], 9, 3]]),
			guide(1, 1, [[[4, 5, 6], 8, 4], [[7, 8, 9], 2, 1], [[1, 2], 1, 1]]),
		]);
		expect(cores).toEqual([
			{ ids: [4, 5, 6], play: 17, win: 7, pickRate: 0 },
			{ ids: [1, 2, 3], play: 10, win: 6, pickRate: 0 },
			{ ids: [7, 8, 9], play: 2, win: 1, pickRate: 0 },
		]);
	});
});
