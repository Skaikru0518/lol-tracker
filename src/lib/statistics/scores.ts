import { prisma } from "@/lib/server/db";
import { scoreAndCache } from "@/lib/performance/batch";
import { type PerformanceScore } from "@/lib/performance/score";

/** The player's full performance per match: cached rows first, the rest scored from stored data; unscorable games are left out. */
export async function playerScores(matchIds: string[], puuid: string): Promise<Record<string, PerformanceScore>> {
	const result: Record<string, PerformanceScore> = {};
	if (matchIds.length === 0) return result;
	const cached = await prisma.matchPerformance.findMany({ where: { matchId: { in: matchIds } }, select: { matchId: true, data: true } });
	for (const row of cached) {
		const score = (row.data as unknown as Record<string, PerformanceScore>)[puuid];
		if (score) result[row.matchId] = score;
	}
	const cachedIds = new Set(cached.map((c) => c.matchId));
	const fresh = await scoreAndCache(matchIds.filter((id) => !cachedIds.has(id)));
	for (const [matchId, scores] of Object.entries(fresh)) if (scores[puuid]) result[matchId] = scores[puuid];
	return result;
}
