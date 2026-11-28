import { ROLES, type Role } from "@/lib/performance/roles";

/** The most played position and its share of the games that had one. */
export function mainRole(positions: string[]): { role: Role; share: number } | null {
	const known = positions.filter((p): p is Role => (ROLES as readonly string[]).includes(p));
	if (known.length === 0) return null;
	const counts = new Map<Role, number>();
	for (const p of known) counts.set(p, (counts.get(p) ?? 0) + 1);
	const [role, games] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
	return { role, share: Math.round((games / known.length) * 100) };
}

/** Each role's share of the players whose role is known, to one decimal, for the role filter. */
export function roleShares(players: { role: string | null }[]): Record<Role, number> {
	const known = players.filter((p) => p.role !== null);
	return Object.fromEntries(ROLES.map((r) => [r, known.length ? Math.round((known.filter((p) => p.role === r).length / known.length) * 1000) / 10 : 0])) as Record<Role, number>;
}

/** Champions of the recent games (newest first): most played first, ties by recency, at most four. */
export function recentChampions(championIds: number[], max = 4): number[] {
	const counts = new Map<number, number>();
	for (const id of championIds) counts.set(id, (counts.get(id) ?? 0) + 1);
	return [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)! || championIds.indexOf(a) - championIds.indexOf(b)).slice(0, max);
}
