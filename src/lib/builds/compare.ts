import { type Build } from "@/lib/validators/builds";

const sorted = (ids: number[]) => [...ids].sort((a, b) => a - b).join();
const runeIds = ({ primaryIds, secondaryIds, shards }: NonNullable<Build["runes"]>) => `${sorted([...primaryIds, ...secondaryIds])}|${shards.join()}`;

/** What a matchup's build does differently from the champion's usual one; a side without data counts as no change. */
export function changedFrom(usual: Build, current: Build): { runes: boolean; skills: boolean; spells: number[]; items: number[] } {
	const added = (ids: number[] = [], before: number[] = []) => (before.length > 0 ? ids.filter((id) => !before.includes(id)) : []);
	const usualCore = usual.cores.at(0)?.ids;
	return {
		runes: !!usual.runes && !!current.runes && runeIds(usual.runes) !== runeIds(current.runes),
		skills: !!usual.skills && !!current.skills && usual.skills.order.join() !== current.skills.order.join(),
		spells: added(current.spells?.ids, usual.spells?.ids),
		items: [...added(current.start?.ids, usual.start?.ids), ...added(current.boots?.ids, usual.boots?.ids), ...added(current.cores.flatMap((c) => c.ids), usualCore)],
	};
}
