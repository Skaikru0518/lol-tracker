import { beforeEach, describe, expect, it, vi } from "vitest";
import { getAccountById, getAccountByPuuid } from "@/lib/riot/account";
import { prisma } from "@/lib/server/db";
import { resolveAccount, sameText } from "./account";

vi.mock("@/lib/server/db", () => ({ prisma: { account: { findFirst: vi.fn(), upsert: vi.fn() } } }));
vi.mock("@/lib/riot/account", () => ({ getAccountById: vi.fn(), getAccountByPuuid: vi.fn() }));

describe("sameText", () => {
	it("matches case-insensitively with LIKE wildcards taken literally", () => {
		expect(sameText("Sk_ai%ru\\b")).toEqual({ equals: "Sk\\_ai\\%ru\\\\b", mode: "insensitive" });
		expect(sameText("Skaikru")).toEqual({ equals: "Skaikru", mode: "insensitive" });
	});
});

describe("resolveAccount", () => {
	const stored = (updatedAt: Date) => vi.mocked(prisma.account.findFirst).mockResolvedValue({ puuid: "p1", gameName: "Old", tagLine: "EUNE", updatedAt } as never);

	beforeEach(() => vi.clearAllMocks());

	it("refreshes a stale account by puuid, so a rename is stored on the same row", async () => {
		stored(new Date(0));
		vi.mocked(getAccountByPuuid).mockResolvedValue({ puuid: "p1", gameName: "New", tagLine: "EUW" });
		expect(await resolveAccount("old", "eune")).toEqual({ puuid: "p1", gameName: "Old", tagLine: "EUNE" });
		await vi.waitFor(() =>
			expect(prisma.account.upsert).toHaveBeenCalledWith(expect.objectContaining({ where: { puuid: "p1" }, update: { gameName: "New", tagLine: "EUW" } })),
		);
		expect(getAccountById).not.toHaveBeenCalled();
	});

	it("leaves a fresh account alone", async () => {
		stored(new Date());
		await resolveAccount("Old", "EUNE");
		expect(getAccountByPuuid).not.toHaveBeenCalled();
		expect(getAccountById).not.toHaveBeenCalled();
	});

	it("looks an unknown Riot ID up by name", async () => {
		vi.mocked(prisma.account.findFirst).mockResolvedValue(null);
		vi.mocked(getAccountById).mockResolvedValue({ puuid: "p1", gameName: "New", tagLine: "EUW" });
		expect(await resolveAccount("new", "euw")).toEqual({ puuid: "p1", gameName: "New", tagLine: "EUW" });
		expect(prisma.account.upsert).toHaveBeenCalledOnce();
	});
});
