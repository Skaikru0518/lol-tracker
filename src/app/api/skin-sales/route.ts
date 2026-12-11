import { NextResponse } from "next/server";
import { loadSkinSales } from "@/lib/home/skin-sales";
import { withApiLog } from "@/lib/server/log";
import { type SkinSales } from "@/lib/validators/skin-sales";

/** This week's discounted skins; empty between two sales and while itemshop.gg is down, which the cache has already logged. */
async function getHandler(): Promise<NextResponse<SkinSales>> {
	return NextResponse.json({ skins: await loadSkinSales().catch(() => []) });
}

export const GET = withApiLog(getHandler);
