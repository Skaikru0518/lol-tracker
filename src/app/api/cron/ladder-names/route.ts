import { after, NextResponse } from "next/server";
import { startLadderDetails } from "@/lib/ladder/fill";
import { isAuthorizedCronRequest } from "@/lib/server/cron-auth";
import { withApiLog } from "@/lib/server/log";

async function getHandler(req: Request) {
	if (!isAuthorizedCronRequest(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	// Manual or first fill (e.g. on prod); the paced lookups outlast the cron caller's timeout, so it answers now
	const run = startLadderDetails("cron/ladder-names");
	if (!run.started) return NextResponse.json({ ok: true, started: false, reason: "a ladder fill is already running" });
	after(() => run.done);
	return NextResponse.json({ ok: true, started: true });
}

export const GET = withApiLog(getHandler);
