import { describe, expect, it } from "vitest";
import { duoPartners } from "@/lib/duo/partners";
import { ME, game } from "./fixtures.test-utils";
import { teammates } from "./teammates";

const block = (mate: string, results: boolean[]) => results.map((win, i) => game(`${mate}${i}`, { win, mates: [mate] }));

const window = [
	...block("a", [true, true, true]),
	...block("b", [true, true, false]),
	...block("c", [true, false, false, false]),
	...block("d", [false, false, false]),
	...block("e", [true, true, true]),
];

describe("teammates", () => {
	it("best is the top three by win rate together", () => {
		const result = teammates(window, ME);
		expect(result.winRate).toBe(56);
		expect(result.best.map((p) => p.puuid).sort()).toEqual(["a", "b", "e"]);
		expect(result.best[2].puuid).toBe("b");
	});

	it("tough only holds partners below the player's own win rate", () => {
		expect(teammates(window, ME).tough.map((p) => p.puuid)).toEqual(["d", "c"]);
	});

	it("best never holds a partner below the player's own win rate", () => {
		const result = teammates([...block("c", [true, false, false, false]), ...block("d", [false, false, false]), ...block("f", [true, false, false])], ME);
		expect(result.winRate).toBe(20);
		expect(result.best.map((p) => p.puuid)).toEqual(["f", "c"]);
		expect(result.tough.map((p) => p.puuid)).toEqual(["d"]);
	});

	it("difference matches duoPartners", () => {
		const fromDuo = duoPartners(window, ME, 10).find((p) => p.puuid === "b")!;
		expect(teammates(window, ME).best.find((p) => p.puuid === "b")!.difference).toBe(fromDuo.difference);
	});
});
