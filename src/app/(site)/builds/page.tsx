import { Suspense } from "react";
import { notFound } from "next/navigation";
import { BuildsPage } from "@/components/builds/builds-page";
import { SHOW_BUILDS } from "@/lib/shared/features";

export const metadata = {
	title: "Champion builds and tier list",
	description: "League of Legends champion tier list per role, with runes, items and matchups.",
};

export default function Page() {
	if (!SHOW_BUILDS) notFound();
	return (
		<Suspense>
			<BuildsPage />
		</Suspense>
	);
}
