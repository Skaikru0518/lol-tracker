import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const sources = vi.hoisted(() => ({ getTierList: vi.fn(), getGuide: vi.fn(), getAnalysis: vi.fn(), getAram: vi.fn(), getAugments: vi.fn() }));
vi.mock("@/lib/builds/sources", () => ({ sources }));
const peek = vi.hoisted(() => vi.fn());
vi.mock("@/lib/builds/cache", () => ({ opggCache: { peek } }));
const features = vi.hoisted(() => ({ SHOW_BUILDS: true }));
vi.mock("@/lib/shared/features", () => features);

import { resetRateLimit } from "@/lib/server/ip-rate-limit";
import { OpggError } from "@/lib/builds/opgg-client";
import { GET as tiers } from "./route";
import { GET as analysis } from "./[champion]/route";
import { GET as vs } from "./[champion]/vs/route";
import { GET as aram } from "./[champion]/aram/route";

const entry = (name: string) => ({ name, play: 200, winRate: 50, roleShare: 50, tier: 3, rank: 9, moved: null });
const list = { TOP: [], JUNGLE: [], MIDDLE: [], BOTTOM: [], UTILITY: [entry("Karma"), entry("Leona")] };
const get = (path: string) => new NextRequest(`http://x${path}`);
// What Next passes to a route without dynamic segments
const noParams = { params: Promise.resolve(undefined) };
const ctx = (champion: string) => ({ params: Promise.resolve({ champion }) });

describe("builds routes", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		resetRateLimit();
		features.SHOW_BUILDS = true;
		vi.spyOn(console, "log").mockImplementation(() => undefined);
		sources.getTierList.mockResolvedValue({ data: list, fetchedAt: 5 });
		peek.mockResolvedValue(null);
	});

	it("answers a vs request only for opponents on the role's tier list", async () => {
		sources.getGuide.mockResolvedValue({ data: { play: 10, win: 5 }, fetchedAt: 7 });
		const ok = await vs(get("/api/builds/karma/vs?role=support&opponent=leona"), ctx("karma"));
		expect([ok.status, await ok.json()]).toEqual([200, { play: 10, win: 5, fetchedAt: 7 }]);
		for (const q of ["role=support&opponent=garen", "role=support&opponent=karma", "role=support", "role=mid&opponent=leona"]) {
			expect((await vs(get(`/api/builds/karma/vs?${q}`), ctx("karma"))).status).toBe(404);
		}
		expect(sources.getGuide).toHaveBeenCalledTimes(1);
	});

	it("says 404 for a matchup without games and 503 when OP.GG fails", async () => {
		sources.getGuide.mockResolvedValue({ data: { play: 0, win: 0 }, fetchedAt: 7 });
		const path = "/api/builds/karma/vs?role=support&opponent=leona";
		expect((await vs(get(path), ctx("karma"))).status).toBe(404);
		sources.getGuide.mockRejectedValue(new OpggError("down"));
		expect((await vs(get(path), ctx("karma"))).status).toBe(503);
	});

	it("defaults to Emerald+, rejects unknown ranks and reports a Master+ list that is not there yet", async () => {
		sources.getAnalysis.mockResolvedValue({ data: {}, fetchedAt: 1 });
		await analysis(get("/api/builds/karma?role=support"), ctx("karma"));
		expect(sources.getAnalysis).toHaveBeenCalledWith("Karma", "UTILITY", "emerald");
		expect((await analysis(get("/api/builds/karma?role=support&rank=iron"), ctx("karma"))).status).toBe(404);
		expect(await (await tiers(get("/api/builds?rank=master"), noParams)).json()).toEqual({ fetchedAt: null, roles: null });
	});

	it("answers an ARAM build even when the augments fail", async () => {
		sources.getAram.mockResolvedValue({ data: { patch: "16.24" }, fetchedAt: 3 });
		sources.getAugments.mockRejectedValue(new OpggError("down"));
		expect(await (await aram(get("/api/builds/karma/aram"), ctx("karma"))).json()).toEqual({ patch: "16.24", augments: null, fetchedAt: 3 });
		expect((await aram(get("/api/builds/nobody/aram"), ctx("nobody"))).status).toBe(404);
	});

	it("leaves Master+ entries out when the champion page has no such role to open", async () => {
		peek.mockResolvedValue({ data: { ...list, MIDDLE: [entry("Karma")], UTILITY: [entry("Karma")] }, fetchedAt: 9 });
		expect(await (await tiers(get("/api/builds?rank=master"), noParams)).json()).toEqual({ fetchedAt: 9, roles: { ...list, UTILITY: [entry("Karma")] } });
	});

	it("is not there while the feature is off", async () => {
		features.SHOW_BUILDS = false;
		expect((await tiers(get("/api/builds"), noParams)).status).toBe(404);
		expect(sources.getTierList).not.toHaveBeenCalled();
	});
});
