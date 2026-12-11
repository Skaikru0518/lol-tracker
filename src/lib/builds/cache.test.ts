import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { type CacheRow, type CacheStore, createCache } from "./cache";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const MIN = 60_000;
const schema = z.object({ v: z.number() });
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup() {
	const rows = new Map<string, CacheRow>();
	const clock = { now: 100 * DAY };
	const store: CacheStore = {
		get: async (key) => rows.get(key) ?? null,
		set: async (key, data, fetchedAt) => void rows.set(key, { data, fetchedAt }),
		deleteBefore: async (time) => {
			const old = [...rows].filter(([, row]) => row.fetchedAt < time).map(([key]) => key);
			for (const key of old) rows.delete(key);
			return old.length;
		},
	};
	let v = 0;
	let error: Error | null = null;
	const load = vi.fn(async () => {
		if (error) throw error;
		return { v: ++v };
	});
	return { rows, clock, store, load, cache: createCache(store, () => clock.now), fail: (e: Error | null) => (error = e) };
}

describe("createCache", () => {
	beforeEach(() => {
		vi.spyOn(console, "error").mockImplementation(() => undefined);
	});

	it("loads a missing key once and stores it under a versioned key", async () => {
		const { cache, load, rows, clock } = setup();
		const [a, b] = await Promise.all([cache.read("k", schema, load), cache.read("k", schema, load)]);
		expect(load).toHaveBeenCalledTimes(1);
		expect(a).toEqual({ data: { v: 1 }, fetchedAt: clock.now });
		expect(b).toEqual(a);
		expect([...rows.keys()]).toEqual(["v1:k"]);
	});

	it("serves a copy under a day old without loading", async () => {
		const { cache, load, clock } = setup();
		await cache.read("k", schema, load);
		clock.now += 23 * HOUR;
		expect((await cache.read("k", schema, load)).data).toEqual({ v: 1 });
		expect(load).toHaveBeenCalledTimes(1);
	});

	it("serves a copy under a week old and refreshes it behind the visitor", async () => {
		const { cache, load, clock } = setup();
		await cache.read("k", schema, load);
		clock.now += 25 * HOUR;
		expect((await cache.read("k", schema, load)).data).toEqual({ v: 1 });
		await settle();
		expect((await cache.read("k", schema, load)).data).toEqual({ v: 2 });
		expect(load).toHaveBeenCalledTimes(2);
	});

	it("waits for a new copy after a week, and falls back to the old one", async () => {
		const { cache, load, clock, fail } = setup();
		await cache.read("k", schema, load);
		clock.now += 8 * DAY;
		expect((await cache.read("k", schema, load)).data).toEqual({ v: 2 });
		clock.now += 8 * DAY;
		fail(new Error("down"));
		expect((await cache.read("k", schema, load)).data).toEqual({ v: 2 });
	});

	it("leaves a failed key alone for ten minutes", async () => {
		const { cache, load, clock, fail } = setup();
		fail(new Error("down"));
		await expect(cache.read("k", schema, load)).rejects.toThrow("down");
		clock.now += 9 * MIN;
		await expect(cache.read("k", schema, load)).rejects.toThrow("down");
		expect(load).toHaveBeenCalledTimes(1);
		clock.now += 2 * MIN;
		fail(null);
		expect((await cache.read("k", schema, load)).data).toEqual({ v: 1 });
	});

	it("also rests after a failed background refresh", async () => {
		const { cache, load, clock, fail } = setup();
		await cache.read("k", schema, load);
		clock.now += 25 * HOUR;
		fail(new Error("down"));
		await cache.read("k", schema, load);
		await settle();
		await cache.read("k", schema, load);
		await settle();
		expect(load).toHaveBeenCalledTimes(2);
	});

	it("reloads a row that no longer fits the schema", async () => {
		const { cache, load, rows, clock } = setup();
		rows.set("v1:k", { data: { old: true }, fetchedAt: clock.now });
		expect((await cache.read("k", schema, load)).data).toEqual({ v: 1 });
	});

	it("still answers while the database is unavailable, without asking again for every visitor", async () => {
		const { store, load, clock } = setup();
		const down = async () => Promise.reject(new Error("db"));
		const cache = createCache({ ...store, get: down, set: down }, () => clock.now);
		expect((await cache.read("k", schema, load)).data).toEqual({ v: 1 });
		expect((await cache.read("k", schema, load)).data).toEqual({ v: 1 });
		expect(load).toHaveBeenCalledTimes(1);
	});

	it("peeks at any age without loading, and prunes rows past 30 days", async () => {
		const { cache, clock } = setup();
		expect(await cache.peek("k", schema)).toBeNull();
		await cache.write("k", { v: 9 });
		clock.now += 29 * DAY;
		expect((await cache.peek("k", schema))?.data).toEqual({ v: 9 });
		expect(await cache.prune()).toBe(0);
		clock.now += 2 * DAY;
		expect(await cache.prune()).toBe(1);
		expect(await cache.peek("k", schema)).toBeNull();
	});
});
