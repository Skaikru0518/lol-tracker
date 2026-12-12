/** The highlighted row after an arrow key: `step` 1 is down, -1 is up, wrapping at both ends; -1 is none. */
export function stepActive(active: number, count: number, step: 1 | -1): number {
	if (count === 0) return -1;
	if (active < 0) return step === 1 ? 0 : count - 1;
	return (active + step + count) % count;
}
