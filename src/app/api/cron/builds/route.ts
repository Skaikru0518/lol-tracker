import { after, NextResponse } from "next/server";
import { startMasterTiers } from "@/lib/builds/master-tiers";
import { isAuthorizedCronRequest } from "@/lib/server/cron-auth";
import { withApiLog } from "@/lib/server/log";

/** First or manual fill of the Master+ tier list; every night the apex-cutoffs cron starts the same run. */
async function getHandler(req: Request) {
	if (!isAuthorizedCronRequest(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	const run = startMasterTiers("cron/builds");
	if (run.started) after(() => run.done);
	return NextResponse.json({ ok: true, started: run.started });
}

export const GET = withApiLog(getHandler);
