import { useQuery } from "@tanstack/react-query";
import { type z } from "zod";
import { championSlug } from "@/lib/builds/champions";
import { ROLE_SLUGS } from "@/lib/builds/roles";
import { type Platform } from "@/lib/game/platforms";
import { type Role } from "@/lib/performance/roles";
import { HttpError } from "@/lib/shared/http-error";
import {
	buildAnalysisResponseSchema,
	buildAramResponseSchema,
	buildMatchupsResponseSchema,
	buildPartnersResponseSchema,
	type BuildRank,
	buildTiersResponseSchema,
	buildVsResponseSchema,
	championPlayersResponseSchema,
} from "@/lib/validators/builds";

const STALE_MS = 30 * 60 * 1000;

function useBuildsApi<T extends z.ZodType>(path: string, query: Record<string, string>, schema: T, enabled = true) {
	const url = `/api/builds${path}?${new URLSearchParams(query)}`;
	return useQuery<z.output<T>>({
		queryKey: ["builds", url],
		queryFn: async () => {
			const res = await fetch(url);
			if (!res.ok) throw new HttpError("Builds unavailable", res.status);
			return schema.parse(await res.json());
		},
		staleTime: STALE_MS,
		enabled,
		// The server does not ask OP.GG again for ten minutes after a failure
		retry: false,
	});
}

const roleQuery = (role: Role | null) => ({ role: role ? ROLE_SLUGS[role] : "" });

export function useBuildTiers(rank: BuildRank) {
	return useBuildsApi("", { rank }, buildTiersResponseSchema);
}

export function useBuildAnalysis(slug: string, role: Role | null, rank: BuildRank) {
	return useBuildsApi(`/${slug}`, { ...roleQuery(role), rank }, buildAnalysisResponseSchema, role !== null);
}

export function useBuildAram(slug: string, enabled: boolean) {
	return useBuildsApi(`/${slug}/aram`, {}, buildAramResponseSchema, enabled);
}

export function useBuildMatchups(slug: string, role: Role | null) {
	return useBuildsApi(`/${slug}/matchups`, roleQuery(role), buildMatchupsResponseSchema, role !== null);
}

export function useBuildPartners(slug: string, role: Role | null) {
	return useBuildsApi(`/${slug}/partners`, roleQuery(role), buildPartnersResponseSchema, role !== null);
}

export function useChampionPlayers(slug: string, platform: Platform) {
	return useBuildsApi(`/${slug}/players`, { platform }, championPlayersResponseSchema);
}

export function useBuildVs(slug: string, role: Role | null, opponent: string | null) {
	return useBuildsApi(`/${slug}/vs`, { ...roleQuery(role), opponent: championSlug(opponent ?? "") }, buildVsResponseSchema, role !== null && opponent !== null);
}
