import { z } from "zod";
import { parseOpggText } from "./opgg-text";

const ENDPOINT = "https://mcp-api.op.gg/mcp";
const TIMEOUT_MS = 10_000;
const MAX_ACTIVE = 4;
const MAX_WAITING = 24;

export class OpggError extends Error {
	constructor(message: string, options?: ErrorOptions) {
		super(message, options);
		this.name = "OpggError";
	}
}

const replySchema = z.object({ result: z.object({ content: z.array(z.object({ text: z.string() })).min(1), isError: z.boolean().optional() }) });

let active = 0;
const waiting: (() => void)[] = [];

function takeSlot(): Promise<void> {
	if (active < MAX_ACTIVE) {
		active++;
		return Promise.resolve();
	}
	if (waiting.length >= MAX_WAITING) return Promise.reject(new Error("too many calls waiting"));
	return new Promise((resolve, reject) => {
		const take = () => {
			clearTimeout(timer);
			resolve();
		};
		const timer = setTimeout(() => {
			waiting.splice(waiting.indexOf(take), 1);
			reject(new Error("waited too long for a slot"));
		}, TIMEOUT_MS);
		waiting.push(take);
	});
}

async function withSlot<T>(work: () => Promise<T>): Promise<T> {
	await takeSlot();
	try {
		return await work();
	} finally {
		// A waiting call takes over this slot, so `active` only drops when nobody waits
		const next = waiting.shift();
		if (next) next();
		else active--;
	}
}

async function request(tool: string, args: Record<string, unknown>): Promise<unknown> {
	const res = await fetch(ENDPOINT, {
		method: "POST",
		headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
		body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: tool, arguments: args } }),
		cache: "no-store",
		signal: AbortSignal.timeout(TIMEOUT_MS),
	});
	const body = await res.text();
	if (!res.ok) throw new Error(`HTTP ${res.status}`);
	// The server may answer as a one-event stream
	const { result } = replySchema.parse(JSON.parse(body.match(/^data: (.*)$/m)?.[1] ?? body));
	if (result.isError) throw new Error(result.content[0].text.slice(0, 200));
	return parseOpggText(result.content[0].text);
}

/** One OP.GG MCP tool call, parsed; at most four run at once and 24 wait. Every failure is an `OpggError`. */
export async function callOpgg(tool: string, args: Record<string, unknown>): Promise<unknown> {
	try {
		return await withSlot(() => request(tool, args));
	} catch (error) {
		throw new OpggError(`${tool} failed: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
	}
}
