import { type ChangelogEntry } from "../../changelog-type";

const changelog: ChangelogEntry = {
	slug: "2026-11-29",
	title: "Statistics, Leaderboard and EUW",
	date: "2026-11-29",
	summary:
		"A new Statistics tab, an EUNE and EUW leaderboard, the Duo tab, EUW support, a stream widget, reworked achievements and match badges, and phone-friendly layouts.",
	changes: [
		{
			category: "feature",
			title: "Statistics tab",
			description:
				"A new profile tab built from every stored game of the season: your playstyle on your main role with strengths and things to work on, the teammates you win and lose with, a climb readiness score with your level on each champion, and patterns by role, game length, losing streaks and map side. Filter by Ranked Solo, Flex, 5s or all games, for the season or your last 50 or 20.",
		},
		{
			category: "feature",
			title: "Leaderboard",
			description:
				"The top 100 Solo/Duo players on EUNE and EUW with LP, win rate, main role and recent champions, a role filter, the Challenger and Grandmaster cut-offs and a countdown to the daily update. The home page shows the top six in place of the free rotation.",
		},
		{
			category: "feature",
			title: "Duo tab",
			description:
				"See who you play with most, your win rate together, a head-to-head comparison and your shared games. The Overview's Recently played with panel uses the same list and opens your teammate's profile.",
		},
		{
			category: "feature",
			title: "EUW support",
			description: "Search and profiles work on EUW as well as EUNE. The search has a server picker and finds the server a Riot ID plays on.",
		},
		{
			category: "feature",
			title: "Stream widget",
			description: "An OBS overlay with your rank, LP and recent games, with animations, effects and an optional season record.",
		},
		{
			category: "improvement",
			title: "Current form achievements",
			description:
				"One Trick became “<Champion> OTP”, earned by your most played champion of the season, and Lane Main shows your season win rate on that role. Current form leads the achievement preview, which shows up to eight.",
		},
		{
			category: "improvement",
			title: "Match badges",
			description:
				"MVP and ACE follow the performance score, and there are new badges such as Thief, Siege Master, Sweeper, Rampage, Survivor and Grey Screen. CS King, Vision King, Solo Carry, Tank God and Healer have stricter rules.",
		},
		{
			category: "improvement",
			title: "Performance score",
			description:
				"Supports are weighed more on vision and combat, teamfight counts your strongest contribution (damage, damage taken or healing and shielding), and the match row tooltip breaks the score down by category.",
		},
		{
			category: "improvement",
			title: "More matches",
			description: "Load more fetches the next 50 games.",
		},
		{
			category: "design",
			title: "Phone layouts",
			description: "The home page, match cards, the expanded scoreboard, the search and the leaderboard have layouts made for phones.",
		},
		{
			category: "fix",
			title: "Search",
			description: "Searching a Riot ID that has no League account now says it was not found instead of saying search is unavailable.",
		},
	],
};

export default changelog;
