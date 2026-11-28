import { type Platform } from "@/lib/game/platforms";
import { getApexLeague, type ApexLeagueEntry } from "@/lib/riot/apex";
import { buildLadder, LADDER_TIERS, type LadderEntry, type LadderTier } from "./order";
import { DAY_MS } from "./schedule";

// The daily cron refreshes the ladder; visitors only fetch when the cache is empty or that run was missed
const TTL_MS = DAY_MS + 30 * 60 * 1000;
// Only a Riot 429 pauses the limiter, so outages are throttled here: one retry per 2 minutes, not one per visitor
const RETRY_MS = 2 * 60 * 1000;

type Ladder = { entries: LadderEntry[]; updatedAt: number };
type FetchLeague = (platform: Platform, tier: "challenger" | "grandmaster" | "master", queue: "RANKED_SOLO_5x5") => Promise<{ entries: ApexLeagueEntry[] }>;

// shortcut: per-process cache, fine for the single web pod; move to shared storage if the app scales out
const cache = new Map<Platform, Ladder>();
const inFlight = new Map<Platform, Promise<Ladder>>();
const failed = new Map<Platform, { at: number; error: unknown }>();

async function fetchLadder(platform: Platform, fetchLeague: FetchLeague, now: number): Promise<Ladder> {
	const leagues = await Promise.all(LADDER_TIERS.map(async (tier) => [tier, (await fetchLeague(platform, tier.toLowerCase() as Lowercase<LadderTier>, "RANKED_SOLO_5x5")).entries] as const));
	return { entries: buildLadder(Object.fromEntries(leagues) as Record<LadderTier, ApexLeagueEntry[]>), updatedAt: now };
}

/** The platform's Solo/Duo ladder from the cache; fetched only when empty or a day old, a failed fetch keeps the previous one and is retried after 2 minutes. */
export function ladder(platform: Platform, fetchLeague: FetchLeague = getApexLeague, now: () => number = Date.now): Promise<Ladder> {
	const cached = cache.get(platform);
	if (cached && now() - cached.updatedAt < TTL_MS) return Promise.resolve(cached);
	const lastFailure = failed.get(platform);
	if (lastFailure && now() - lastFailure.at < RETRY_MS) return cached ? Promise.resolve(cached) : Promise.reject(lastFailure.error);
	let pending = inFlight.get(platform);
	if (!pending) {
		pending = fetchLadder(platform, fetchLeague, now())
			.then((fresh) => {
				cache.set(platform, fresh);
				failed.delete(platform);
				return fresh;
			})
			.catch((error) => {
				failed.set(platform, { at: now(), error });
				if (cached) return cached;
				throw error;
			})
			.finally(() => inFlight.delete(platform));
		inFlight.set(platform, pending);
	}
	return pending;
}

/** The daily cron's refresh: always fetches; on failure the previous ladder stays and the error is thrown. */
export async function forceRefreshLadder(platform: Platform, fetchLeague: FetchLeague = getApexLeague, now: () => number = Date.now): Promise<Ladder> {
	await inFlight.get(platform)?.catch(() => undefined);
	const fresh = await fetchLadder(platform, fetchLeague, now());
	cache.set(platform, fresh);
	failed.delete(platform);
	return fresh;
}

export function resetLadderCache(): void {
	cache.clear();
	inFlight.clear();
	failed.clear();
}
