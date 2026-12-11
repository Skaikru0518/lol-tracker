import { ROLES, type Role } from "@/lib/performance/roles";
import { type BuildRank, type TierEntry, type TierList } from "@/lib/validators/builds";
import { championSlug } from "./champions";
import { ROLE_SLUGS, roleFromSlug } from "./roles";

export const BUILD_MODES = ["soloq", "aram"] as const;
export type BuildMode = (typeof BUILD_MODES)[number];

export interface BuildState {
	role: Role;
	rank: BuildRank;
	/** Opponent's display name. */
	vs?: string | null;
	mode?: BuildMode;
}

/** Roles a champion is played in, most games first. */
export function lanesOf(list: TierList, slug: string): (TierEntry & { role: Role })[] {
	return ROLES.flatMap((role) => list[role].filter((c) => championSlug(c.name) === slug).map((c) => ({ ...c, role }))).sort((a, b) => b.play - a.play);
}

export function readBuildRank(params: URLSearchParams): BuildRank {
	return params.get("rank") === "master" ? "master" : "emerald";
}

/** Page state from the URL; anything that does not exist falls back to the champion's most played role, Emerald+, SoloQ and no opponent. */
export function readBuildState(params: URLSearchParams, list: TierList, slug: string): { role: Role | null; rank: BuildRank; vs: string | null; mode: BuildMode } {
	const lanes = lanesOf(list, slug);
	const role = lanes.find((l) => l.role === roleFromSlug(params.get("role")))?.role ?? lanes.at(0)?.role ?? null;
	const mode = params.get("mode") === "aram" ? "aram" : "soloq";
	const opponent = mode === "soloq" ? params.get("vs") : null;
	const vs = role && opponent && opponent !== slug ? list[role].find((c) => championSlug(c.name) === opponent)?.name : null;
	return { role, rank: readBuildRank(params), vs: vs ?? null, mode };
}

/** Link to a champion's build, or to the tier list when `slug` is null. */
export function buildHref(slug: string | null, { role, rank, vs, mode }: BuildState): string {
	const params = new URLSearchParams({ role: ROLE_SLUGS[role] });
	if (rank !== "emerald") params.set("rank", rank);
	if (mode === "aram") params.set("mode", mode);
	if (vs) params.set("vs", championSlug(vs));
	return `/builds${slug ? `/${slug}` : ""}?${params}`;
}
