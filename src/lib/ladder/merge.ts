import { type LadderRow } from "@/lib/validators/ladder";

/** Pages in order without repeats: the ladder can refresh between pages and shift players across a page edge. */
export function mergeLadderPages(pages: LadderRow[][]): LadderRow[] {
	const seen = new Set<string>();
	return pages.flat().filter((row) => !seen.has(row.puuid) && seen.add(row.puuid));
}
