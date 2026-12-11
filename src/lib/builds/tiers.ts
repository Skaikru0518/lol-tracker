import { type Grade } from "@/lib/performance/grades";

const GRADE_BY_TIER: Grade[] = ["S", "A", "B", "C", "D"];
const S_PLUS_RANKS = 3;

/** OP.GG grades champions 1–5 per role; the three best of tier 1 become S+. */
export function tierGrade(tier: number, rank: number): Grade {
	if (tier < 1 || (tier === 1 && rank <= S_PLUS_RANKS)) return "S+";
	return GRADE_BY_TIER[tier - 1] ?? "D";
}
