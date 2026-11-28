import { describe, expect, it } from "vitest";
import { formatCountdown, nextUpdateAt } from "./schedule";

const MIN = 60_000;

describe("nextUpdateAt", () => {
	it("is a day after the last daily run", () => {
		expect(nextUpdateAt(1000)).toBe(1000 + 24 * 60 * MIN);
		expect(nextUpdateAt(null)).toBeNull();
	});
});

describe("formatCountdown", () => {
	it("shows hours and minutes, then minutes", () => {
		expect(formatCountdown(5 * 60 * MIN + 12 * MIN + 30_000)).toBe("5h 12m");
		expect(formatCountdown(7 * MIN + 59_000)).toBe("7m");
		expect(formatCountdown(20_000)).toBe("1m");
	});

	it("is null once the time has passed", () => {
		expect(formatCountdown(0)).toBeNull();
		expect(formatCountdown(-5000)).toBeNull();
	});
});
