import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { type CacheRow, createCache } from "./cache";
import { OpggError } from "./opgg-client";
import { parseOpggText } from "./opgg-text";
import { createSources, toAnalysis, toAram, toAugments, toGuide, toPartners, toPlayers, toTierList } from "./sources";

const fixture = (name: string) => parseOpggText(readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url), "utf8"));

describe("toAnalysis", () => {
	it("reads Karma support", () => {
		const { build, patch, roles } = toAnalysis(fixture("analysis.txt"));
		expect(patch).toBe("16.24");
		expect(roles).toEqual([{ role: "UTILITY", play: 2481, winRate: 50, pickRate: 8, banRate: 4, roleShare: 97, kda: 2.76, tier: 2, rank: 14 }]);
		expect(build.cores).toEqual([{ ids: [6620, 6617, 3107], play: 106, win: 63, pickRate: 13 }]);
		expect(build.runes).toMatchObject({ primary: 8200, primaryIds: [8214, 8226, 8210, 8236], secondary: 8400, shards: [5007, 5008, 5011], play: 794 });
		expect(build.skillMax?.keys).toEqual(["Q", "E", "W"]);
		expect(build.skills?.order).toHaveLength(15);
		expect(build.late.map((o) => o.ids[0])).toEqual([3870, 6620, 6617]);
	});

	it("leaves out what OP.GG has no games for", () => {
		const { build, patch, roles } = toAnalysis(fixture("analysis-empty.txt"));
		expect(build).toEqual({ runes: null, spells: null, skillMax: null, skills: null, start: null, boots: null, cores: [], fourth: [], late: [] });
		expect(patch).toBeNull();
		expect(roles).toHaveLength(1);
	});

	it("rejects an answer without the parts it needs", () => {
		expect(() => toAnalysis({ data: {} })).toThrow();
	});
});

describe("toGuide", () => {
	it("takes the most played of each group and sums the matchup from the spell pairs", () => {
		const guide = toGuide(fixture("guide.json"));
		expect([guide.play, guide.win]).toEqual([588, 296]);
		expect(guide.build.spells?.ids).toEqual([4, 7]);
		expect(guide.build.cores[0]).toEqual({ ids: [6620, 6617, 3222], play: 27, win: 16, pickRate: 10.6 });
		expect(guide.laneEdge).toBe("Karma");
	});

	it("drops an even edge and an empty tip", () => {
		const raw = fixture("guide.json") as { data: object };
		const guide = toGuide({ data: { ...raw.data, opponent_champion_tip: "", lane_advantage_champion: "EVEN", lane_solo_kill_advantage_champion: null } });
		expect([guide.tip, guide.laneEdge, guide.soloKills]).toEqual([null, null, null]);
	});
});

describe("ARAM", () => {
	it("reads the one build of all ranks, with the fourth items", () => {
		const { build, patch, stats } = toAram(fixture("aram.txt"));
		expect(patch).toBe("16.24");
		expect(stats).toEqual({ play: 410, winRate: 45, pickRate: 8, kda: 4.41, tier: 5, rank: 168 });
		expect(build.cores).toHaveLength(1);
		expect(build.fourth.map((o) => [o.ids[0], o.play])).toEqual([[4645, 44], [3089, 43], [3165, 28]]);
	});

	it("refuses an answer without a build: every champion is played in ARAM", () => {
		expect(() => toAram({ data: { summary: { average_stats: null } } })).toThrow(OpggError);
	});

	it("keeps the augments with enough games, in OP.GG's order, as plain text", () => {
		const augments = toAugments(fixture("augments.txt"));
		expect(augments).toHaveLength(39);
		expect(augments.slice(0, 3).map((a) => a.name)).toEqual(["Take'em Down Down Down", "Upgrade Sword of Blossoming Dawn", "Marksmage"]);
		expect(augments[2].description).toBe("Your Attacks deal additional physical damage equal to 75% Ability Power.");
		expect(augments.find((a) => a.name === "Glass Cannon")?.description).toContain("Deal an extra X damage as true damage");
		expect(augments.some((a) => /[<>?]/.test(a.description))).toBe(false);
	});
});

describe("an answer whose field names changed", () => {
	const store = () => createSources(vi.fn(async () => fixture("analysis-empty.txt")), createCache({ get: async () => null, set: async () => undefined, deleteBefore: async () => 0 }));

	beforeEach(() => {
		vi.spyOn(console, "error").mockImplementation(() => undefined);
	});

	it("is refused for Emerald+, where every listed champion has a build, and kept for Master+", async () => {
		await expect(store().getAnalysis("Karma", "UTILITY", "emerald")).rejects.toThrow(OpggError);
		expect((await store().getAnalysis("Karma", "UTILITY", "master")).data.build.runes).toBeNull();
	});

	it("counts as OP.GG being unavailable, with the reason kept", async () => {
		const sources = createSources(vi.fn(async () => ({ renamed: [] })), createCache({ get: async () => null, set: async () => undefined, deleteBefore: async () => 0 }));
		for (const load of [() => sources.getTierList(), () => sources.getPartners("Karma", "UTILITY"), () => sources.getPlayers("Karma", "euw")]) {
			const error = await load().catch((e) => e);
			expect(error).toBeInstanceOf(OpggError);
			expect(error.cause).toBeInstanceOf(Error);
		}
	});

	it("is refused when a guide has builds but no spell pairs to count the games from", () => {
		const raw = fixture("guide.json") as { data: object };
		expect(() => toGuide({ data: { ...raw.data, summoner_spells: undefined } })).toThrow(OpggError);
		expect(toGuide({ data: {} }).play).toBe(0);
	});

	it("is refused without its list of partners or players, while an empty list is an answer", () => {
		expect(() => toPartners({ data: {} })).toThrow();
		expect(() => toPlayers({})).toThrow();
		expect(toPartners({ data: { synergies: [] } })).toEqual([]);
		expect(toPlayers({ leaderboard: [] })).toEqual([]);
	});
});

describe("lists", () => {
	it("reads every role's tier list with the movement since the last patch", () => {
		const list = toTierList(fixture("tiers.txt"));
		expect(list.TOP[0]).toEqual({ name: "Malphite", play: 1997, winRate: 53.1, roleShare: 80, tier: 1, rank: 1, moved: 0 });
		expect(list.TOP.find((c) => c.name === "Poppy")?.moved).toBe(34);
		expect(list.UTILITY.length).toBeGreaterThan(40);
		expect(list.TOP.some((c) => c.moved === null)).toBe(true);
	});

	it("rejects a list with an empty role, so it is never stored for a day", () => {
		expect(() => toTierList({ data: { positions: { top: [], jungle: [], mid: [], adc: [], support: [] } } })).toThrow();
	});

	it("reads partners and players, with the solo rank only", () => {
		expect(toPartners(fixture("partners.txt"))).toContainEqual({ name: "Kai'Sa", play: 248, win: 117 });
		const players = toPlayers(fixture("players.txt"));
		expect(players).toHaveLength(10);
		expect(players[0]).toEqual({ rank: 1, gameName: "Player 1", tagLine: "TAG1", play: 780, win: 391, tier: "DIAMOND", division: 1, lp: 13 });
		const flexOnly = { leaderboard: [{ rank: 1, summoner: { game_name: "A", tagline: "B", league_stats: [{ game_type: "FLEXRANKED", tier_info: { tier: "GOLD", division: 1, lp: 1 } }] }, most_champion_stat: { play: 1, win: 1 } }] };
		expect(toPlayers(flexOnly)[0]).toMatchObject({ tier: null, division: null, lp: null });
	});
});

describe("getMatchups", () => {
	const rawGuide = fixture("guide.json") as { data: object };
	const tiers = fixture("tiers.txt");

	function setup(failing: string[]) {
		const rows = new Map<string, CacheRow>();
		const cache = createCache({ get: async (k) => rows.get(k) ?? null, set: async (k, data, fetchedAt) => void rows.set(k, { data, fetchedAt }), deleteBefore: async () => 0 });
		const call = vi.fn(async (tool: string, args: Record<string, unknown>) => {
			if (tool === "lol_list_lane_meta_champions") return tiers;
			if (failing.includes(String(args.opponent_champion))) throw new Error("down");
			return rawGuide;
		});
		return { call, sources: createSources(call, cache) };
	}

	beforeEach(() => {
		vi.spyOn(console, "error").mockImplementation(() => undefined);
	});

	it("rates the ten most common opponents with one call each, and none the second time", async () => {
		const { call, sources } = setup([]);
		const { rated, cores } = await sources.getMatchups("Thresh", "UTILITY");
		expect(rated).toHaveLength(10);
		expect(rated.map((c) => c.name)).toEqual(expect.arrayContaining(["Nautilus", "Lulu"]));
		expect(rated.map((c) => c.name)).not.toContain("Thresh");
		expect(cores).toHaveLength(3);
		expect(call).toHaveBeenCalledTimes(11);
		await sources.getMatchups("Thresh", "UTILITY");
		expect(call).toHaveBeenCalledTimes(11);
	});

	it("shows what loaded when six of ten did, and fails below that", async () => {
		const first = await setup([]).sources.getMatchups("Karma", "UTILITY");
		const common = first.rated.map((c) => c.name.replace("'", "").replace(/ /g, "_").toUpperCase());
		expect((await setup(common.slice(0, 4)).sources.getMatchups("Karma", "UTILITY")).rated).toHaveLength(6);
		await expect(setup(common.slice(0, 5)).sources.getMatchups("Karma", "UTILITY")).rejects.toThrow();
	});
});
