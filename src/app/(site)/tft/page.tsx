import { notFound } from "next/navigation";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { type Lookup } from "@/components/tft/tft-board";
import { DeckCard, MatchCard } from "@/components/tft/tft-cards";
import { getChampionIcon, getChampionMap, getDDragonVersion } from "@/lib/game/icon-helpers";
import { parseRiotId } from "@/lib/game/riot-id";
import { SHOW_BUILDS } from "@/lib/shared/features";
import { resolveUnit } from "@/lib/tft/data";
import itemIcons from "@/lib/tft/item-icons.json";
import { getItemNames, getMetaDecks, getTftPlayer } from "@/lib/tft/load";

export const metadata = { title: "TFT", description: "Teamfight Tactics meta comps and recent matches." };

const DEFAULT_PLAYER = "Skaikru#HEAVN";
const REGIONS = new Set(["eune", "euw"]);
const withIcon = new Set(itemIcons);

function Failed({ what }: { what: string }) {
	return <p className="px-4 py-6 text-sm text-muted-foreground">{what} are unavailable right now.</p>;
}

export default async function Page({ searchParams }: { searchParams: Promise<{ player?: string; region?: string }> }) {
	if (!SHOW_BUILDS) notFound();
	const params = await searchParams;
	const riotId = parseRiotId(params.player ?? DEFAULT_PLAYER) ?? parseRiotId(DEFAULT_PLAYER)!;
	const region = REGIONS.has(params.region ?? "") ? params.region! : "eune";

	const [player, decks, itemNames, champions] = await Promise.allSettled([
		getTftPlayer(riotId.gameName, riotId.tagLine, region),
		getMetaDecks(),
		getItemNames(),
		getDDragonVersion().then(async (version) => ({ version, list: Object.values(await getChampionMap(version)) })),
	]);
	const names = itemNames.status === "fulfilled" ? itemNames.value : new Map<string, string>();
	const lookup: Lookup = {
		unit: (key) => {
			const unit = resolveUnit(key, champions.status === "fulfilled" ? champions.value.list : []);
			return { name: unit.name, icon: unit.championId && champions.status === "fulfilled" ? getChampionIcon(champions.value.version, unit.championId) : null };
		},
		item: (key) => ({ name: names.get(key) ?? key.replace(/^DA_/, ""), icon: withIcon.has(key) ? `/tft/items/${key}.png` : null }),
	};

	return (
		<div className="mx-auto max-w-6xl space-y-4 px-4 pt-6 pb-10">
			<header>
				<h1 className="text-2xl font-bold text-foreground">Teamfight Tactics</h1>
				<p className="text-xs text-muted-foreground">
					Preview built only from OP.GG&apos;s MCP · Data from{" "}
					<a href="https://op.gg/tft" target="_blank" rel="noreferrer" className="font-semibold text-foreground hover:underline">
						OP.GG ↗
					</a>
				</p>
			</header>

			<div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
				<Panel>
					<PanelHeader
						title={player.status === "fulfilled" ? `${player.value.gameName}#${player.value.tagLine}` : `${riotId.gameName}#${riotId.tagLine}`}
						actions={player.status === "fulfilled" && <span className="text-xs text-muted-foreground">{region.toUpperCase()} · Level {player.value.level}</span>}
					/>
					{player.status === "fulfilled" ? (
						player.value.matches.length ? (
							<ul>
								{player.value.matches.map((m) => (
									<MatchCard key={m.matchId} match={m} lookup={lookup} />
								))}
							</ul>
						) : (
							<p className="px-4 py-6 text-sm text-muted-foreground">No TFT matches found.</p>
						)
					) : (
						<Failed what="This player's matches" />
					)}
				</Panel>

				<Panel>
					<PanelHeader title="Meta comps" />
					{decks.status === "fulfilled" ? (
						<ul>
							{decks.value.map((d) => (
								<DeckCard key={d.name} deck={d} lookup={lookup} />
							))}
						</ul>
					) : (
						<Failed what="Meta comps" />
					)}
				</Panel>
			</div>
		</div>
	);
}
