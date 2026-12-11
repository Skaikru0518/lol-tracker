import { after, NextResponse } from "next/server";
import { isAuthorizedCronRequest } from "@/lib/server/cron-auth";
import { withApiLog } from "@/lib/server/log";
import { startMasterTiers } from "@/lib/builds/master-tiers";
import { PLATFORM_LIST } from "@/lib/game/platforms";
import { forceRefreshApexCutoffs } from "@/lib/summoner/profile/apex-cutoffs-store";
import { startLadderDetails } from "@/lib/ladder/fill";
import { forceRefreshLadder } from "@/lib/ladder/ladder";
import { withRiotRetry } from "@/lib/ladder/retry";
import { getApexLeague } from "@/lib/riot/apex";
import { LADDER_RUN_KEY } from "@/lib/ladder/schedule";
import { setAppSetting } from "@/lib/server/app-settings";

async function getHandler(req: Request) {
	if (!isAuthorizedCronRequest(req)) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}
	try {
		const cutoffs = Object.fromEntries(await Promise.all(PLATFORM_LIST.map(async (p) => [p, await forceRefreshApexCutoffs(p)] as const)));
		// The leaderboard refreshes with the cutoffs: Master+ is re-sorted once a day, and its countdown reads this run's time
		const ladders = await Promise.allSettled(PLATFORM_LIST.map((p) => forceRefreshLadder(p, (...args) => withRiotRetry(() => getApexLeague(...args)))));
		const ladderOk = ladders.every((r) => r.status === "fulfilled");
		if (!ladderOk) console.error("[cron/apex-cutoffs] ladder refresh failed:", ladders.find((r) => r.status === "rejected"));
		// The next attempt is the next daily run either way; a server that failed keeps serving its last ladder until then
		await setAppSetting(LADDER_RUN_KEY, String(Date.now()));
		// Names, roles and recent champions of the top 100s come after the response: the paced lookups outlast the caller's timeout
		const details = startLadderDetails("cron/apex-cutoffs");
		if (details.started) after(() => details.done);
		const builds = startMasterTiers("cron/apex-cutoffs");
		if (builds.started) after(() => builds.done);
		return NextResponse.json({ ok: true, cutoffs, ladder: ladderOk });
	} catch (error) {
		console.error("[cron/apex-cutoffs] run failed:", error);
		return NextResponse.json({ error: "Internal server error" }, { status: 500 });
	}
}

export const GET = withApiLog(getHandler);
