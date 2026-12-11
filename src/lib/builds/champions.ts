import { type Champion } from "@/lib/game/icon-helpers";

/** OP.GG's champion key for a display name: `Nunu & Willump` → `NUNU_WILLUMP`. */
export function opggKey(name: string): string {
	return name.replace(/['.&]/g, "").trim().toUpperCase().replace(/\s+/g, "_");
}

/** URL name of a champion: its display name in lower case, letters and digits only. */
export function championSlug(name: string): string {
	return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Champion for a `/builds` URL: its slug, or its Data Dragon id (`monkeyking`). */
export function findBuildChampion(champions: Record<number, Champion>, slug: string): Champion | null {
	const target = championSlug(slug);
	return Object.values(champions).find((c) => championSlug(c.name) === target || c.id.toLowerCase() === target) ?? null;
}
