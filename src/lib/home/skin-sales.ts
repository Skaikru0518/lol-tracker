import { z } from "zod";
import { createCache } from "@/lib/builds/cache";
import { getAppSetting, setAppSetting } from "@/lib/server/app-settings";
import { type SkinSale, skinSaleSchema } from "@/lib/validators/skin-sales";

const SHOP_URL = "https://itemshop.gg/api/v1/shop/league-of-legends";
const TIMEOUT_MS = 10_000;
const SKIN_ID = /^item:skin:(\d+)$/;

const rawItem = z.object({
	id: z.string(),
	name: z.string(),
	price: z.object({ amount: z.number().nullable(), currency: z.string().nullable(), regular: z.number().nullable() }),
	availability: z.object({ from: z.iso.datetime({ offset: true }).nullable(), until: z.iso.datetime({ offset: true }).nullable() }),
});

const rawShop = z.object({ data: z.object({ sections: z.array(z.object({ upcoming: z.boolean(), items: z.array(z.unknown()) })) }) });
const cacheRow = z.object({ data: z.unknown(), fetchedAt: z.number() });

/** The discounted skins among everything in the shop, biggest discount first. */
export function toSkinSales(raw: unknown): SkinSale[] {
	return rawShop
		.parse(raw)
		.data.sections.filter((section) => !section.upcoming)
		.flatMap((section) => section.items.flatMap((item) => rawItem.safeParse(item).data ?? []))
		.flatMap(({ id, name, price: { amount, currency, regular }, availability: { from, until } }) => {
			const skinId = Number(SKIN_ID.exec(id)?.[1]);
			if (!skinId || currency !== "RP" || amount === null || regular === null || amount >= regular || !from || !until) return [];
			return [
				{
					championId: Math.floor(skinId / 1000),
					skin: skinId % 1000,
					name,
					price: amount,
					original: regular,
					percentOff: Math.round((1 - amount / regular) * 100),
					startsAt: Date.parse(from),
					endsAt: Date.parse(until),
				},
			];
		})
		.sort((a, b) => b.percentOff - a.percentOff);
}

async function fetchShop(): Promise<unknown> {
	// Over 2 MB with every chroma in it, above the Next data cache limit; the AppSettings row is the cache
	const res = await fetch(SHOP_URL, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
	if (!res.ok) throw new Error(`itemshop.gg ${res.status}`);
	return res.json();
}

const settingsCache = createCache({
	get: async (key) => {
		const row = await getAppSetting(key);
		return row ? (cacheRow.safeParse(JSON.parse(row)).data ?? null) : null;
	},
	set: (key, data, fetchedAt) => setAppSetting(key, JSON.stringify({ data, fetchedAt })),
	deleteBefore: async () => 0,
});

/** The skins on sale at `now`, asked from itemshop.gg once a day. Rejects when no sale is running. */
export async function loadSkinSales(load: () => Promise<unknown> = fetchShop, cache: Pick<typeof settingsCache, "read"> = settingsCache, now = Date.now()): Promise<SkinSale[]> {
	const running = (sales: SkinSale[]) => sales.filter((s) => s.startsAt <= now && now < s.endsAt);
	// A stored list without a running sale does not count as stored, so the next week is fetched at once
	const current = z.array(skinSaleSchema).refine((sales) => running(sales).length > 0);
	const { data } = await cache.read("SKIN_SALES", current, async () => {
		const sales = toSkinSales(await load());
		// Thrown, not stored: a failed load is not repeated for ten minutes
		if (running(sales).length === 0) throw new Error("No skin sale is running");
		return sales;
	});
	return running(data);
}
