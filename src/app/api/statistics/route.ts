import { NextRequest, NextResponse } from "next/server";
import { buildStatistics } from "@/lib/statistics/build";
import { parseStatsQueue, parseStatsRange } from "@/lib/statistics/window";
import { rateLimited } from "@/lib/server/ip-rate-limit";
import { withApiLog } from "@/lib/server/log";
import { type StatisticsPayload } from "@/lib/validators/statistics";

async function getHandler(req: NextRequest): Promise<NextResponse<StatisticsPayload | { error: string }>> {
	if (rateLimited(req, "statistics")) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
	const params = req.nextUrl.searchParams;
	const puuid = params.get("puuid");
	const queue = parseStatsQueue(params.get("queue"));
	const range = parseStatsRange(params.get("range"));
	if (!puuid || !queue || !range) return NextResponse.json({ error: "puuid, queue or range invalid" }, { status: 400 });
	try {
		return NextResponse.json(await buildStatistics(puuid, queue, range));
	} catch (error) {
		console.error("[api/statistics] failed:", error);
		return NextResponse.json({ error: "Internal server error" }, { status: 500 });
	}
}

export const GET = withApiLog(getHandler);
