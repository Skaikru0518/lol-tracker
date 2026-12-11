import { type ChangelogEntry } from "../../changelog-type";

const changelog: ChangelogEntry = {
	slug: "2026-12-11",
	title: "Skins on Sale",
	date: "2026-12-11",
	summary: "The home page now shows which skins are discounted in the shop this week.",
	changes: [
		{
			category: "feature",
			title: "Skins on sale",
			description:
				"This week's discounted skins sit above the new ones on the home page, biggest discount first, with the sale price, the regular price and the day the sale ends. Data from itemshop.gg.",
		},
	],
};

export default changelog;
