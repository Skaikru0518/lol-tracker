import { type Platform } from "@/lib/game/platforms";
import { getApexLeague, type ApexLeagueEntry } from "@/lib/riot/apex";
import { buildLadder, LADDER_TIERS, type LadderEntry, type LadderTier } from "./order";

const TTL_MS = 15 * 60 * 1000;

type Ladder = { entries: LadderEntry[]; updatedAt: number };
type FetchLeague = (platform: Platform, tier: "challenger" | "grandmaster" | "master", queue: "RANKED_SOLO_5x5") => Promise<{ entries: ApexLeagueEntry[] }>;

// shortcut: per-process cache, fine for the single web pod; move to shared storage if the app scales out
const cache = new Map<Platform, Ladder>();
const inFlight = new Map<Platform, Promise<Ladder>>();

async function fetchLadder(platform: Platform, fetchLeague: FetchLeague, now: number): Promise<Ladder> {
	const leagues = await Promise.all(LADDER_TIERS.map(async (tier) => [tier, (await fetchLeague(platform, tier.toLowerCase() as Lowercase<LadderTier>, "RANKED_SOLO_5x5")).entries] as const));
	return { entries: buildLadder(Object.fromEntries(leagues) as Record<LadderTier, ApexLeagueEntry[]>), updatedAt: now };
}

/** The platform's Solo/Duo ladder, refreshed at most every 15 minutes; a failed refresh keeps serving the previous one. */
export function ladder(platform: Platform, fetchLeague: FetchLeague = getApexLeague, now: () => number = Date.now): Promise<Ladder> {
	const cached = cache.get(platform);
	if (cached && now() - cached.updatedAt < TTL_MS) return Promise.resolve(cached);
	let pending = inFlight.get(platform);
	if (!pending) {
		pending = fetchLadder(platform, fetchLeague, now())
			.then((fresh) => {
				cache.set(platform, fresh);
				return fresh;
			})
			.catch((error) => {
				if (cached) return cached;
				throw error;
			})
			.finally(() => inFlight.delete(platform));
		inFlight.set(platform, pending);
	}
	return pending;
}

export function resetLadderCache(): void {
	cache.clear();
	inFlight.clear();
}
