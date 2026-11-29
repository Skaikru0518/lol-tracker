import { describe, expect, it } from "vitest";
import { ME, game, games, score } from "./fixtures.test-utils";
import { lengthBuckets, patterns, roleRows, sideStats, tiltRows } from "./patterns";

const roleGames = () => {
	const bottomChamps = ["Jinx", "Jinx", "Jinx", "Jinx", "Kaisa", "Kaisa", "Ezreal"];
	return [
		...bottomChamps.map((c, i) => game(`b${i}`, { win: i < 4, me: { teamPosition: "BOTTOM", championName: c } })),
		...Array.from({ length: 5 }, (_, i) => game(`m${i}`, { win: i < 2, me: { teamPosition: "MIDDLE", championName: "Lux" } })),
		...Array.from({ length: 3 }, (_, i) => game(`s${i}`, { win: false, me: { teamPosition: "UTILITY", championName: "Nami" } })),
	];
};

describe("patterns", () => {
	it("returns null below 10 games", () => {
		expect(patterns(games(9), {}, ME)).toBeNull();
		expect(patterns(games(10), {}, ME)).not.toBeNull();
	});
});

describe("roleRows", () => {
	it("hides roles under 5 games and lists top champions", () => {
		const list = roleGames();
		const { roles } = roleRows(list, { b0: score({}, 70), b1: score({}, 60) }, ME);
		expect(roles.map((r) => r.role)).toEqual(["BOTTOM", "MIDDLE"]);
		expect(roles[0]).toEqual({ role: "BOTTOM", games: 7, winRate: 57, avgScore: 65, champions: ["Jinx", "Kaisa", "Ezreal"] });
		expect(roles[1].avgScore).toBeNull();
	});

	it("offRole compares main role with the rest", () => {
		const { mainRole, offRole } = roleRows(roleGames(), {}, ME);
		expect(mainRole).toBe("BOTTOM");
		expect(offRole).toEqual({ mainWinRate: 57, offWinRate: 25, offGames: 8 });
	});
});

describe("lengthBuckets", () => {
	it("buckets by minutes with inclusive lower bounds", () => {
		const at = (seconds: number, win = true) => ({ ...game(`g${seconds}`, { win }), gameDuration: seconds });
		const { buckets, averageMinutes } = lengthBuckets([at(1199), at(1200, false), at(2100)], ME);
		expect(buckets.map((b) => [b.id, b.games])).toEqual([
			["lt20", 1],
			["20-25", 1],
			["25-30", 0],
			["30-35", 0],
			["35+", 1],
		]);
		expect(buckets[1].winRate).toBe(0);
		expect(averageMinutes).toBe(25);
	});
});

describe("tiltRows", () => {
	it("reads the streak before each game", () => {
		const results = [true, false, false, false, true, true];
		const { rows, overallWinRate } = tiltRows(games(6, (i) => ({ win: results[i] })), ME);
		expect(overallWinRate).toBe(50);
		expect(rows).toEqual([
			{ id: "w2", games: 1, winRate: 0 },
			{ id: "w1", games: 1, winRate: 100 },
			{ id: "l1", games: 1, winRate: 0 },
			{ id: "l2", games: 1, winRate: 0 },
			{ id: "l3", games: 1, winRate: 100 },
		]);
	});
});

describe("tiltRows sessions", () => {
	it("a break of over an hour starts a new streak", () => {
		const HOUR = 3_600_000;
		const at = (created: number, win: boolean) => game(`g${created}`, { win, created, minutes: 30 });
		// oldest first: L, L (same evening), then two days later W
		const list = [at(2 * 24 * HOUR, true), at(HOUR, false), at(0, false)];
		const { rows } = tiltRows(list, ME);
		expect(rows.find((r) => r.id === "l1")!.games).toBe(1);
		expect(rows.find((r) => r.id === "l2")!.games).toBe(0);
	});
});

describe("sideStats", () => {
	it("treats missing objectives as not first", () => {
		const blueFirst = game("a", { teams: [{ teamId: 100, firstBlood: true, firstDragon: true, firstTower: false }] });
		const noTeams = game("b", { win: false, teams: [] });
		const red = game("c", { me: { teamId: 200, kills: 3, deaths: 0, assists: 0 } });
		const { blue, red: redSide } = sideStats([blueFirst, noTeams, red], ME);
		expect(blue).toEqual({ games: 2, winRate: 50, firstBlood: 50, firstDragon: 50, firstTower: 0, kda: 5 });
		expect(redSide).toEqual({ games: 1, winRate: 100, firstBlood: 0, firstDragon: 0, firstTower: 0, kda: 3 });
	});
});
