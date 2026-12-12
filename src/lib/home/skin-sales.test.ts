import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { type CacheRow, createCache } from "@/lib/builds/cache";
import { loadSkinSales, toSkinSales } from "./skin-sales";

type Item = { id: string; name: string; price: object; availability: object };
const answer = JSON.parse(readFileSync(new URL("./__fixtures__/skin-shop.json", import.meta.url), "utf8")) as { data: { sections: { items: Item[] }[] } };
const items = answer.data.sections[0].items;
const shop = (list: object[], section: object = {}) => ({ data: { sections: [{ upcoming: false, items: list, ...section }] } });
const END = Date.parse("2026-12-14T18:00:00Z");
const DURING = Date.parse("2026-12-11T12:00:00Z");

describe("toSkinSales", () => {
	it("reads a skin with its price, original price and end, and leaves out chromas, champions, boosts and the Mythic Shop", () => {
		const sales = toSkinSales(answer);
		expect(sales).toHaveLength(15);
		expect(sales.find((s) => s.name === "Arclight Yorick")).toEqual({
			championId: 83,
			skin: 3,
			name: "Arclight Yorick",
			price: 607,
			original: 1350,
			percentOff: 55,
			startsAt: Date.parse("2026-12-07T18:00:00Z"),
			endsAt: END,
		});
	});

	it("puts the biggest discount first", () => {
		const percents = toSkinSales(answer).map((s) => s.percentOff);
		expect(percents).toEqual([...percents].sort((a, b) => b - a));
		expect(toSkinSales(answer).find((s) => s.name === "Breadsticks Irelia")?.percentOff).toBe(28);
	});

	it("skips skins at full price, without an end or not on sale yet, and rejects another shape", () => {
		const [skin] = items;
		expect(toSkinSales(shop([{ ...skin, price: { amount: 1350, currency: "RP", regular: 1350 } }]))).toEqual([]);
		expect(toSkinSales(shop([{ ...skin, price: { amount: null, currency: null, regular: null } }]))).toEqual([]);
		expect(toSkinSales(shop([{ ...skin, availability: { from: null, until: null } }]))).toEqual([]);
		expect(toSkinSales(shop([skin], { upcoming: true }))).toEqual([]);
		expect(() => toSkinSales({ data: {} })).toThrow();
	});

	it("reads times with an offset and skips a malformed item instead of losing the whole list", () => {
		const [skin] = items;
		const offset = { ...skin, availability: { from: "2026-12-07T18:00:00+00:00", until: "2026-12-14T18:00:00+00:00" } };
		expect(toSkinSales(shop([offset, { id: "item:skin:1", price: "free" }])).map((s) => s.endsAt)).toEqual([END]);
	});
});

describe("loadSkinSales", () => {
	function setup() {
		let now = DURING;
		const rows = new Map<string, CacheRow>();
		const cache = createCache({ get: async (k) => rows.get(k) ?? null, set: async (k, data, fetchedAt) => void rows.set(k, { data, fetchedAt }), deleteBefore: async () => 0 }, () => now);
		const call = vi.fn(async (): Promise<unknown> => answer);
		return { call, at: (time: number) => ((now = time), loadSkinSales(call, cache, time)) };
	}

	beforeEach(() => {
		vi.spyOn(console, "error").mockImplementation(() => undefined);
	});

	it("asks once while the sale runs", async () => {
		const { call, at } = setup();
		expect(await at(DURING)).toHaveLength(15);
		await at(DURING + 60_000);
		expect(call).toHaveBeenCalledTimes(1);
	});

	it("never returns an ended sale, fetches the next one, and waits between tries while there is none", async () => {
		const { call, at } = setup();
		await at(END - 60_000);
		await expect(at(END)).rejects.toThrow("No skin sale is running");
		await expect(at(END + 60_000)).rejects.toThrow();
		expect(call).toHaveBeenCalledTimes(2);
		call.mockResolvedValue(shop(items.slice(0, 15).map((i) => ({ ...i, availability: { from: "2026-12-14T18:00:00Z", until: "2026-12-21T18:00:00Z" } }))));
		expect(await at(END + 11 * 60_000)).toHaveLength(15);
	});

	it("leaves out entries that ended before the others or have not started", async () => {
		const { call, at } = setup();
		const [a, b, c] = items;
		call.mockResolvedValue(
			shop([{ ...a, availability: { ...a.availability, until: "2026-12-10T18:00:00Z" } }, { ...b, availability: { ...b.availability, from: "2026-12-12T18:00:00Z" } }, c]),
		);
		expect((await at(DURING)).map((s) => s.name)).toEqual([c.name]);
	});
});
