import { NextRequest, NextResponse } from "next/server";
import { isPlatform } from "@/lib/game/platforms";
import { ladderPage } from "@/lib/ladder/page";
import { RiotApiError } from "@/lib/riot/riot";
import { rateLimited } from "@/lib/server/ip-rate-limit";
import { withApiLog } from "@/lib/server/log";
import { type LadderPage } from "@/lib/validators/ladder";

const MAX_COUNT = 100;

async function getHandler(req: NextRequest): Promise<NextResponse<LadderPage | { error: string }>> {
	if (rateLimited(req, "ladder")) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
	const params = req.nextUrl.searchParams;
	const platform = params.get("platform");
	const start = Number(params.get("start") ?? "0");
	const count = Number(params.get("count") ?? String(MAX_COUNT));
	if (!isPlatform(platform) || !Number.isInteger(start) || start < 0 || !Number.isInteger(count) || count < 1 || count > MAX_COUNT) {
		return NextResponse.json({ error: "platform (eune|euw), start >= 0 and count 1-100 are required" }, { status: 400 });
	}
	try {
		return NextResponse.json(await ladderPage(platform, start, count));
	} catch (error) {
		console.error("[api/ladder] failed:", error);
		if (error instanceof RiotApiError) return NextResponse.json({ error: "Ladder unavailable, try again shortly" }, { status: 503 });
		return NextResponse.json({ error: "Internal server error" }, { status: 500 });
	}
}

export const GET = withApiLog(getHandler);
