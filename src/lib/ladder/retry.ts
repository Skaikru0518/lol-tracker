import { RiotApiError } from "@/lib/riot/riot";

const WAIT_MS = 30_000;
const RETRIES = 4;

/** Retries a Riot call after a 429 instead of giving up: the shared budget refills within minutes, other errors pass through. */
export async function withRiotRetry<T>(
	call: () => Promise<T>,
	{ retries = RETRIES, waitMs = WAIT_MS, sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)) }: { retries?: number; waitMs?: number; sleep?: (ms: number) => Promise<void> } = {},
): Promise<T> {
	for (let attempt = 0; ; attempt++) {
		try {
			return await call();
		} catch (error) {
			if (!(error instanceof RiotApiError) || error.status !== 429 || attempt >= retries) throw error;
			await sleep(waitMs);
		}
	}
}
