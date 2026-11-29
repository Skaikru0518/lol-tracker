import { z } from "zod";
import { ROLES } from "@/lib/performance/roles";
import { CATEGORIES, METRIC_IDS } from "@/lib/performance/weights";
import { STATS_RANGES } from "@/lib/statistics/window";
import { duoPartnerSchema } from "./duo";

const roleSchema = z.enum(ROLES);

export const factSchema = z.object({ category: z.enum(CATEGORIES), metric: z.enum(METRIC_IDS), value: z.number(), percentile: z.number() });
export type Fact = z.infer<typeof factSchema>;

export const playstyleSchema = z.object({
	role: roleSchema,
	roleGames: z.number(),
	scoredGames: z.number(),
	categories: z.array(z.object({ id: z.enum(CATEGORIES), score: z.number() })),
	strengths: z.array(factSchema),
	weaknesses: z.array(factSchema),
});
export type PlaystylePayload = z.infer<typeof playstyleSchema>;

export const teammatesSchema = z.object({ winRate: z.number(), best: z.array(duoPartnerSchema), tough: z.array(duoPartnerSchema) });
export type TeammatesPayload = z.infer<typeof teammatesSchema>;

export const LENGTH_BUCKETS = ["lt20", "20-25", "25-30", "30-35", "35+"] as const;
export const TILT_STATES = ["w2", "w1", "l1", "l2", "l3"] as const;

const sideSchema = z.object({ games: z.number(), winRate: z.number(), firstBlood: z.number(), firstDragon: z.number(), firstTower: z.number(), kda: z.number() });
export type SidePayload = z.infer<typeof sideSchema>;

export const patternsSchema = z.object({
	games: z.number(),
	roles: z.array(z.object({ role: roleSchema, games: z.number(), winRate: z.number(), avgScore: z.number().nullable(), champions: z.array(z.string()) })),
	mainRole: roleSchema.nullable(),
	offRole: z.object({ mainWinRate: z.number(), offWinRate: z.number(), offGames: z.number() }).nullable(),
	length: z.object({ buckets: z.array(z.object({ id: z.enum(LENGTH_BUCKETS), games: z.number(), winRate: z.number() })), averageMinutes: z.number() }),
	tilt: z.object({ overallWinRate: z.number(), rows: z.array(z.object({ id: z.enum(TILT_STATES), games: z.number(), winRate: z.number() })) }),
	sides: z.object({ blue: sideSchema, red: sideSchema }),
});
export type PatternsPayload = z.infer<typeof patternsSchema>;

export const levelSchema = z.object({ absolute: z.number(), tier: z.string(), rank: z.string() });
export type Level = z.infer<typeof levelSchema>;

export const rankCheckSchema = z.object({
	current: levelSchema,
	games: z.array(
		z.object({ matchId: z.string(), gameCreation: z.number(), win: z.boolean(), championName: z.string(), kills: z.number(), deaths: z.number(), assists: z.number(), level: levelSchema, base: z.number() }),
	),
	landing: z.object({ above: z.number(), at: z.number(), below: z.number() }),
	// Medians in divisions against the rank each game was played at
	winsVsLosses: z.object({ win: z.number().nullable(), loss: z.number().nullable(), gapDivisions: z.number().nullable() }),
});
export type RankCheckPayload = z.infer<typeof rankCheckSchema>;

// Divisions relative to the player's own rank only, so nothing here names a tier
export const readinessSchema = z.object({
	score: z.number().nullable(),
	label: z.enum(["falling", "holding", "climbing"]).nullable(),
	games: z.number(),
	champions: z.array(z.object({ championName: z.string(), games: z.number(), divisions: z.number() })),
});
export type ReadinessPayload = z.infer<typeof readinessSchema>;

export const statisticsSchema = z.object({
	coverage: z.object({ analysed: z.number(), total: z.number().nullable(), range: z.enum(STATS_RANGES) }),
	playstyle: playstyleSchema.nullable(),
	teammates: teammatesSchema,
	patterns: patternsSchema.nullable(),
	rank: rankCheckSchema.optional(),
	readiness: readinessSchema.optional(),
});
export type StatisticsPayload = z.infer<typeof statisticsSchema>;
