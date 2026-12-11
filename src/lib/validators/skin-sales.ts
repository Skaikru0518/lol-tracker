import { z } from "zod";

export const skinSaleSchema = z.object({
	/** Riot champion id, for the Data Dragon lookup. */
	championId: z.number(),
	/** Skin number of the champion, as used in splash addresses. */
	skin: z.number(),
	name: z.string(),
	price: z.number(),
	original: z.number(),
	percentOff: z.number(),
	startsAt: z.number(),
	endsAt: z.number(),
});

export const skinSalesSchema = z.object({ skins: z.array(skinSaleSchema) });

export type SkinSale = z.infer<typeof skinSaleSchema>;
export type SkinSales = z.infer<typeof skinSalesSchema>;
