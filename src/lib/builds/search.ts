import { ROLES, type Role } from "@/lib/performance/roles";
import { type TierEntry, type TierList } from "@/lib/validators/builds";
import { championSlug } from "./champions";

/** A blank query matches every name. */
export function matchesName(name: string, query: string): boolean {
	if (!query.trim()) return true;
	const target = championSlug(query);
	return target !== "" && championSlug(name).includes(target);
}

/** Champion names for the site search: names starting with the query first, then names containing it. A Riot ID finds none. */
export function searchChampions(names: string[], query: string, limit = 3): string[] {
	const target = championSlug(query);
	if (!target || query.includes("#")) return [];
	const found = names.filter((n) => championSlug(n).includes(target)).sort((a, b) => championSlug(a).localeCompare(championSlug(b)));
	return [...found.filter((n) => championSlug(n).startsWith(target)), ...found.filter((n) => !championSlug(n).startsWith(target))].slice(0, limit);
}

/** The most played opponents matching the query, and how many more there are. */
export function searchOpponents<T extends Pick<TierEntry, "name" | "play">>(opponents: T[], query: string, limit = 5): { shown: T[]; more: number } {
	const found = opponents.filter((o) => matchesName(o.name, query)).sort((a, b) => b.play - a.play);
	return { shown: found.slice(0, limit), more: Math.max(0, found.length - limit) };
}

/** Roles whose list has a champion matching the query. */
export function rolesMatching(list: TierList, query: string): Role[] {
	return query.trim() ? ROLES.filter((role) => list[role].some((c) => matchesName(c.name, query))) : [];
}
