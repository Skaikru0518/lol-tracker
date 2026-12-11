import { type BuildOption, type Guide, type NamedTally, type Tally } from "@/lib/validators/builds";

export const winShare = ({ play, win }: Tally) => (play > 0 ? win / play : 0);

/** A champion's record into each opponent, best first. */
export function rateOpponents(guides: { name: string; guide: Guide }[]): NamedTally[] {
	return guides
		.map(({ name, guide }) => ({ name, play: guide.play, win: guide.win }))
		.filter((c) => c.play > 0)
		.sort((a, b) => winShare(b) - winShare(a));
}

/** Both ends of a best-first list, hardest first on the second; a short list is split so nobody is on both. */
export function bestAndWorst(rated: NamedTally[], size = 5): { best: NamedTally[]; worst: NamedTally[] } {
	const best = rated.slice(0, Math.min(size, Math.ceil(rated.length / 2)));
	return { best, worst: rated.slice(best.length).slice(-size).reverse() };
}

/** The most played core builds over several matchups. */
export function sumCores(guides: Guide[], count = 3): BuildOption[] {
	const byItems = new Map<string, BuildOption>();
	for (const core of guides.flatMap((g) => g.build.cores)) {
		const key = core.ids.join();
		const sum = byItems.get(key);
		// A share of one matchup says nothing about the sum
		byItems.set(key, { ids: core.ids, play: (sum?.play ?? 0) + core.play, win: (sum?.win ?? 0) + core.win, pickRate: 0 });
	}
	return [...byItems.values()].sort((a, b) => b.play - a.play).slice(0, count);
}
