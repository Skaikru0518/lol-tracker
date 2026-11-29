import { describe, expect, it } from "vitest";
import { ME, game, games } from "./fixtures.test-utils";
import { applyRange, coverage, mainRole, parseStatsQueue, parseStatsRange } from "./window";

describe("applyRange", () => {
	it("keeps all for season and the newest 50/20 otherwise", () => {
		const all = games(60);
		expect(applyRange(all, "season")).toHaveLength(60);
		expect(applyRange(all, "50")).toHaveLength(50);
		expect(applyRange(all, "20")).toHaveLength(20);
		expect(applyRange(all, "20")[0]).toBe(all[0]);
	});
});

describe("mainRole", () => {
	it("ignores empty and unknown positions", () => {
		const list = ["", "BOTTOM", "BOTTOM", "MIDDLE", "Invalid"].map((pos, i) => game(`g${i}`, { me: { teamPosition: pos } }));
		const withoutMe = { ...game("x", { me: { teamPosition: "MIDDLE" } }), participants: [] };
		expect(mainRole([...list, withoutMe, withoutMe], ME)).toBe("BOTTOM");
		expect(mainRole([game("a", { me: { teamPosition: "" } })], ME)).toBeNull();
	});

	it("breaks ties by the newest game", () => {
		const list = ["MIDDLE", "BOTTOM", "MIDDLE", "BOTTOM"].map((pos, i) => game(`g${i}`, { me: { teamPosition: pos } }));
		expect(mainRole(list, ME)).toBe("MIDDLE");
	});
});

describe("coverage", () => {
	it("uses ranked wins + losses only for solo/flex/premade season", () => {
		const entry = { wins: 140, losses: 128 };
		expect(coverage(214, entry, "solo", "season")).toEqual({ analysed: 214, total: 268, range: "season" });
		expect(coverage(30, entry, "premade", "season").total).toBe(268);
		expect(coverage(214, entry, "all", "season").total).toBeNull();
		expect(coverage(50, entry, "solo", "50").total).toBeNull();
		expect(coverage(214, null, "solo", "season").total).toBeNull();
	});
});

describe("parse", () => {
	it("parseStatsQueue/Range defaults and rejects", () => {
		expect(parseStatsQueue(null)).toBe("solo");
		expect(parseStatsRange(null)).toBe("season");
		expect(parseStatsQueue("flex")).toBe("flex");
		expect(parseStatsQueue("premade")).toBe("premade");
		expect(parseStatsRange("20")).toBe("20");
		expect(parseStatsQueue("x")).toBeNull();
		expect(parseStatsRange("x")).toBeNull();
	});
});
