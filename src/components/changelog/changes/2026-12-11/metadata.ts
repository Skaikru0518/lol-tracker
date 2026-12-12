import { SHOW_BUILDS } from "@/lib/shared/features";
import { type ChangelogEntry } from "../../changelog-type";

// Where builds are off their pages answer 404, so the entry leaves them out
const builds: ChangelogEntry["changes"] = [
	{
		category: "feature",
		title: "Champion tier list",
		description: "The new Builds page ranks every champion by role from S+ to D, at Emerald+ or Master+, with win rates and which champions moved up or down since the last patch.",
	},
	{
		category: "feature",
		title: "Champion builds",
		description:
			"Each champion has a page with runes, summoner spells, skill order, starting items, boots and the most played core builds for every role it is played in, its best and hardest matchups, its best partners, and the ten players with the most games on EUNE and EUW. Data from OP.GG.",
	},
	{
		category: "feature",
		title: "Builds against an opponent",
		description: "Pick an opponent to see the win rate, who has the lane edge, a tip for the matchup, and what to change from the usual build.",
	},
	{
		category: "feature",
		title: "ARAM builds",
		description: "Switch a champion's page from SoloQ to ARAM for its ARAM build with the fourth item, and its best ARAM: Mayhem augments by rarity.",
	},
];

const changelog: ChangelogEntry = {
	slug: "2026-12-11",
	title: SHOW_BUILDS ? "Champion Builds and Skins on Sale" : "Skins on Sale",
	date: "2026-12-11",
	summary: SHOW_BUILDS
		? "A champion tier list, builds for SoloQ and ARAM with matchups and augments, and this week's discounted skins on the home page."
		: "The home page now shows which skins are discounted in the shop this week.",
	changes: [
		...(SHOW_BUILDS ? builds : []),
		{
			category: "feature",
			title: "Skins on sale",
			description:
				"This week's discounted skins sit above the new ones on the home page, biggest discount first, with the sale price, the regular price and the day the sale ends. Data from itemshop.gg.",
		},
	],
};

export default changelog;
