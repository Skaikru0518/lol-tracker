import { z } from "zod";
import { ROLES } from "@/lib/performance/roles";

export const BUILD_RANKS = ["emerald", "master"] as const;
export type BuildRank = (typeof BUILD_RANKS)[number];

const tally = z.object({ play: z.number(), win: z.number() });
const picked = tally.extend({ pickRate: z.number() });
const option = picked.extend({ ids: z.array(z.number()) });

export const buildSchema = z.object({
	runes: picked
		.extend({ primary: z.number(), primaryIds: z.array(z.number()), secondary: z.number(), secondaryIds: z.array(z.number()), shards: z.array(z.number()) })
		.nullable(),
	spells: option.nullable(),
	skillMax: picked.extend({ keys: z.array(z.string()) }).nullable(),
	skills: picked.extend({ order: z.array(z.string()) }).nullable(),
	start: option.nullable(),
	boots: option.nullable(),
	cores: z.array(option),
	late: z.array(option),
});

const role = z.enum(ROLES);
const opponent = z.object({ name: z.string(), play: z.number() });
const named = tally.extend({ name: z.string() });

export const analysisSchema = z.object({
	build: buildSchema,
	patch: z.string().nullable(),
	roles: z.array(
		z.object({
			role,
			play: z.number(),
			winRate: z.number(),
			pickRate: z.number(),
			banRate: z.number(),
			roleShare: z.number(),
			kda: z.number(),
			tier: z.number(),
			rank: z.number(),
		}),
	),
});

export const guideSchema = tally.extend({
	build: buildSchema,
	opponents: z.array(opponent),
	tip: z.string().nullable(),
	laneEdge: z.string().nullable(),
	soloKills: z.string().nullable(),
});

const tierEntry = z.object({
	name: z.string(),
	play: z.number(),
	winRate: z.number(),
	roleShare: z.number(),
	tier: z.number(),
	rank: z.number(),
	moved: z.number().nullable(),
});

export const tierListSchema = z.record(role, z.array(tierEntry));
export const partnersSchema = z.array(named);
export const championPlayersSchema = z.array(
	tally.extend({
		rank: z.number(),
		gameName: z.string(),
		tagLine: z.string(),
		tier: z.string().nullable(),
		division: z.number().nullable(),
		lp: z.number().nullable(),
	}),
);

export const buildTiersResponseSchema = z.object({ fetchedAt: z.number().nullable(), roles: tierListSchema.nullable() });
export const buildAnalysisResponseSchema = analysisSchema.extend({ fetchedAt: z.number() });
export const buildMatchupsResponseSchema = z.object({ fetchedAt: z.number(), opponents: z.array(opponent), rated: z.array(named), cores: z.array(option) });
export const buildPartnersResponseSchema = z.object({ role, rows: partnersSchema });
export const championPlayersResponseSchema = z.object({ rows: championPlayersSchema });
export const buildVsResponseSchema = guideSchema.extend({ fetchedAt: z.number() });

export type Tally = z.infer<typeof tally>;
export type BuildOption = z.infer<typeof option>;
export type Build = z.infer<typeof buildSchema>;
export type Analysis = z.infer<typeof analysisSchema>;
export type RoleStats = Analysis["roles"][number];
export type Guide = z.infer<typeof guideSchema>;
export type Opponent = z.infer<typeof opponent>;
export type NamedTally = z.infer<typeof named>;
export type TierEntry = z.infer<typeof tierEntry>;
export type TierList = z.infer<typeof tierListSchema>;
export type ChampionPlayer = z.infer<typeof championPlayersSchema>[number];
export type BuildTiersResponse = z.infer<typeof buildTiersResponseSchema>;
export type BuildAnalysisResponse = z.infer<typeof buildAnalysisResponseSchema>;
export type BuildMatchupsResponse = z.infer<typeof buildMatchupsResponseSchema>;
export type BuildPartnersResponse = z.infer<typeof buildPartnersResponseSchema>;
export type ChampionPlayersResponse = z.infer<typeof championPlayersResponseSchema>;
export type BuildVsResponse = z.infer<typeof buildVsResponseSchema>;
