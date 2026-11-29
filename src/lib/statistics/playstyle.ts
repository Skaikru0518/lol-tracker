import { type PerformanceScore } from "@/lib/performance/score";
import { CATEGORIES, CATEGORY_BEST_OF, type CategoryId, type MetricId } from "@/lib/performance/weights";
import { type Fact, type PlaystylePayload } from "@/lib/validators/statistics";
import { mainRole, playerOf, type StatsGame } from "./window";

export const MIN_PLAYSTYLE_GAMES = 5;

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

function fact(category: CategoryId, scores: PerformanceScore[], pick: "best" | "worst"): Fact {
	const byMetric = new Map<MetricId, { values: number[]; percentiles: number[] }>();
	for (const s of scores) {
		for (const m of s.categories.find((c) => c.id === category)?.metrics ?? []) {
			const entry = byMetric.get(m.id) ?? { values: [], percentiles: [] };
			entry.values.push(m.value);
			entry.percentiles.push(m.percentile);
			byMetric.set(m.id, entry);
		}
	}
	const all = [...byMetric.entries()].map(([metric, e]) => ({ metric, value: Math.round(mean(e.values) * 100) / 100, percentile: Math.round(mean(e.percentiles)) }));
	// Like the scoring, a best-of group (damage dealt / taken / healing) only counts through its best metric
	const group = CATEGORY_BEST_OF[category] ?? [];
	const groupBest = all.filter((m) => group.includes(m.metric)).sort((a, b) => b.percentile - a.percentile)[0];
	const ranked = all
		.filter((m) => !group.includes(m.metric) || m === groupBest)
		.sort((a, b) => (pick === "best" ? b.percentile - a.percentile : a.percentile - b.percentile));
	// A category without metric detail still names itself; the UI then shows only its label
	return ranked[0] ? { category, ...ranked[0] } : { category, metric: "kda", value: 0, percentile: 50 };
}

/** Category averages on the main role; strengths and weaknesses are its two best and two worst categories. */
export function playstyle(games: StatsGame[], scores: Record<string, PerformanceScore>, puuid: string): PlaystylePayload | null {
	const role = mainRole(games, puuid);
	if (!role) return null;
	const roleGames = games.filter((g) => playerOf(g, puuid)?.teamPosition === role);
	const scored = roleGames.flatMap((g) => (scores[g.matchId] ? [scores[g.matchId]] : []));
	if (scored.length < MIN_PLAYSTYLE_GAMES) return null;

	const categories = CATEGORIES.map((id) => {
		const values = scored.flatMap((s) => s.categories.filter((c) => c.id === id).map((c) => c.score));
		return { id, score: values.length ? Math.round(mean(values)) : 0 };
	}).sort((a, b) => b.score - a.score);

	return {
		role,
		roleGames: roleGames.length,
		scoredGames: scored.length,
		categories,
		strengths: categories.slice(0, 2).map((c) => fact(c.id, scored, "best")),
		weaknesses: categories.slice(-2).reverse().map((c) => fact(c.id, scored, "worst")),
	};
}
