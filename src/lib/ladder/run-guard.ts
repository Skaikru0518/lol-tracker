let running = false;

/** One ladder fill at a time across the manual and the daily cron: both share the Riot budget. */
export function runExclusive(work: () => Promise<unknown>): { started: boolean; done: Promise<unknown> } {
	if (running) return { started: false, done: Promise.resolve() };
	running = true;
	const done = work().finally(() => {
		running = false;
	});
	return { started: true, done };
}
