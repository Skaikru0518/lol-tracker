import { changelogs } from "@/components/changelog/registry";
import { HomeHero } from "@/components/home/home-hero";
import { LadderCard } from "@/components/home/ladder-card";
import { NewSkins } from "@/components/home/new-skins";
import { RecentlySearched } from "@/components/home/recently-searched";
import { SkinSales } from "@/components/home/skin-sales";
import { StreamWidgetPromo } from "@/components/home/stream-widget-promo";
import { WhatsNew } from "@/components/home/whats-new";
import { SHOW_BUILDS } from "@/lib/shared/features";

/** Home (design B): hero search, the stream widget, then recently searched, the SoloQ leaderboard and what's new, this week's skin sale and this patch's new skins. */
export default function Home() {
	return (
		<>
			<HomeHero />
			<div className="mx-auto max-w-6xl px-4 pt-8">
				<StreamWidgetPromo />
			</div>
			<div className="mx-auto grid max-w-6xl gap-4 px-4 py-8 lg:grid-cols-3">
				<RecentlySearched />
				<LadderCard />
				<WhatsNew entries={changelogs.slice(0, 2)} />
			</div>
			<div className="mx-auto max-w-6xl space-y-4 px-4 pb-10">
				{SHOW_BUILDS && <SkinSales />}
				<NewSkins />
			</div>
		</>
	);
}
