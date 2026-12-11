import { describe, expect, it } from "vitest";
import { type RoleStats } from "@/lib/validators/builds";
import { ROLES } from "@/lib/performance/roles";
import { collectMasterTiers } from "./master-tiers";

const stats = (role: RoleStats["role"], play: number, rank: number): RoleStats => ({ role, play, winRate: 51, pickRate: 1, banRate: 1, roleShare: 60, kda: 2, tier: 2, rank });

describe("collectMasterTiers", () => {
	it("sorts each role by rank, drops entries under 50 games and keeps at most two loads going", async () => {
		const data: Record<string, RoleStats[]> = { A: [stats("TOP", 100, 2), stats("JUNGLE", 49, 1)], B: [stats("TOP", 50, 1)], C: [stats("UTILITY", 300, 4)], D: [stats("JUNGLE", 80, 3), stats("MIDDLE", 80, 1), stats("BOTTOM", 80, 1)] };
		let active = 0;
		let peak = 0;
		const list = await collectMasterTiers(Object.keys(data), async (name) => {
			peak = Math.max(peak, ++active);
			await new Promise((resolve) => setTimeout(resolve, 2));
			active--;
			return data[name];
		});
		expect(peak).toBe(2);
		expect(list?.TOP.map((c) => c.name)).toEqual(["B", "A"]);
		expect(list?.TOP[0]).toEqual({ name: "B", play: 50, winRate: 51, roleShare: 60, tier: 2, rank: 1, moved: null });
		expect(list?.JUNGLE.map((c) => c.name)).toEqual(["D"]);
		expect(list?.UTILITY).toHaveLength(1);
	});

	it("tolerates a fifth of the calls failing, and stops asking past that", async () => {
		const names = Array.from({ length: 50 }, (_, i) => `c${i}`);
		const load = (failing: number) => {
			const run = { calls: 0, load: async (name: string) => (run.calls++, Number(name.slice(1)) < failing ? Promise.reject(new Error("down")) : ROLES.map((role) => stats(role, 100, 1))) };
			return run;
		};
		expect((await collectMasterTiers(names, load(10).load))?.TOP).toHaveLength(40);
		const down = load(50);
		expect(await collectMasterTiers(names, down.load)).toBeNull();
		expect(down.calls).toBeLessThan(15);
	});

	it("gives no list when a role came out empty, so the previous one stays", async () => {
		expect(await collectMasterTiers(["A"], async () => [])).toBeNull();
		expect(await collectMasterTiers(["A"], async () => [stats("TOP", 100, 1)])).toBeNull();
	});
});
