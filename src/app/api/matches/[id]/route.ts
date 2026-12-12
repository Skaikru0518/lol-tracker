import { RiotApiError } from "@/lib/riot/riot";
import { prisma } from "@/lib/server/db";
import { projectedMatchSql, projectMatch } from "@/lib/match/projection";
import { fetchAndStoreMatch } from "@/lib/match/store";
import { NextRequest, NextResponse } from "next/server";
import { withApiLog } from "@/lib/server/log";

async function getHandler(
	req: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	const { id } = await params;
	try {
		const [cached] = await prisma.$queryRaw<{ data: unknown }[]>`SELECT ${projectedMatchSql()} AS data FROM "Match" WHERE "matchId" = ${id}`;
		if (cached) {
			return NextResponse.json(cached.data);
		}

		return NextResponse.json(projectMatch(await fetchAndStoreMatch(id)));
	} catch (error) {
		if (error instanceof RiotApiError) {
			return NextResponse.json(
				{ error: error.message },
				{ status: error.status },
			);
		}
		return NextResponse.json(
			{ error: "Internal server error" },
			{ status: 500 },
		);
	}
}

export const GET = withApiLog(getHandler);
