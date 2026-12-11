import { ROLES } from "@/lib/performance/roles";
import { SHOW_BUILDS } from "@/lib/shared/features";
import { type RoleStats, type TierList } from "@/lib/validators/builds";
import { opggCache } from "./cache";
import { sources } from "./sources";

export const MASTER_TIERS_KEY = "tiers:master";
const MIN_GAMES = 50;
const WORKERS = 2;
const MAX_FAILED_SHARE = 0.2;

/** Master+ tier list from one call per champion, two at a time so visitors keep half the slots; null once more than a fifth have failed or when a role came out empty. */
export async function collectMasterTiers(names: string[], load: (name: string) => Promise<RoleStats[]>): Promise<TierList | null> {
	const list = Object.fromEntries(ROLES.map((role) => [role, []])) as unknown as TierList;
	const queue = [...names];
	const maxFailed = names.length * MAX_FAILED_SHARE;
	let failed = 0;
	const work = async () => {
		for (let name; failed <= maxFailed && (name = queue.shift()); ) {
			try {
				for (const { role, play, winRate, roleShare, tier, rank } of await load(name)) {
					if (play >= MIN_GAMES) list[role].push({ name, play, winRate, roleShare, tier, rank, moved: null });
				}
			} catch {
				failed++;
			}
		}
	};
	await Promise.all(Array.from({ length: WORKERS }, work));
	if (failed > maxFailed || ROLES.some((role) => list[role].length === 0)) return null;
	for (const role of ROLES) list[role].sort((a, b) => a.rank - b.rank);
	return list;
}

async function refreshMasterTiers(): Promise<string> {
	const { data } = await sources.getTierList();
	const names = [...new Set(ROLES.flatMap((role) => data[role].map((c) => c.name)))];
	const list = await collectMasterTiers(names, (name) => sources.getRoleStats(name, "master"));
	if (!list) return "incomplete answers, the previous list stays";
	await opggCache.write(MASTER_TIERS_KEY, list);
	// Only after a good run, so nothing is deleted while OP.GG is down
	return `${names.length} champions, ${await opggCache.prune()} old rows deleted`;
}

let running = false;

/** Starts the nightly Master+ run unless one is going or builds are off; the caller keeps `done` alive with after(). */
export function startMasterTiers(label: string): { started: boolean; done: Promise<void> } {
	if (running || !SHOW_BUILDS) return { started: false, done: Promise.resolve() };
	running = true;
	const done = refreshMasterTiers()
		.then((result) => console.log(`[${label}] master tiers: ${result}`))
		.catch((error) => console.error(`[${label}] master tiers failed:`, error))
		.finally(() => {
			running = false;
		});
	return { started: true, done };
}
