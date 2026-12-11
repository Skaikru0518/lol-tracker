import { describe, expect, it } from "vitest";
import { ROLES } from "@/lib/performance/roles";
import { PARTNER_ROLE, roleFromOpgg, roleFromSlug, ROLE_SLUGS } from "./roles";

describe("roles", () => {
	it("reads OP.GG's names in either case", () => {
		expect(["ADC", "adc", "SUPPORT", "MID", "top", "jungle"].map(roleFromOpgg)).toEqual(["BOTTOM", "BOTTOM", "UTILITY", "MIDDLE", "TOP", "JUNGLE"]);
		expect(roleFromOpgg("none")).toBeNull();
	});

	it("round-trips the URL names and rejects others", () => {
		for (const role of ROLES) expect(roleFromSlug(ROLE_SLUGS[role])).toBe(role);
		expect(ROLE_SLUGS.BOTTOM).toBe("bot");
		expect([roleFromSlug("adc"), roleFromSlug(null), roleFromSlug("toString")]).toEqual([null, null, null]);
	});

	it("pairs each role with the partner that matters most", () => {
		expect(PARTNER_ROLE).toEqual({ TOP: "JUNGLE", JUNGLE: "MIDDLE", MIDDLE: "JUNGLE", BOTTOM: "UTILITY", UTILITY: "BOTTOM" });
	});
});
