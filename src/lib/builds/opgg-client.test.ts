import { afterEach, describe, expect, it, vi } from "vitest";
import { callOpgg, OpggError } from "./opgg-client";

const answer = (text: string, isError = false) => JSON.stringify({ jsonrpc: "2.0", id: 1, result: { content: [{ type: "text", text }], isError } });
const stub = (body: string, status = 200) => vi.stubGlobal("fetch", vi.fn(async () => new Response(body, { status })));

describe("callOpgg", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	it("reads JSON and event-stream bodies", async () => {
		stub(answer('{"a":1}'));
		expect(await callOpgg("tool", {})).toEqual({ a: 1 });
		stub(`event: message\ndata: ${answer('{"a":2}')}\n\n`);
		expect(await callOpgg("tool", {})).toEqual({ a: 2 });
	});

	it("turns every kind of failure into an OpggError", async () => {
		stub("down", 500);
		await expect(callOpgg("tool", {})).rejects.toBeInstanceOf(OpggError);
		stub(answer("bad champion", true));
		await expect(callOpgg("tool", {})).rejects.toBeInstanceOf(OpggError);
		stub(JSON.stringify({ jsonrpc: "2.0", id: 1, error: { code: -32600, message: "no" } }));
		await expect(callOpgg("tool", {})).rejects.toBeInstanceOf(OpggError);
		stub(answer("not a known format"));
		await expect(callOpgg("tool", {})).rejects.toBeInstanceOf(OpggError);
		vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new DOMException("timed out", "TimeoutError"))));
		await expect(callOpgg("tool", {})).rejects.toBeInstanceOf(OpggError);
	});

	it("never has more than four calls in flight and recovers the slot after a failure", async () => {
		let active = 0;
		let peak = 0;
		let n = 0;
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => {
				peak = Math.max(peak, ++active);
				await new Promise((resolve) => setTimeout(resolve, 5));
				active--;
				return n++ < 4 ? new Response("down", { status: 500 }) : new Response(answer("{}"));
			}),
		);
		const results = await Promise.allSettled(Array.from({ length: 10 }, () => callOpgg("tool", {})));
		expect(peak).toBe(4);
		expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(6);
	});

	it("refuses at once when too many calls wait, and gives up on a slot after the timeout", async () => {
		vi.useFakeTimers();
		const held: (() => void)[] = [];
		vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>((resolve) => held.push(() => resolve(new Response(answer("{}")))))));
		const calls = Array.from({ length: 28 }, () => callOpgg("tool", {}).then(() => "ok", (e: Error) => e.message));
		await expect(callOpgg("tool", {})).rejects.toThrow("too many calls waiting");
		await vi.advanceTimersByTimeAsync(10_000);
		const waited = await Promise.all(calls.slice(4));
		expect(waited.every((m) => m.includes("waited too long"))).toBe(true);
		held.forEach((release) => release());
		expect(await Promise.all(calls.slice(0, 4))).toEqual(["ok", "ok", "ok", "ok"]);
		vi.useRealTimers();
	});
});
