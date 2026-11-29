import { describe, expect, it } from "vitest";
import { type PerformanceScore } from "@/lib/performance/score";
import { ME, games, score } from "./fixtures.test-utils";
import { playstyle } from "./playstyle";

const flat = (overrides: Parameters<typeof score>[0] = {}) =>
	score({ laning: { score: 50 }, farming: { score: 60 }, combat: { score: 70 }, teamfight: { score: 80 }, objectives: { score: 40 }, vision: { score: 65 }, ...overrides });

describe("playstyle", () => {
	it("returns null below 5 scored main-role games", () => {
		const list = games(6);
		const scores = Object.fromEntries(list.slice(0, 4).map((g) => [g.matchId, flat()]));
		expect(playstyle(list, scores, ME)).toBeNull();
	});

	it("averages category scores over scored main-role games only", () => {
		const list = games(8, (i) => ({ me: { teamPosition: i < 6 ? "BOTTOM" : "MIDDLE" } }));
		const teamfight = [80, 70, 90, 80, 75];
		const scores: Record<string, PerformanceScore> = Object.fromEntries(teamfight.map((t, i) => [list[i].matchId, flat({ teamfight: { score: t } })]));
		scores[list[7].matchId] = flat({ teamfight: { score: 0 } });
		const result = playstyle(list, scores, ME)!;
		expect(result.role).toBe("BOTTOM");
		expect(result.roleGames).toBe(6);
		expect(result.scoredGames).toBe(5);
		expect(result.categories.find((c) => c.id === "teamfight")!.score).toBe(79);
	});

	it("picks top two strengths and bottom two weaknesses", () => {
		const list = games(5);
		const result = playstyle(list, Object.fromEntries(list.map((g) => [g.matchId, flat()])), ME)!;
		expect(result.categories.map((c) => c.id)).toEqual(["teamfight", "combat", "vision", "farming", "laning", "objectives"]);
		expect(result.strengths.map((f) => f.category)).toEqual(["teamfight", "combat"]);
		expect(result.weaknesses.map((f) => f.category)).toEqual(["objectives", "laning"]);
	});

	it("fact uses the best metric for a strength and the worst for a weakness", () => {
		const list = games(5);
		const s = flat({
			teamfight: {
				score: 80,
				metrics: [
					{ id: "damageShare", value: 0.3, percentile: 78 },
					{ id: "killParticipation", value: 0.6, percentile: 60 },
				],
			},
			objectives: {
				score: 40,
				metrics: [
					{ id: "epicKills", value: 0.4, percentile: 35 },
					{ id: "structureKills", value: 1.1, percentile: 45 },
				],
			},
		});
		const result = playstyle(list, Object.fromEntries(list.map((g) => [g.matchId, s])), ME)!;
		expect(result.strengths[0]).toEqual({ category: "teamfight", metric: "damageShare", value: 0.3, percentile: 78 });
		expect(result.weaknesses[0]).toEqual({ category: "objectives", metric: "epicKills", value: 0.4, percentile: 35 });
	});

	it("a best-of group counts once, at the metric that scored", () => {
		const list = games(5);
		const s = flat({
			laning: { score: 20 },
			objectives: { score: 30 },
			teamfight: {
				score: 10,
				metrics: [
					{ id: "damageShare", value: 0.12, percentile: 24 },
					{ id: "healShieldPerMin", value: 310, percentile: 70 },
					{ id: "killParticipation", value: 0.55, percentile: 40 },
				],
			},
		});
		const result = playstyle(list, Object.fromEntries(list.map((g) => [g.matchId, s])), ME)!;
		expect(result.weaknesses[0]).toMatchObject({ category: "teamfight", metric: "killParticipation" });
	});
});
