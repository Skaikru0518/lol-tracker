import { z } from "zod";
import { championSlug } from "@/lib/builds/champions";

const QUEUES: Record<number, string> = { 1090: "Normal", 1100: "Ranked", 1130: "Hyper Roll", 1160: "Double Up" };

export type TftTrait = { key: string; style: number; units: number };
export type TftUnit = { key: string; stars: number; items: string[] };
export type TftMatch = { matchId: string; queue: string; playedAt: number; length: number; placement: number; level: number; lastRound: number; traits: TftTrait[]; units: TftUnit[] };
export type MetaDeck = {
	name: string;
	tier: string;
	avgPlacement: number;
	top4Rate: number;
	winRate: number;
	pickRate: number;
	difficulty: number | null;
	traits: TftTrait[];
	units: TftUnit[];
};

const percent = (rate: number) => Math.round(rate * 1000) / 10;
const words = (text: string) => text.replace(/([a-z])([A-Z])/g, "$1 $2");
// `DA_Jhin19`, `DA_18_Azir`, `DA_Seraphine19_Indie` → `Jhin`, `Azir`, `Seraphine`
const bareKey = (key: string) => key.replace(/^[A-Z]+_(\d+_)?/, "").replace(/\d+(_\w+)?$/, "");

/** The League champion a TFT unit is, for its name and icon; a TFT-only unit gets its key spelled out and no champion. */
export function resolveUnit(key: string, champions: { id: string; name: string }[]): { name: string; championId: string | null } {
	const bare = bareKey(key);
	const slug = championSlug(bare);
	// Longest first, so Viego is not read as Vi; a prefix covers variants such as AkaliKDA
	const match = champions.filter((c) => slug.startsWith(championSlug(c.name))).sort((a, b) => b.name.length - a.name.length)[0];
	return match ? { name: match.name, championId: match.id } : { name: words(bare), championId: null };
}

export function traitName(key: string): string {
	return words(bareKey(key));
}

const activeTraits = (traits: TftTrait[]) => traits.filter((t) => t.style > 0).sort((a, b) => b.style - a.style || b.units - a.units);

const rawPlayStyle = z.object({
	items: z.object({
		data: z.array(
			z.object({
				info: z.object({ matchId: z.string(), queueId: z.number(), gameDatetime: z.number(), gameLength: z.number() }),
				summary: z.object({
					placement: z.number(),
					level: z.number(),
					lastRound: z.number(),
					traits: z.array(z.object({ name: z.string(), style: z.number(), numUnits: z.number() })),
					units: z.array(z.object({ characterId: z.string(), tier: z.number(), itemNames: z.array(z.string()) })),
				}),
			}),
		),
	}),
});

/** The player's recent matches from OP.GG's play style tool, newest first. */
export function toTftMatches(raw: unknown): TftMatch[] {
	return rawPlayStyle
		.parse(raw)
		.items.data.map(({ info, summary }) => ({
			matchId: info.matchId,
			queue: QUEUES[info.queueId] ?? "Other",
			playedAt: info.gameDatetime,
			length: Math.round(info.gameLength),
			placement: summary.placement,
			level: summary.level,
			lastRound: summary.lastRound,
			traits: activeTraits(summary.traits.map((t) => ({ key: t.name, style: t.style, units: t.numUnits }))),
			units: summary.units.map((u) => ({ key: u.characterId, stars: u.tier, items: u.itemNames })),
		}))
		.sort((a, b) => b.playedAt - a.playedAt);
}

const rawDecks = z.object({
	data: z.array(
		z.object({
			name: z.object({ en_US: z.string() }),
			units: z.array(z.object({ key: z.string(), tier: z.number(), items: z.array(z.string()) })),
			traits: z.array(z.object({ key: z.string(), style: z.number(), numUnits: z.number() })),
			badge: z.array(z.object({ key: z.string(), value: z.unknown() })),
			stat: z.object({
				opTier: z.string(),
				deck: z.object({ avgPlacement: z.number(), top4Rate: z.number(), winRate: z.number(), pickRate: z.number() }),
			}),
		}),
	),
});

/** OP.GG's current meta comps in its order, with their numbers and final board. */
export function toMetaDecks(raw: unknown): MetaDeck[] {
	return rawDecks.parse(raw).data.map((d) => {
		const difficulty = d.badge.find((b) => b.key === "difficulty")?.value;
		return {
			name: d.name.en_US,
			tier: d.stat.opTier,
			avgPlacement: d.stat.deck.avgPlacement,
			top4Rate: percent(d.stat.deck.top4Rate),
			winRate: percent(d.stat.deck.winRate),
			pickRate: percent(d.stat.deck.pickRate),
			difficulty: typeof difficulty === "number" ? difficulty : null,
			traits: activeTraits(d.traits.map((t) => ({ key: t.key, style: t.style, units: t.numUnits }))),
			units: d.units.map((u) => ({ key: u.key, stars: u.tier, items: u.items })),
		};
	});
}

const rawItems = z.object({ data: z.array(z.object({ apiName: z.string(), name: z.string() })) });

export function toItemNames(raw: unknown): Map<string, string> {
	return new Map(rawItems.parse(raw).data.map((i) => [i.apiName, i.name]));
}
