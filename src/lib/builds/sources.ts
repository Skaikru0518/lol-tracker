import { z } from "zod";
import { type Platform } from "@/lib/game/platforms";
import { getChampionMap, getDDragonVersion } from "@/lib/game/icon-helpers";
import { plainText } from "@/lib/match/runes";
import { ROLES, type Role } from "@/lib/performance/roles";
import {
	type Analysis,
	analysisSchema,
	type Aram,
	aramSchema,
	type Augment,
	augmentsSchema,
	type Build,
	type BuildMatchupsResponse,
	type BuildRank,
	type ChampionPlayer,
	championPlayersSchema,
	type Guide,
	guideSchema,
	type NamedTally,
	partnersSchema,
	type TierList,
	tierListSchema,
} from "@/lib/validators/builds";
import { type Cached, type createCache, opggCache } from "./cache";
import { championSlug, findBuildChampion, opggKey } from "./champions";
import { rateOpponents, sumCores } from "./matchups";
import { callOpgg, OpggError } from "./opgg-client";
import { OPGG_POSITION, PARTNER_ROLE, roleFromOpgg } from "./roles";

const COMMON_OPPONENTS = 10;
const MIN_GUIDES_SHARE = 0.6;
const CORES_KEPT = 15;
const OPGG_TIER: Record<BuildRank, string> = { emerald: "emerald_plus", master: "master_plus" };

/** Share 0–1 as a percentage with one decimal. */
const percent = (share: number) => Math.round(share * 1000) / 10;

// The analysis answers with one entry per group, the guide with a list, most played first; a group without games is missing
const list = <T extends z.ZodType>(item: T) => z.preprocess((v) => (v == null ? [] : Array.isArray(v) ? v : [v]), z.array(item));
/** True when neither runes nor core builds came back. OP.GG skips field names it does not know, so a rename there looks the same as no games. */
const isEmpty = (build: Build) => !build.runes && build.cores.length === 0;
const rawOption = z.object({ ids: z.array(z.number()), play: z.number(), win: z.number(), pick_rate: z.number() });
const rawBuild = z.object({
	runes: list(
		z.object({
			primary_page_id: z.number(),
			primary_rune_ids: z.array(z.number()),
			secondary_page_id: z.number(),
			secondary_rune_ids: z.array(z.number()),
			stat_mod_ids: z.array(z.number()),
			play: z.number(),
			win: z.number(),
			pick_rate: z.number(),
		}),
	),
	summoner_spells: list(rawOption),
	skill_masteries: list(rawOption.extend({ ids: z.array(z.string()) })),
	skills: list(rawOption.omit({ ids: true }).extend({ order: z.array(z.string()) })),
	starter_items: list(rawOption),
	boots: list(rawOption),
	core_items: list(rawOption),
	fourth_items: list(rawOption),
	last_items: list(rawOption),
});

const toOption = ({ pick_rate, ...rest }: z.infer<typeof rawOption>) => ({ ...rest, pickRate: percent(pick_rate) });

function toBuild(raw: z.infer<typeof rawBuild>): Build {
	const [runes, max, skills] = [raw.runes.at(0), raw.skill_masteries.at(0), raw.skills.at(0)];
	const first = (options: z.infer<typeof rawOption>[]) => (options.length > 0 ? toOption(options[0]) : null);
	return {
		runes: runes
			? {
					primary: runes.primary_page_id,
					primaryIds: runes.primary_rune_ids,
					secondary: runes.secondary_page_id,
					secondaryIds: runes.secondary_rune_ids,
					shards: runes.stat_mod_ids,
					play: runes.play,
					win: runes.win,
					pickRate: percent(runes.pick_rate),
				}
			: null,
		spells: first(raw.summoner_spells),
		skillMax: max ? { keys: max.ids, play: max.play, win: max.win, pickRate: percent(max.pick_rate) } : null,
		skills: skills ? { order: skills.order, play: skills.play, win: skills.win, pickRate: percent(skills.pick_rate) } : null,
		start: first(raw.starter_items),
		boots: first(raw.boots),
		cores: raw.core_items.slice(0, CORES_KEPT).map(toOption),
		fourth: raw.fourth_items.map(toOption),
		late: raw.last_items.map(toOption),
	};
}

const rawAnalysis = z.object({
	data: rawBuild.extend({
		trends: z.object({ win: z.object({ version: z.string() }).nullish() }).nullish(),
		summary: z.object({
			positions: z.array(
				z.object({
					name: z.string(),
					stats: z.object({
						play: z.number(),
						win_rate: z.number(),
						pick_rate: z.number(),
						ban_rate: z.number(),
						role_rate: z.number(),
						kda: z.number(),
						tier_data: z.object({ tier: z.number(), rank: z.number() }).nullish(),
					}),
				}),
			),
		}),
	}),
});

export function toAnalysis(raw: unknown): Analysis {
	const { data } = rawAnalysis.parse(raw);
	return {
		build: toBuild(data),
		patch: data.trends?.win?.version ?? null,
		roles: data.summary.positions.flatMap(({ name, stats }) => {
			const role = roleFromOpgg(name);
			if (!role || !stats.tier_data) return [];
			return [
				{
					role,
					play: stats.play,
					winRate: percent(stats.win_rate),
					pickRate: percent(stats.pick_rate),
					banRate: percent(stats.ban_rate),
					roleShare: percent(stats.role_rate),
					kda: stats.kda,
					...stats.tier_data,
				},
			];
		}),
	};
}

const rawAram = z.object({
	data: rawBuild.extend({
		trends: z.object({ win: z.object({ version: z.string() }).nullish() }).nullish(),
		summary: z.object({
			average_stats: z.object({ play: z.number(), win_rate: z.number(), pick_rate: z.number(), kda: z.number(), tier: z.number(), rank: z.number() }).nullish(),
		}),
	}),
});

export function toAram(raw: unknown): Aram {
	const { data } = rawAram.parse(raw);
	const build = toBuild(data);
	if (isEmpty(build)) throw new OpggError("The ARAM answer has no build");
	const stats = data.summary.average_stats;
	return {
		build,
		patch: data.trends?.win?.version ?? null,
		stats: stats ? { play: stats.play, winRate: percent(stats.win_rate), pickRate: percent(stats.pick_rate), kda: stats.kda, tier: stats.tier, rank: stats.rank } : null,
	};
}

// OP.GG puts every augment with only a handful of games in its last tier
const LAST_AUGMENT_TIER = 5;
const rawAugments = z.object({ data: z.object({ augments: z.array(z.object({ id: z.number(), name: z.string().nullish(), desc: z.string().nullish(), tier: z.number() })) }) });

export function toAugments(raw: unknown): Augment[] {
	return rawAugments.parse(raw).data.augments.flatMap(({ id, name, desc, tier }) =>
		// A lone ? stands for a number OP.GG could not fill in
		name && tier < LAST_AUGMENT_TIER ? [{ id, name, description: plainText(desc ?? "").replace(/\?+/g, "X") }] : [],
	);
}

const rawGuide = z.object({
	data: rawBuild.extend({
		opponent_champion_tip: z.string().nullish(),
		lane_advantage_champion: z.string().nullish(),
		lane_solo_kill_advantage_champion: z.string().nullish(),
	}),
});

export function toGuide(raw: unknown): Guide {
	const { data } = rawGuide.parse(raw);
	const edge = (name: string | null | undefined) => (name && name !== "EVEN" ? name : null);
	const build = toBuild(data);
	if (!build.spells && !isEmpty(build)) throw new OpggError("The guide has builds but no spell pairs");
	return {
		build,
		// Every game has a spell pair, so these add up to the whole matchup
		play: data.summoner_spells.reduce((sum, s) => sum + s.play, 0),
		win: data.summoner_spells.reduce((sum, s) => sum + s.win, 0),
		tip: data.opponent_champion_tip?.trim() || null,
		laneEdge: edge(data.lane_advantage_champion),
		soloKills: edge(data.lane_solo_kill_advantage_champion),
	};
}

const rawTierEntry = z.object({
	champion: z.string(),
	play: z.number(),
	win: z.number(),
	role_rate: z.number(),
	tier: z.number(),
	rank: z.number(),
	rank_prev_patch: z.number().nullish(),
});
const rawTiers = z.object({ data: z.object({ positions: z.record(z.string(), z.array(rawTierEntry)) }) });

export function toTierList(raw: unknown): TierList {
	const { positions } = rawTiers.parse(raw).data;
	if (!Object.values(OPGG_POSITION).every((p) => positions[p]?.length)) throw new Error("A role is missing from the tier list");
	return Object.fromEntries(
		ROLES.map((role) => [
			role,
			positions[OPGG_POSITION[role]].map((c) => ({
				name: c.champion,
				play: c.play,
				winRate: c.play > 0 ? percent(c.win / c.play) : 0,
				roleShare: percent(c.role_rate),
				tier: c.tier,
				rank: c.rank,
				moved: c.rank_prev_patch ? c.rank_prev_patch - c.rank : null,
			})),
		]),
	) as TierList;
}

const rawPartners = z.object({ data: z.object({ synergies: z.array(z.object({ synergy_champion_name: z.string(), play: z.number(), win: z.number() })) }) });

export function toPartners(raw: unknown): NamedTally[] {
	return rawPartners.parse(raw).data.synergies.map((s) => ({ name: s.synergy_champion_name, play: s.play, win: s.win }));
}

const rawPlayers = z.object({
	leaderboard: z.array(
		z.object({
			rank: z.number(),
			summoner: z.object({
				game_name: z.string(),
				tagline: z.string(),
				league_stats: list(
					z.object({
						game_type: z.string(),
						tier_info: z.object({ tier: z.string().nullish(), division: z.number().nullish(), lp: z.number().nullish() }).nullish(),
					}),
				),
			}),
			most_champion_stat: z.object({ play: z.number(), win: z.number() }),
		}),
	),
});

export function toPlayers(raw: unknown): ChampionPlayer[] {
	return rawPlayers.parse(raw).leaderboard.map(({ rank, summoner, most_champion_stat: { play, win } }) => {
		const solo = summoner.league_stats.find((s) => s.game_type === "SOLORANKED")?.tier_info;
		return { rank, gameName: summoner.game_name, tagLine: summoner.tagline, play, win, tier: solo?.tier ?? null, division: solo?.division ?? null, lp: solo?.lp ?? null };
	});
}

const OPTION_FIELDS = "{ids[],play,win,pick_rate}";
const STATS_FIELDS = [
	"data.summary.positions[].name",
	"data.summary.positions[].stats.{play,win_rate,pick_rate,ban_rate,role_rate,kda}",
	"data.summary.positions[].stats.tier_data.{tier,rank}",
];
const BUILD_FIELDS = [
	"data.trends.win.version",
	...["starter_items", "boots", "core_items", "last_items[]", "summoner_spells", "skill_masteries"].map((group) => `data.${group}.${OPTION_FIELDS}`),
	"data.skills.{order[],play,win,pick_rate}",
	"data.runes.{primary_page_id,primary_rune_ids[],secondary_page_id,secondary_rune_ids[],stat_mod_ids[],play,win,pick_rate}",
];

const ARAM_FIELDS = ["data.summary.average_stats.{play,win_rate,pick_rate,kda,tier,rank}", `data.fourth_items[].${OPTION_FIELDS}`, ...BUILD_FIELDS];

/** Everything the builds pages read from OP.GG, each answer cached for a day. */
export function createSources(call: typeof callOpgg, cache: ReturnType<typeof createCache>) {
	// An answer that no longer fits the schema means the same to a visitor as OP.GG being down
	const read = <T>(key: string, schema: z.ZodType<T>, load: () => Promise<T>): Promise<Cached<T>> =>
		cache.read(key, schema, () =>
			load().catch((error) => {
				throw error instanceof OpggError ? error : new OpggError(`Unexpected answer for ${key}`, { cause: error });
			}),
		);

	const fetchAnalysis = async (name: string, role: Role, rank: BuildRank, fields: string[]) =>
		toAnalysis(
			await call("lol_get_champion_analysis", {
				game_mode: "ranked",
				champion: opggKey(name),
				position: OPGG_POSITION[role],
				tier: OPGG_TIER[rank],
				desired_output_fields: fields,
			}),
		);

	/** The Emerald+ tier list; also the source of which roles a champion is played in. */
	const getTierList = (): Promise<Cached<TierList>> =>
		read("tiers:emerald", tierListSchema, async () =>
			toTierList(
				await call("lol_list_lane_meta_champions", {
					position: "all",
					desired_output_fields: Object.values(OPGG_POSITION).map((p) => `data.positions.${p}[].{champion,play,win,role_rate,tier,rank,rank_prev_patch}`),
				}),
			),
		);

	const getAnalysis = (name: string, role: Role, rank: BuildRank) =>
		read(`analysis:${opggKey(name)}:${role}:${rank}`, analysisSchema, async () => {
			const analysis = await fetchAnalysis(name, role, rank, [...STATS_FIELDS, ...BUILD_FIELDS]);
			// The Emerald+ list only holds champions with enough games for a build; Master+ can really be empty
			if (rank === "emerald" && isEmpty(analysis.build)) throw new OpggError(`No build for ${name} ${role}`);
			return analysis;
		});

	const getAram = (name: string) =>
		read(`aram:${opggKey(name)}`, aramSchema, async () =>
			// The answer is the same for every position, but one has to be given
			toAram(await call("lol_get_champion_analysis", { game_mode: "aram", champion: opggKey(name), position: "mid", desired_output_fields: ARAM_FIELDS })),
		);

	const getAugments = (name: string) =>
		read(`augments:${opggKey(name)}`, augmentsSchema, async () => {
			const champion = findBuildChampion(await getChampionMap(await getDDragonVersion()), championSlug(name));
			if (!champion) throw new Error(`No champion id for ${name}`);
			return toAugments(await call("lol_list_aram_augments", { champion_id: Number(champion.key), desired_output_fields: ["data.augments[].{id,name,desc,tier}"] }));
		});

	const getGuide = (name: string, role: Role, opponent: string) =>
		read(`guide:${opggKey(name)}:${role}:${opggKey(opponent)}`, guideSchema, async () =>
			toGuide(await call("lol_get_lane_matchup_guide", { my_champion: opggKey(name), opponent_champion: opggKey(opponent), position: OPGG_POSITION[role] })),
		);

	const getPartners = (name: string, role: Role) =>
		read(`partners:${opggKey(name)}:${role}`, partnersSchema, async () =>
			toPartners(
				await call("lol_get_champion_synergies", {
					champion: opggKey(name),
					my_position: OPGG_POSITION[role],
					synergy_position: OPGG_POSITION[PARTNER_ROLE[role]],
					desired_output_fields: ["data.synergies[].{synergy_champion_name,play,win}"],
				}),
			),
		);

	const getPlayers = (name: string, platform: Platform) =>
		read(`players:${opggKey(name)}:${platform}`, championPlayersSchema, async () =>
			toPlayers(
				await call("lol_list_champion_leaderboard", {
					region: platform.toUpperCase(),
					champion: opggKey(name),
					desired_output_fields: [
						"leaderboard[].rank",
						"leaderboard[].summoner.{game_name,tagline}",
						"leaderboard[].summoner.league_stats[].game_type",
						"leaderboard[].summoner.league_stats[].tier_info.{tier,division,lp}",
						"leaderboard[].most_champion_stat.{play,win}",
					],
				}),
			),
		);

	/** Record and core builds over the ten most played champions of the role; OP.GG's own opponent list leaves most of them out. Each guide is cached on its own, so a missing one is picked up on a later visit. */
	async function getMatchups(name: string, role: Role): Promise<BuildMatchupsResponse> {
		const lane = (await getTierList()).data[role].filter((c) => c.name !== name);
		const common = lane.sort((a, b) => b.play - a.play).slice(0, COMMON_OPPONENTS);
		const settled = await Promise.allSettled(common.map((c) => getGuide(name, role, c.name)));
		const loaded = settled.flatMap((r, i) => (r.status === "fulfilled" ? [{ name: common[i].name, guide: r.value.data, fetchedAt: r.value.fetchedAt }] : []));
		if (loaded.length < common.length * MIN_GUIDES_SHARE) throw new OpggError(`Only ${loaded.length} of ${common.length} guides for ${name}`);
		return {
			fetchedAt: Math.min(Date.now(), ...loaded.map((g) => g.fetchedAt)),
			rated: rateOpponents(loaded),
			cores: sumCores(loaded.map((g) => g.guide)),
		};
	}

	return { getTierList, getAnalysis, getAram, getAugments, getGuide, getPartners, getPlayers, getMatchups, getRoleStats: (name: string, rank: BuildRank) => fetchAnalysis(name, "MIDDLE", rank, STATS_FIELDS).then((a) => a.roles) };
}

export const sources = createSources(callOpgg, opggCache);
