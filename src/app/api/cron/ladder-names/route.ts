import { after, NextResponse } from "next/server";
import { refreshLadderDetails } from "@/lib/ladder/fill";
import { isAuthorizedCronRequest } from "@/lib/server/cron-auth";
import { withApiLog } from "@/lib/server/log";

let running = false;

async function getHandler(req: Request) {
	if (!isAuthorizedCronRequest(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	if (running) return NextResponse.json({ ok: true, started: false, reason: "previous run still going" });
	running = true;
	// Manual or first fill (e.g. on prod); the paced lookups outlast the cron caller's timeout, so it answers now
	after(async () => {
		try {
			console.log("[cron/ladder-names] done:", JSON.stringify(await refreshLadderDetails()));
		} catch (error) {
			console.error("[cron/ladder-names] failed:", error);
		} finally {
			running = false;
		}
	});
	return NextResponse.json({ ok: true, started: true });
}

export const GET = withApiLog(getHandler);
