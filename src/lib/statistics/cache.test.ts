import { describe, expect, it } from "vitest";
import { createStatsCache } from "./cache";

describe("createStatsCache", () => {
	it("keeps one entry per key and misses when the newest game changed", () => {
		const cache = createStatsCache<string>({ ttlMs: 1000, maxKeys: 10 });
		cache.set("p:solo:season", "m1", "old", 0);
		cache.set("p:solo:season", "m2", "new", 1);
		expect(cache.size()).toBe(1);
		expect(cache.get("p:solo:season", "m1", 2)).toBeUndefined();
		expect(cache.get("p:solo:season", "m2", 2)).toBe("new");
	});

	it("expires entries after the ttl", () => {
		const cache = createStatsCache<string>({ ttlMs: 1000, maxKeys: 10 });
		cache.set("k", "m", "v", 0);
		expect(cache.get("k", "m", 999)).toBe("v");
		expect(cache.get("k", "m", 1000)).toBeUndefined();
	});

	it("never grows past maxKeys", () => {
		const cache = createStatsCache<number>({ ttlMs: 60_000, maxKeys: 3 });
		for (let i = 0; i < 10; i++) cache.set(`k${i}`, "m", i, i);
		expect(cache.size()).toBe(3);
		expect(cache.get("k9", "m", 10)).toBe(9);
		expect(cache.get("k0", "m", 10)).toBeUndefined();
	});
});
