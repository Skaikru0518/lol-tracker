import { z } from "zod";

export const ladderRowSchema = z.object({
	position: z.number(),
	puuid: z.string(),
	tier: z.enum(["CHALLENGER", "GRANDMASTER", "MASTER"]),
	leaguePoints: z.number(),
	wins: z.number(),
	losses: z.number(),
	winRate: z.number(),
	gameName: z.string().nullable(),
	tagLine: z.string().nullable(),
	role: z.string().nullable(),
	roleShare: z.number().nullable(),
	championIds: z.array(z.number()),
});

export const ladderPageSchema = z.object({ rows: z.array(ladderRowSchema), total: z.number(), updatedAt: z.number(), nextUpdateAt: z.number().nullable(), cutoffs: z.object({ challenger: z.number().nullable(), grandmaster: z.number().nullable() }) });

export type LadderRow = z.infer<typeof ladderRowSchema>;
export type LadderPage = z.infer<typeof ladderPageSchema>;
