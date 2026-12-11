import { buildsRoute } from "@/lib/builds/request";
import { loadSkinSales } from "@/lib/home/skin-sales";
import { type SkinSales } from "@/lib/validators/skin-sales";

/** This week's discounted skins; empty between two sales and while OP.GG is down, which the cache has already logged. */
export const GET = buildsRoute<SkinSales>("skin-sales", async () => ({ skins: await loadSkinSales().catch(() => []) }));
