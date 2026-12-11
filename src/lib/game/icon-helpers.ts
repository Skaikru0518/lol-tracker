export async function getDDragonVersion(): Promise<string> {
	const res = await fetch(
		"https://ddragon.leagueoflegends.com/api/versions.json",
	);
	if (!res.ok) throw new Error("Failed to fetch Data Dragon versions");
	const versions: string[] = await res.json();
	return versions[0];
}

export function getSummonerIcon(version: string, iconId: number) {
	return `https://ddragon.leagueoflegends.com/cdn/${version}/img/profileicon/${iconId}.png`;
}

const CHAMPION_ID_FIXES: Record<string, string> = {
	FiddleSticks: "Fiddlesticks",
};

export function getChampionIcon(version: string, championName: string) {
	const fixedName = CHAMPION_ID_FIXES[championName] ?? championName;
	return `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${fixedName}.png`;
}

/** Data Dragon champion id for a match `championName` (e.g. FiddleSticks → Fiddlesticks). */
export function ddragonChampionId(championName: string): string {
	return CHAMPION_ID_FIXES[championName] ?? championName;
}

/** Data Dragon ability icon from a champion JSON `image.full` file name. */
export function getSpellIcon(version: string, file: string) {
	return `https://ddragon.leagueoflegends.com/cdn/${version}/img/spell/${file}`;
}

/** Data Dragon splash URL; invalid skin numbers fall back to 0. */
export function getChampionSplash(championName: string, skinNum = 0) {
	const fixedName = CHAMPION_ID_FIXES[championName] ?? championName;
	const skin = Number.isFinite(skinNum) && skinNum > 0 ? Math.trunc(skinNum) : 0;
	return `https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${fixedName}_${skin}.jpg`;
}

const CHAMPION_NAME_OVERRIDES: Record<string, string> = {
	MonkeyKing: "Wukong",
	FiddleSticks: "Fiddlesticks",
};

export function getChampionDisplayName(championName: string): string {
	return CHAMPION_NAME_OVERRIDES[championName] ?? championName;
}

/** Summoner spells by id: the DDragon file key and the in-game name. */
const SPELLS: Record<number, { file: string; label: string }> = {
	1: { file: "Boost", label: "Cleanse" },
	3: { file: "Exhaust", label: "Exhaust" },
	4: { file: "Flash", label: "Flash" },
	6: { file: "Haste", label: "Ghost" },
	7: { file: "Heal", label: "Heal" },
	11: { file: "Smite", label: "Smite" },
	12: { file: "Teleport", label: "Teleport" },
	13: { file: "Mana", label: "Clarity" },
	14: { file: "Dot", label: "Ignite" },
	21: { file: "Barrier", label: "Barrier" },
	32: { file: "Snowball", label: "Mark" },
};

/** In-game name of a summoner spell; null for ids we don't know (event and Arena spells). */
export function getSummonerSpellName(spellId: number): string | null {
	return SPELLS[spellId]?.label ?? null;
}

/** DDragon icon of a known summoner spell; null for unknown ids instead of a misleading Flash. */
export function getSummonerSpellIcon(version: string, spellId: number): string | null {
	const spell = SPELLS[spellId];
	return spell ? `https://ddragon.leagueoflegends.com/cdn/${version}/img/spell/Summoner${spell.file}.png` : null;
}

export function getRuneIcon(path: string) {
	return `https://ddragon.leagueoflegends.com/cdn/img/${path}`;
}

const OBJECTIVE_ICONS: Record<string, string> = {
	DRAGON: "dragon",
	ELDER_DRAGON: "dragon",
	BARON_NASHOR: "baron",
	RIFTHERALD: "riftherald",
	HORDE: "grub",
};

export function getObjectiveIcon(monsterType: string) {
	const name = OBJECTIVE_ICONS[monsterType] ?? "dragon";
	return `https://raw.communitydragon.org/latest/game/assets/ux/minimap/icons/${name}.png`;
}

export function getRoleIcon(role: string): string {
	return `https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-clash/global/default/assets/images/position-selector/positions/icon-position-${role.toLowerCase()}.png`;
}

export function getBuildingIcon(buildingType: string) {
	const name = buildingType === "INHIBITOR_BUILDING" ? "inhibitor" : "tower";
	return `https://raw.communitydragon.org/latest/game/assets/ux/minimap/icons/${name}.png`;
}

export function getItemIcon(version: string, itemId: number) {
	if (itemId === 0) return null;
	return `https://ddragon.leagueoflegends.com/cdn/${version}/img/item/${itemId}.png`;
}

let itemCache: { version: string; items: Map<number, string> } | null = null;

export async function getItemMap(
	version: string,
): Promise<Map<number, string>> {
	if (itemCache?.version === version) return itemCache.items;

	const res = await fetch(
		`https://ddragon.leagueoflegends.com/cdn/${version}/data/en_US/item.json`,
	);
	if (!res.ok) throw new Error("Failed to fetch items");
	const data = await res.json();

	const map = new Map<number, string>();
	for (const [id, item] of Object.entries(data.data) as [string, { name: string }][]) {
		map.set(parseInt(id), item.name);
	}
	itemCache = { version, items: map };
	return map;
}

const RANK_EMBLEM_TIERS = new Set([
	"iron",
	"bronze",
	"silver",
	"gold",
	"platinum",
	"emerald",
	"diamond",
	"master",
	"grandmaster",
	"challenger",
]);

/** Local rank emblem; unknown or empty tiers use the unranked emblem. */
export function getRankEmblem(tier: string | null | undefined) {
	const key = (tier ?? "").trim().toLowerCase();
	return `/icons/rank/${RANK_EMBLEM_TIERS.has(key) ? key : "unranked"}.png`;
}

export const RANK_COLORS: Record<string, string> = {
	IRON: "#6b6b6b",
	BRONZE: "#a17c5a",
	SILVER: "#8fa0b0",
	GOLD: "#daa520",
	PLATINUM: "#4dc8b4",
	EMERALD: "#2ecc71",
	DIAMOND: "#5b8bf5",
	MASTER: "#9b59b6",
	GRANDMASTER: "#e74c3c",
	CHALLENGER: "#f1c40f",
};

export interface Champion {
	id: string;
	key: string;
	name: string;
	title?: string;
}

let championCache: { version: string; champions: Record<number, Champion> } | null = null;

export interface RuneData {
	id: number;
	key: string;
	name: string;
	icon: string;
}

export interface RuneStyle {
	id: number;
	key: string;
	name: string;
	icon: string;
	/** Rows of the tree, keystones first. */
	slots: RuneData[][];
}

let runeCache: {
	version: string;
	runes: Map<number, RuneData>;
	styles: Map<number, RuneStyle>;
} | null = null;

export async function getRuneMap(version: string): Promise<{ runes: Map<number, RuneData>; styles: Map<number, RuneStyle> }> {
	if (runeCache?.version === version)
		return { runes: runeCache.runes, styles: runeCache.styles };

	const res = await fetch(`https://ddragon.leagueoflegends.com/cdn/${version}/data/en_US/runesReforged.json`);
	if (!res.ok) throw new Error('Failed to fetch runes');
	const data = await res.json();

	const runeMap = new Map<number, RuneData>();
	const styleMap = new Map<number, RuneStyle>();

	for (const style of data) {
		const slots: RuneData[][] = style.slots.map((slot: { runes: RuneData[] }) =>
			slot.runes.map((rune) => ({ id: rune.id, key: rune.key, name: rune.name, icon: rune.icon })),
		);
		for (const rune of slots.flat()) runeMap.set(rune.id, rune);
		styleMap.set(style.id, { id: style.id, key: style.key, name: style.name, icon: style.icon, slots });
	}

	runeCache = { version, runes: runeMap, styles: styleMap };
	return { runes: runeMap, styles: styleMap };
}

export async function getChampionMap(
	version: string,
): Promise<Record<number, Champion>> {
	if (championCache?.version === version) return championCache.champions;

	const res = await fetch(
		`https://ddragon.leagueoflegends.com/cdn/${version}/data/en_US/champion.json`,
	);
	if (!res.ok) throw new Error("Failed to fetch champions");
	const data = await res.json();

	const map: Record<number, Champion> = {};
	for (const champ of Object.values(data.data) as Champion[]) {
		map[parseInt(champ.key)] = champ;
	}
	championCache = { version, champions: map };
	return map;
}
