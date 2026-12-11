import { buildsRoute, findInRole } from "@/lib/builds/request";
import { PARTNER_ROLE } from "@/lib/builds/roles";
import { sources } from "@/lib/builds/sources";
import { type BuildPartnersResponse } from "@/lib/validators/builds";

export const GET = buildsRoute<BuildPartnersResponse>("partners", async (query, slug) => {
	const target = findInRole((await sources.getTierList()).data, query.get("role"), slug);
	return target && { role: PARTNER_ROLE[target.role], rows: (await sources.getPartners(target.name, target.role)).data };
});
