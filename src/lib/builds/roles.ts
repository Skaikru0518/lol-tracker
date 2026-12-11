import { ROLES, type Role } from "@/lib/performance/roles";

export const OPGG_POSITION: Record<Role, string> = { TOP: "top", JUNGLE: "jungle", MIDDLE: "mid", BOTTOM: "adc", UTILITY: "support" };

export const ROLE_SLUGS = { TOP: "top", JUNGLE: "jungle", MIDDLE: "mid", BOTTOM: "bot", UTILITY: "support" } as const satisfies Record<Role, string>;

/** Whose synergy the "Best with" panel shows for a champion in each role. */
export const PARTNER_ROLE: Record<Role, Role> = { TOP: "JUNGLE", JUNGLE: "MIDDLE", MIDDLE: "JUNGLE", BOTTOM: "UTILITY", UTILITY: "BOTTOM" };

export function roleFromOpgg(name: string): Role | null {
	return ROLES.find((role) => OPGG_POSITION[role] === name.toLowerCase()) ?? null;
}

export function roleFromSlug(slug: string | null): Role | null {
	return ROLES.find((role) => ROLE_SLUGS[role] === slug) ?? null;
}
