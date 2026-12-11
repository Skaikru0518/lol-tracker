"use client";

import { useSearchParams } from "next/navigation";
import { ChampionIcon } from "@/components/ui/champion-icon";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";
import { useBuildAnalysis, useBuildAram, useBuildMatchups, useBuildPartners, useBuildTiers, useBuildVs } from "@/hooks/useBuilds";
import { useChampionIds } from "@/hooks/useChampions";
import { championSlug } from "@/lib/builds/champions";
import { bestAndWorst, bestPartners, winRate } from "@/lib/builds/matchups";
import { tierGrade } from "@/lib/builds/tiers";
import { buildHref, type BuildState, lanesOf, readBuildRank, readBuildState } from "@/lib/builds/url-state";
import { ROLE_LABELS } from "@/lib/performance/roles";
import { HttpError } from "@/lib/shared/http-error";
import { queryFailed } from "@/lib/shared/query-state";
import { ModeSwitch } from "../mode-switch";
import { RankSwitch } from "../rank-switch";
import { RoleSwitch } from "../role-switch";
import { SourceLine } from "../source-line";
import { TierBadge } from "../tier-badge";
import { AugmentsPanel } from "./augments-panel";
import { BuildHero, type HeroStat } from "./build-hero";
import { BuildPanels, BuildPanelsSkeleton } from "./build-panels";
import { FEW_GAMES } from "./build-strip";
import { ChampionListPanel, UNAVAILABLE } from "./champion-list-panel";
import { ChampionPlayers } from "./champion-players";
import { VsSearch } from "./vs-search";

const COMMON_OPPONENTS = 10;
const VS_CORES = 3;
const BARE = "border-transparent bg-transparent px-0 backdrop-blur-none";
const count = (n: number) => n.toLocaleString("en-US");

function Message({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
	return (
		<Panel>
			<EmptyState title={title} description={description} action={action} className="py-14" />
		</Panel>
	);
}

/** One champion's build at a role and rank, against one opponent, or in ARAM; the URL holds it all. */
export function ChampionBuildPage({ id, name, title, version }: { id: string; name: string; title?: string; version: string }) {
	const slug = championSlug(name);
	const params = useSearchParams();
	const championIds = useChampionIds();
	const tiers = useBuildTiers("emerald");
	const list = tiers.data?.roles;
	const { role, rank, vs, mode } = list ? readBuildState(params, list, slug) : { role: null, rank: readBuildRank(params), vs: null, mode: null };
	const lanes = list ? lanesOf(list, slug) : [];

	// A matchup is compared with the Emerald+ build, whatever rank was open before
	const soloqRole = mode === "soloq" ? role : null;
	const analysis = useBuildAnalysis(slug, soloqRole, vs ? "emerald" : rank);
	const matchups = useBuildMatchups(slug, soloqRole);
	const partners = useBuildPartners(slug, soloqRole);
	const versus = useBuildVs(slug, soloqRole, vs);
	const isAram = mode === "aram" && role !== null;
	const aram = useBuildAram(slug, isAram);

	const stats = isAram ? aram.data?.stats : analysis.data?.roles.find((r) => r.role === role);
	const usualCores = matchups.data?.cores.length ? matchups.data.cores : matchups.isPending ? undefined : analysis.data?.build.cores;
	const shown = isAram ? aram : analysis;
	const patch = shown.data?.patch;
	const { best, worst } = bestAndWorst(matchups.data?.rated ?? []);
	const rated = matchups.data?.rated.length ?? 0;
	const ratedNote = rated === COMMON_OPPONENTS ? "of the 10 most common" : `of ${rated} common opponents`;

	const go = (next: Partial<BuildState>, how: "pushState" | "replaceState" = "replaceState") => {
		if (role) window.history[how](null, "", buildHref(slug, { role, rank, vs, mode: mode ?? undefined, ...next }));
	};
	// Opening a matchup is a step Back undoes; role and rank are only settings
	const openMatchup = (opponent: string | null) => {
		go({ vs: opponent }, "pushState");
		window.scrollTo({ top: 0 });
	};

	function heroStats(): HeroStat[] | null {
		if (vs) {
			if (!versus.data) return versus.isError ? [] : null;
			const rate = winRate(versus.data) ?? 0;
			return [
				{ label: "win rate", value: `${rate.toFixed(1)}%`, tone: rate >= 50 ? "win" : "loss" },
				{ label: "lane edge", value: versus.data.laneEdge ?? "Even" },
				{ label: "solo kills", value: versus.data.soloKills ?? "Even" },
			];
		}
		if (!stats) return shown.data || shown.isError || tiers.isError || (list && !role) ? [] : null;
		return [
			{ label: "win rate", value: `${stats.winRate}%` },
			{ label: "pick", value: `${stats.pickRate}%` },
			...("banRate" in stats ? [{ label: "ban", value: `${stats.banRate}%` }] : []),
			{ label: "KDA", value: stats.kda.toFixed(2) },
		];
	}

	const showEmerald = (
		<button type="button" onClick={() => go({ rank: "emerald" })} className="text-xs font-medium text-foreground underline underline-offset-2 hover:text-primary">
			Show Emerald+
		</button>
	);

	function panels() {
		if (list && !role) return <Message title="Not enough ranked games this patch" />;
		const failed = <Message title="Builds are unavailable right now" description={UNAVAILABLE} />;
		if (queryFailed(tiers)) return failed;
		if (isAram) {
			if (queryFailed(aram)) return failed;
			if (!aram.data) return <BuildPanelsSkeleton />;
			return <BuildPanels key="aram" championId={id} build={aram.data.build} cores={aram.data.build.cores} aside={<AugmentsPanel augments={aram.data.augments} />} />;
		}
		if (vs) {
			if (versus.error instanceof HttpError && versus.error.status === 404) return <Message title={`No games against ${vs} yet`} />;
			if (queryFailed(versus)) return failed;
			if (!versus.data) return <BuildPanelsSkeleton />;
			const { build, tip } = versus.data;
			return (
				<BuildPanels key={`${role}-vs-${vs}`} championId={id} build={build} cores={build.cores.slice(0, VS_CORES)} coresNote={`vs ${vs}`} usual={analysis.data && { ...analysis.data.build, cores: usualCores ?? [] }}>
					{tip && (
						<p className="max-w-4xl text-sm leading-relaxed text-muted-foreground">
							<span className="mr-1.5 font-semibold text-gold">Tip</span>
							{tip}
						</p>
					)}
				</BuildPanels>
			);
		}
		if (queryFailed(analysis)) return failed;
		if (!analysis.data) return <BuildPanelsSkeleton />;
		const { build } = analysis.data;
		if (!build.runes && build.cores.length === 0) return <Message title="Not enough games at this rank" action={rank === "master" && showEmerald} />;
		const thin = rank === "master" && build.cores.length > 0 && build.cores[0].play < FEW_GAMES;
		return (
			<BuildPanels key={`${role}-${rank}`} championId={id} build={build} cores={rank === "master" ? build.cores : usualCores} coresNote={rated > 0 ? ratedNote : undefined} sample={rated > 0}>
				{thin && (
					<p className="text-xs text-muted-foreground">
						Few games at this rank: the core build comes from {build.cores[0].play} games. {showEmerald}
					</p>
				)}
			</BuildPanels>
		);
	}

	function badge() {
		if (!vs) return stats && <TierBadge grade={tierGrade(stats.tier, stats.rank)} className="absolute -right-2 -bottom-2 size-8 text-base" />;
		const opponentId = championIds.get(vs);
		return (
			opponentId && (
				<span className="absolute -right-2.5 -bottom-2.5 flex rounded-lg border-2 border-background">
					<ChampionIcon version={version} championName={opponentId} size={32} />
				</span>
			)
		);
	}

	const matchupPanel = { note: matchups.data && ratedNote, sample: true, failed: queryFailed(matchups), empty: "No matchups yet", current: vs, onPick: openMatchup, championIds, version };
	return (
		<>
			<BuildHero
				championId={id}
				version={version}
				badge={badge()}
				heading={
					vs ? (
						<>
							{name} <span className="font-medium text-foreground/60">vs</span> {vs}
						</>
					) : (
						`${name} ${isAram ? "ARAM build" : "build"}`
					)
				}
				nickname={title}
				source={
					<SourceLine
						championId={id}
						className="text-foreground/75"
						parts={[
							patch && `Patch ${patch}`,
							vs ? versus.data && `${count(versus.data.play)} games in this matchup` : stats && `${count(stats.play)} ${isAram ? "ARAM" : "ranked"} games`,
						]}
						fetchedAt={(vs ? versus : shown).data?.fetchedAt}
					/>
				}
				stats={heroStats()}
			/>
			<div className="relative z-20 border-b bg-background/90 backdrop-blur-sm sm:sticky sm:top-14">
				<div className="mx-auto flex min-h-15 max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2">
					<ModeSwitch value={mode ?? "soloq"} onChange={(next) => go({ mode: next, vs: null })} className={BARE} />
					{!isAram && <RoleSwitch value={role} onChange={(next) => go({ role: next, vs: null })} shares={Object.fromEntries(lanes.map((l) => [l.role, l.roleShare]))} className={BARE} />}
					{!isAram && !vs && <RankSwitch value={rank} onChange={(next) => go({ rank: next })} className={BARE} />}
					{!isAram && <VsSearch champion={name} opponents={list && role ? list[role].filter((c) => c.name !== name) : undefined} value={vs} onChange={openMatchup} championIds={championIds} version={version} />}
				</div>
			</div>
			<div className="mx-auto max-w-6xl space-y-4 px-4 pt-5 pb-12">
				{panels()}
				{soloqRole && (
					<div className="grid gap-4 lg:grid-cols-3">
						<ChampionListPanel title="Best matchups" rows={matchups.data && best} {...matchupPanel} />
						<ChampionListPanel title="Hardest matchups" rows={matchups.data && worst} {...matchupPanel} />
						<ChampionListPanel
							title="Best with"
							note={partners.data && ROLE_LABELS[partners.data.role]}
							rows={partners.data && bestPartners(partners.data.rows)}
							failed={queryFailed(partners)}
							empty="No partner has 100 games yet"
							championIds={championIds}
							version={version}
						/>
					</div>
				)}
				{(soloqRole || !list) && (
					<div className="pt-3">
						<ChampionPlayers slug={slug} championName={name} />
					</div>
				)}
			</div>
		</>
	);
}
