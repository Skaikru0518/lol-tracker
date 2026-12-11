import { z } from "zod";
import { opggCache } from "@/lib/builds/cache";
import { callOpgg } from "@/lib/builds/opgg-client";
import { type SkinSale, skinSaleSchema } from "@/lib/validators/skin-sales";

const RP_PRICES = [390, 520, 750, 975, 1350, 1820, 3250];
// The price and the rate both arrive rounded, so the sum misses the shop price by up to about 1%
const PRICE_TOLERANCE = 0.02;

const rawSales = z.object({
	data: z.array(
		z.object({
			champion_id: z.number(),
			skin_id: z.number(),
			skin_name: z.string(),
			currency: z.string(),
			cost: z.number(),
			discount_rate: z.number().gt(0).lt(1),
			started_at: z.iso.datetime({ offset: true }),
			ended_at: z.iso.datetime({ offset: true }),
		}),
	),
});

function originalPrice(cost: number, rate: number): number | null {
	const estimate = cost / (1 - rate);
	return RP_PRICES.find((price) => Math.abs(estimate / price - 1) < PRICE_TOLERANCE) ?? null;
}

/** OP.GG's discounted skins sold for RP, biggest discount first. */
export function toSkinSales(raw: unknown): SkinSale[] {
	return rawSales
		.parse(raw)
		.data.filter((s) => s.currency === "RP")
		.map((s) => ({
			championId: s.champion_id,
			skin: s.skin_id % 1000,
			name: s.skin_name,
			price: s.cost,
			original: originalPrice(s.cost, s.discount_rate),
			percentOff: Math.round(s.discount_rate * 100),
			startsAt: Date.parse(s.started_at),
			endsAt: Date.parse(s.ended_at),
		}))
		.sort((a, b) => b.percentOff - a.percentOff);
}

/** The skins on sale at `now`, asked from OP.GG once a day. Rejects when no sale is running. */
export async function loadSkinSales(call: typeof callOpgg = callOpgg, cache: Pick<typeof opggCache, "read"> = opggCache, now = Date.now()): Promise<SkinSale[]> {
	const running = (sales: SkinSale[]) => sales.filter((s) => s.startsAt <= now && now < s.endsAt);
	// A stored list without a running sale does not count as stored, so the next week is fetched at once
	const current = z.array(skinSaleSchema).refine((sales) => running(sales).length > 0);
	const { data } = await cache.read("skin-sales", current, async () => {
		const sales = toSkinSales(
			await call("lol_list_discounted_skins", { desired_output_fields: ["data[].{champion_id,skin_id,skin_name,currency,cost,discount_rate,started_at,ended_at}"] }),
		);
		// Thrown, not stored: a failed load is not repeated for ten minutes
		if (running(sales).length === 0) throw new Error("No skin sale is running");
		return sales;
	});
	return running(data);
}
