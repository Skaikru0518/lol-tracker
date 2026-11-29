/** One entry per key, valid while the newest game is unchanged and the ttl has not passed; never more than `maxKeys`. */
export function createStatsCache<T>({ ttlMs, maxKeys }: { ttlMs: number; maxKeys: number }) {
	const entries = new Map<string, { newest: string; at: number; value: T }>();
	return {
		get(key: string, newest: string, now: number): T | undefined {
			const hit = entries.get(key);
			return hit && hit.newest === newest && now - hit.at < ttlMs ? hit.value : undefined;
		},
		set(key: string, newest: string, value: T, now: number) {
			entries.delete(key);
			entries.set(key, { newest, at: now, value });
			if (entries.size <= maxKeys) return;
			for (const [k, e] of entries) if (now - e.at >= ttlMs) entries.delete(k);
			// Map keeps insertion order, so the first keys are the oldest writes
			for (const k of entries.keys()) {
				if (entries.size <= maxKeys) break;
				entries.delete(k);
			}
		},
		size: () => entries.size,
	};
}
