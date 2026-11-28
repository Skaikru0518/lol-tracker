import { beforeEach, describe, expect, it } from "vitest";
import { forceRefreshLadder, ladder, resetLadderCache } from "./ladder";

const MIN = 60_000;
const HOUR = 60 * MIN;

function fakeRiot(sizes: Record<string, number> = { challenger: 150, grandmaster: 300, master: 500 }) {
	let calls = 0;
	let fail = false;
	const fetchLeague = async (_platform: string, tier: string) => {
		calls++;
		if (fail) throw new Error("riot down");
		return { entries: Array.from({ length: sizes[tier] ?? 0 }, (_, i) => ({ puuid: `${tier}-${i}`, leaguePoints: 1000 - i, wins: 1, losses: 1 })) };
	};
	return { fetchLeague, calls: () => calls, failNext: () => (fail = true) };
}

describe("ladder", () => {
	beforeEach(() => resetLadderCache());

	it("keeps the top 100 from one Challenger call, shared by concurrent callers", async () => {
		const riot = fakeRiot();
		const [a, b] = await Promise.all([ladder("euw", riot.fetchLeague, () => 0), ladder("euw", riot.fetchLeague, () => 0)]);
		expect(riot.calls()).toBe(1);
		expect(a.entries).toHaveLength(100);
		expect(a.entries.every((e) => e.tier === "CHALLENGER")).toBe(true);
		expect(b).toBe(a);
	});

	it("fills up from Grandmaster and Master while Challenger has fewer than 100 players", async () => {
		const riot = fakeRiot({ challenger: 40, grandmaster: 50, master: 30 });
		const { entries } = await ladder("euw", riot.fetchLeague, () => 0);
		expect(riot.calls()).toBe(3);
		expect(entries).toHaveLength(100);
		expect([entries[39].tier, entries[40].tier, entries[90].tier]).toEqual(["CHALLENGER", "GRANDMASTER", "MASTER"]);
	});

	it("keeps the ladder until the next daily run, refetching only when it was missed", async () => {
		const riot = fakeRiot();
		await ladder("euw", riot.fetchLeague, () => 0);
		await ladder("euw", riot.fetchLeague, () => 24 * HOUR);
		expect(riot.calls()).toBe(1);
		await ladder("euw", riot.fetchLeague, () => 25 * HOUR);
		expect(riot.calls()).toBe(2);
	});

	it("refreshes on the daily cron even when the cache is fresh", async () => {
		const riot = fakeRiot();
		await ladder("euw", riot.fetchLeague, () => 0);
		await forceRefreshLadder("euw", riot.fetchLeague, () => MIN);
		expect(riot.calls()).toBe(2);
		expect((await ladder("euw", riot.fetchLeague, () => 2 * MIN)).updatedAt).toBe(MIN);
	});

	it("serves the stale ladder when a refresh fails", async () => {
		const riot = fakeRiot();
		const first = await ladder("euw", riot.fetchLeague, () => 0);
		riot.failNext();
		const second = await ladder("euw", riot.fetchLeague, () => 25 * HOUR);
		expect(second.entries).toEqual(first.entries);
	});

	it("throws when nothing is cached and Riot fails", async () => {
		const riot = fakeRiot();
		riot.failNext();
		await expect(ladder("euw", riot.fetchLeague, () => 0)).rejects.toThrow();
	});

	it("waits two minutes after a failed refresh before calling Riot again", async () => {
		const riot = fakeRiot();
		await ladder("euw", riot.fetchLeague, () => 0);
		riot.failNext();
		await ladder("euw", riot.fetchLeague, () => 25 * HOUR);
		await ladder("euw", riot.fetchLeague, () => 25 * HOUR + 1000);
		expect(riot.calls()).toBe(2);
		await ladder("euw", riot.fetchLeague, () => 25 * HOUR + 2 * MIN + 1).catch(() => undefined);
		expect(riot.calls()).toBe(3);
	});

	it("does not retry a cold failure on every request", async () => {
		const riot = fakeRiot();
		riot.failNext();
		await expect(ladder("euw", riot.fetchLeague, () => 0)).rejects.toThrow();
		await expect(ladder("euw", riot.fetchLeague, () => 1000)).rejects.toThrow();
		expect(riot.calls()).toBe(1);
	});
});
