import { describe, expect, it } from "vitest";
import { runExclusive } from "./run-guard";

describe("runExclusive", () => {
	it("refuses a second run while one is going and allows one after it ends", async () => {
		let release!: () => void;
		const first = runExclusive(() => new Promise<void>((resolve) => (release = resolve)));
		expect(first.started).toBe(true);
		expect(runExclusive(async () => undefined).started).toBe(false);
		release();
		await first.done;
		const third = runExclusive(async () => undefined);
		expect(third.started).toBe(true);
		await third.done;
	});

	it("frees the lock when the run fails", async () => {
		const failing = runExclusive(async () => {
			throw new Error("boom");
		});
		await failing.done.catch(() => undefined);
		expect(runExclusive(async () => undefined).started).toBe(true);
	});
});
