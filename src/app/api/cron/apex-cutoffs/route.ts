import { after, NextResponse } from "next/server";
import { isAuthorizedCronRequest } from "@/lib/server/cron-auth";
import { withApiLog } from "@/lib/server/log";
import { PLATFORM_LIST } from "@/lib/game/platforms";
import { forceRefreshApexCutoffs } from "@/lib/summoner/profile/apex-cutoffs-store";
import { refreshLadderDetails } from "@/lib/ladder/fill";
import { forceRefreshLadder } from "@/lib/ladder/ladder";
import { LADDER_RUN_KEY } from "@/lib/ladder/schedule";
import { setAppSetting } from "@/lib/server/app-settings";

let fillingNames = false;

async function getHandler(req: Request) {
	if (!isAuthorizedCronRequest(req)) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}
	try {
		const cutoffs = Object.fromEntries(await Promise.all(PLATFORM_LIST.map(async (p) => [p, await forceRefreshApexCutoffs(p)] as const)));
		// The leaderboard refreshes with the cutoffs: Master+ is re-sorted once a day, and its countdown reads this run's time
		const ladders = await Promise.allSettled(PLATFORM_LIST.map((p) => forceRefreshLadder(p)));
		const ladderOk = ladders.every((r) => r.status === "fulfilled");
		if (ladderOk) await setAppSetting(LADDER_RUN_KEY, String(Date.now()));
		else console.error("[cron/apex-cutoffs] ladder refresh failed:", ladders.find((r) => r.status === "rejected"));
		// Names, roles and recent champions of the top 100s come after the response: the paced lookups outlast the caller's timeout
		if (!fillingNames) {
			fillingNames = true;
			after(async () => {
				try {
					console.log("[cron/apex-cutoffs] ladder details:", JSON.stringify(await refreshLadderDetails()));
				} catch (error) {
					console.error("[cron/apex-cutoffs] ladder details failed:", error);
				} finally {
					fillingNames = false;
				}
			});
		}
		return NextResponse.json({ ok: true, cutoffs, ladder: ladderOk });
	} catch (error) {
		console.error("[cron/apex-cutoffs] run failed:", error);
		return NextResponse.json({ error: "Internal server error" }, { status: 500 });
	}
}

export const GET = withApiLog(getHandler);
