import { type ApexLeagueEntry } from "@/lib/riot/apex";

export const LADDER_TIERS = ["CHALLENGER", "GRANDMASTER", "MASTER"] as const;
export type LadderTier = (typeof LADDER_TIERS)[number];

export interface LadderEntry {
	position: number;
	puuid: string;
	tier: LadderTier;
	leaguePoints: number;
	wins: number;
	losses: number;
}

/** Challenger, then Grandmaster, then Master, each by LP, wins and puuid; a puuid listed twice during a promotion keeps its higher tier. */
export function buildLadder(leagues: Record<LadderTier, ApexLeagueEntry[]>): LadderEntry[] {
	const seen = new Set<string>();
	const rows: Omit<LadderEntry, "position">[] = [];
	for (const tier of LADDER_TIERS) {
		const sorted = [...leagues[tier]].sort((a, b) => b.leaguePoints - a.leaguePoints || b.wins - a.wins || a.puuid.localeCompare(b.puuid));
		for (const e of sorted) {
			if (seen.has(e.puuid)) continue;
			seen.add(e.puuid);
			rows.push({ puuid: e.puuid, tier, leaguePoints: e.leaguePoints, wins: e.wins, losses: e.losses });
		}
	}
	return rows.map((r, i) => ({ position: i + 1, ...r }));
}
