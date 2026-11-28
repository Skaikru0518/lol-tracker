import { describe, expect, it } from "vitest";
import { RiotApiError } from "@/lib/riot/riot";
import { withRiotRetry } from "./retry";

const noSleep = async () => undefined;

describe("withRiotRetry", () => {
	it("waits and retries after a 429 until the call goes through", async () => {
		let calls = 0;
		const waits: number[] = [];
		const result = await withRiotRetry(
			async () => {
				calls++;
				if (calls < 3) throw new RiotApiError(429, "Rate limit exceeded");
				return "ok";
			},
			{ sleep: async (ms) => void waits.push(ms) },
		);
		expect(result).toBe("ok");
		expect(calls).toBe(3);
		expect(waits).toEqual([30_000, 30_000]);
	});

	it("gives up after the last retry and rethrows the 429", async () => {
		await expect(withRiotRetry(async () => Promise.reject(new RiotApiError(429, "Rate limit exceeded")), { sleep: noSleep, retries: 2 })).rejects.toMatchObject({ status: 429 });
	});

	it("does not retry other errors", async () => {
		let calls = 0;
		await expect(
			withRiotRetry(async () => {
				calls++;
				throw new RiotApiError(404, "Not found");
			}, { sleep: noSleep }),
		).rejects.toMatchObject({ status: 404 });
		expect(calls).toBe(1);
	});
});
