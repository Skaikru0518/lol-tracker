import { beforeEach, describe, expect, it } from "vitest";
import { ladder, resetLadderCache } from "./ladder";

const MIN = 60_000;

function fakeRiot() {
	let calls = 0;
	let fail = false;
	const fetchLeague = async (_platform: string, tier: string) => {
		calls++;
		if (fail) throw new Error("riot down");
		return { entries: [{ puuid: `${tier}-1`, leaguePoints: 100, wins: 1, losses: 1 }] };
	};
	return { fetchLeague, calls: () => calls, failNext: () => (fail = true) };
}

describe("ladder", () => {
	beforeEach(() => resetLadderCache());

	it("fetches the three leagues once for concurrent callers", async () => {
		const riot = fakeRiot();
		const [a, b] = await Promise.all([ladder("euw", riot.fetchLeague, () => 0), ladder("euw", riot.fetchLeague, () => 0)]);
		expect(riot.calls()).toBe(3);
		expect(a.entries).toHaveLength(3);
		expect(b).toBe(a);
	});

	it("refetches after 15 minutes", async () => {
		const riot = fakeRiot();
		await ladder("euw", riot.fetchLeague, () => 0);
		await ladder("euw", riot.fetchLeague, () => 15 * MIN - 1);
		expect(riot.calls()).toBe(3);
		await ladder("euw", riot.fetchLeague, () => 15 * MIN + 1);
		expect(riot.calls()).toBe(6);
	});

	it("serves the stale ladder when a refresh fails", async () => {
		const riot = fakeRiot();
		const first = await ladder("euw", riot.fetchLeague, () => 0);
		riot.failNext();
		const second = await ladder("euw", riot.fetchLeague, () => 16 * MIN);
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
		await ladder("euw", riot.fetchLeague, () => 16 * MIN);
		await ladder("euw", riot.fetchLeague, () => 16 * MIN + 1000);
		expect(riot.calls()).toBe(6);
		await ladder("euw", riot.fetchLeague, () => 18 * MIN + 1).catch(() => undefined);
		expect(riot.calls()).toBe(9);
	});

	it("does not retry a cold failure on every request", async () => {
		const riot = fakeRiot();
		riot.failNext();
		await expect(ladder("euw", riot.fetchLeague, () => 0)).rejects.toThrow();
		await expect(ladder("euw", riot.fetchLeague, () => 1000)).rejects.toThrow();
		expect(riot.calls()).toBe(3);
	});
});
