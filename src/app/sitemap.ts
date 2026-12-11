import type { MetadataRoute } from "next";
import { SHOW_BUILDS } from "@/lib/shared/features";
import { SITE_URL } from "@/lib/shared/site";

export default function sitemap(): MetadataRoute.Sitemap {
	const baseUrl = SITE_URL;

	return [
		{
			url: baseUrl,
			lastModified: new Date(),
			changeFrequency: "daily",
			priority: 1,
		},
		...(SHOW_BUILDS ? [{ url: `${baseUrl}/builds`, lastModified: new Date(), changeFrequency: "daily" as const, priority: 0.8 }] : []),
		{
			url: `${baseUrl}/changelog`,
			lastModified: new Date(),
			changeFrequency: "weekly",
			priority: 0.5,
		},
		{
			url: `${baseUrl}/policy`,
			lastModified: new Date(),
			changeFrequency: "monthly",
			priority: 0.3,
		},
	];
}
