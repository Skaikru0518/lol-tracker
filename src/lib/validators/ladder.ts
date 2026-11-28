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
	profileIconId: z.number().nullable(),
});

export const ladderPageSchema = z.object({ rows: z.array(ladderRowSchema), total: z.number(), updatedAt: z.number() });

export type LadderRow = z.infer<typeof ladderRowSchema>;
export type LadderPage = z.infer<typeof ladderPageSchema>;
