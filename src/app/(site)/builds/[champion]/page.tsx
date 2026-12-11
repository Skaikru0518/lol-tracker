import { notFound } from "next/navigation";
import { ChampionBuildPage } from "@/components/builds/champion/champion-build-page";
import { championSlug, findBuildChampion } from "@/lib/builds/champions";
import { type Champion, getChampionMap, getDDragonVersion } from "@/lib/game/icon-helpers";
import { SHOW_BUILDS } from "@/lib/shared/features";

type Props = { params: Promise<{ champion: string }> };

async function loadChampion(params: Props["params"]): Promise<(Champion & { version: string }) | null> {
	if (!SHOW_BUILDS) return null;
	const { champion } = await params;
	const version = await getDDragonVersion();
	const found = findBuildChampion(await getChampionMap(version), champion);
	return found && { ...found, version };
}

export async function generateMetadata({ params }: Props) {
	const champion = await loadChampion(params);
	if (!champion) return {};
	return {
		title: `${champion.name} build, runes and counters`,
		description: `${champion.name} runes, items, skill order, best and hardest matchups, and the players with the most ${champion.name} games.`,
		alternates: { canonical: `/builds/${championSlug(champion.name)}` },
	};
}

export default async function Page({ params }: Props) {
	const champion = await loadChampion(params);
	if (!champion) notFound();
	const { id, name, title, version } = champion;
	return <ChampionBuildPage id={id} name={name} title={title} version={version} />;
}
