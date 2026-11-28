export const LADDER_RUN_KEY = "LADDER_REFRESHED_AT";
export const DAY_MS = 24 * 60 * 60 * 1000;

/** The ladder refreshes with the daily apex cutoff cron, so the next update is a day after the last run. */
export function nextUpdateAt(lastRun: number | null): number | null {
	return lastRun === null ? null : lastRun + DAY_MS;
}

export function formatCountdown(ms: number): string | null {
	if (ms <= 0) return null;
	const minutes = Math.max(1, Math.floor(ms / 60_000));
	const hours = Math.floor(minutes / 60);
	return hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}
