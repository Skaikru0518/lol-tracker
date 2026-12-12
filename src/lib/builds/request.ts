import { NextResponse, type NextRequest } from "next/server";
import { ROLES, type Role } from "@/lib/performance/roles";
import { rateLimited } from "@/lib/server/ip-rate-limit";
import { withApiLog } from "@/lib/server/log";
import { SHOW_BUILDS } from "@/lib/shared/features";
import { BUILD_RANKS, type BuildRank, type TierList } from "@/lib/validators/builds";
import { championSlug } from "./champions";
import { OpggError } from "./opgg-client";
import { roleFromSlug } from "./roles";

/** A champion in a role it is really played in. Everything else is refused before OP.GG is asked. */
export function findInRole(list: TierList, roleSlug: string | null, slug: string | null): { name: string; role: Role } | null {
	const role = roleFromSlug(roleSlug);
	const found = role && list[role].find((c) => championSlug(c.name) === slug);
	return found ? { name: found.name, role } : null;
}

export function findChampion(list: TierList, slug: string): string | null {
	return ROLES.flatMap((role) => list[role]).find((c) => championSlug(c.name) === slug)?.name ?? null;
}

export function readRank(value: string | null): BuildRank | null {
	return value === null ? "emerald" : (BUILD_RANKS.find((rank) => rank === value) ?? null);
}

// `undefined` on routes without dynamic segments
type Context = { params: Promise<{ champion?: string } | undefined> };

/** GET handler shared by the builds routes: feature flag, rate limit, 404 for a null answer, 503 when OP.GG fails. */
export function buildsRoute<T>(scope: string, answer: (query: URLSearchParams, champion: string) => Promise<T | null>, perMinute?: number) {
	return withApiLog(async (req: NextRequest, { params }: Context): Promise<NextResponse<T | { error: string }>> => {
		if (!SHOW_BUILDS) return NextResponse.json({ error: "Not found" }, { status: 404 });
		if (rateLimited(req, `builds-${scope}`, perMinute)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
		try {
			const result = await answer(req.nextUrl.searchParams, (await params)?.champion ?? "");
			return result === null ? NextResponse.json({ error: "Not found" }, { status: 404 }) : NextResponse.json(result);
		} catch (error) {
			if (error instanceof OpggError) return NextResponse.json({ error: "Builds are unavailable, try again in a few minutes" }, { status: 503 });
			throw error;
		}
	});
}
