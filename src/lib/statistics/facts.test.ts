import { describe, expect, it } from "vitest";
import { factText, metricText, rankText } from "./facts";

describe("metricText", () => {
	it("formats share, per-minute, diff and count metrics", () => {
		expect(metricText("damageShare", 0.31)).toBe("31% damage share");
		expect(metricText("csPerMin", 8.44)).toBe("8.4 CS/min");
		expect(metricText("csDiffPerMin", -0.9)).toBe("−0.9 CS/min vs lane opponent");
		expect(metricText("goldDiffPerMin", 12.4)).toBe("+12 gold/min vs lane opponent");
		expect(metricText("epicKills", 0.4)).toBe("0.4 dragons and barons/game");
		expect(metricText("goldPerMin", 412.3)).toBe("412 gold/min");
		expect(metricText("deathsPerMin", 0.14)).toBe("0.14 deaths/min");
	});
});

describe("rankText", () => {
	it("top/bottom phrasing", () => {
		expect(rankText(78, "BOTTOM")).toBe("top 22% of Bot players");
		expect(rankText(35, "BOTTOM")).toBe("bottom 35%");
		expect(rankText(100, "UTILITY")).toBe("top 1% of Support players");
		expect(rankText(0, "UTILITY")).toBe("bottom 1%");
	});
});

describe("factText", () => {
	it("joins value and rank", () => {
		expect(factText({ category: "teamfight", metric: "damageShare", value: 0.31, percentile: 78 }, "BOTTOM")).toBe("31% damage share · top 22% of Bot players");
	});
});
