import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { type CacheRow, createCache } from "@/lib/builds/cache";
import { parseOpggText } from "@/lib/builds/opgg-text";
import { loadSkinSales, toSkinSales } from "./skin-sales";

const answer = parseOpggText(readFileSync(new URL("../builds/__fixtures__/skin-sales.txt", import.meta.url), "utf8")) as { data: Record<string, unknown>[] };
const END = Date.parse("2026-12-14T00:00:00Z");
const DURING = Date.parse("2026-12-11T12:00:00Z");

describe("toSkinSales", () => {
	it("reads a skin with its price, original price and end", () => {
		const sales = toSkinSales(answer);
		expect(sales).toHaveLength(15);
		expect(sales.find((s) => s.name === "Arclight Yorick")).toEqual({
			championId: 83,
			skin: 3,
			name: "Arclight Yorick",
			price: 607,
			original: 1350,
			percentOff: 55,
			startsAt: Date.parse("2026-12-07T00:00:00Z"),
			endsAt: END,
		});
	});

	it("snaps every original price to a shop price and puts the biggest discount first", () => {
		const sales = toSkinSales(answer);
		const original = Object.fromEntries(sales.map((s) => [s.name, s.original]));
		expect(original).toMatchObject({ "Aristocrat Vayne": 520, "Pentakill Karthus": 750, "Runeguard Volibear": 975, "Breadsticks Irelia": 1350, "PROJECT: Sejuani": 1350, "Cafe Cuties Gwen": 1350 });
		expect(sales.map((s) => s.percentOff)).toEqual(sales.map((s) => s.percentOff).sort((a, b) => b - a));
	});

	it("gives no original price when no shop price is close, and skips other currencies", () => {
		const entry = answer.data[0];
		expect(toSkinSales({ data: [{ ...entry, cost: 700, discount_rate: 0.4 }] })[0].original).toBeNull();
		expect(toSkinSales({ data: [{ ...entry, currency: "BE" }] })).toEqual([]);
		expect(() => toSkinSales({ data: [{ ...entry, cost: undefined }] })).toThrow();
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
		const next = { data: answer.data.map((d) => ({ ...d, started_at: "2026-12-14T09:00:00+09:00", ended_at: "2026-12-21T09:00:00+09:00" })) };
		call.mockResolvedValue(next);
		expect(await at(END + 11 * 60_000)).toHaveLength(15);
	});

	it("leaves out entries that ended before the others or have not started", async () => {
		const { call, at } = setup();
		const [a, b, c] = answer.data;
		call.mockResolvedValue({ data: [{ ...a, ended_at: "2026-12-10T09:00:00+09:00" }, { ...b, started_at: "2026-12-12T09:00:00+09:00" }, c] });
		expect((await at(DURING)).map((s) => s.name)).toEqual([c.skin_name]);
	});
});
