"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { HeroBanner } from "@/components/ui/hero-banner";
import { Skeleton } from "@/components/ui/skeleton";
import { useBuildTiers } from "@/hooks/useBuilds";
import { useChampionIds } from "@/hooks/useChampions";
import { useDDragonVersion } from "@/hooks/useDDragonVersion";
import { roleFromSlug } from "@/lib/builds/roles";
import { matchesName, rolesMatching } from "@/lib/builds/search";
import { tierGrade } from "@/lib/builds/tiers";
import { buildHref, readBuildRank } from "@/lib/builds/url-state";
import { getChampionSplash } from "@/lib/game/icon-helpers";
import { GRADES } from "@/lib/performance/grades";
import { ROLE_LABELS, type Role } from "@/lib/performance/roles";
import { type BuildRank } from "@/lib/validators/builds";
import { RankSwitch } from "./rank-switch";
import { RoleSwitch } from "./role-switch";
import { SourceLine } from "./source-line";
import { TierRow } from "./tier-row";

const UNAVAILABLE = <EmptyState title="Builds are unavailable right now" description="Try again in a few minutes." className="py-16" />;

/** Champion tier list of one role, at Emerald+ or Master+. */
export function BuildsPage() {
	const params = useSearchParams();
	const role = roleFromSlug(params.get("role")) ?? "TOP";
	const rank = readBuildRank(params);
	const [query, setQuery] = useState("");
	const { data: version } = useDDragonVersion();
	const { data, isError } = useBuildTiers(rank);
	const championIds = useChampionIds();
	const go = (next: { role?: Role; rank?: BuildRank }) => window.history.replaceState(null, "", buildHref(null, { role, rank, ...next }));

	const list = data?.roles;
	const entries = list?.[role].filter((c) => matchesName(c.name, query)) ?? [];
	const topId = championIds.get(list?.[role].at(0)?.name ?? "");
	const elsewhere = list && entries.length === 0 ? rolesMatching(list, query) : [];

	return (
		<>
			<HeroBanner splashUrl={topId && getChampionSplash(topId)} fade className="border-b">
				<div className="mx-auto max-w-6xl space-y-4 px-4 pt-6 pb-8">
					<div>
						<h1 className="text-xl font-bold text-foreground">Builds</h1>
						<SourceLine parts={["Pick a champion, or start from the tier list"]} fetchedAt={data?.fetchedAt} />
					</div>
					<div className="flex flex-wrap items-center gap-3">
						<RoleSwitch value={role} onChange={(next) => go({ role: next })} />
						<RankSwitch value={rank} onChange={(next) => go({ rank: next })} />
						<label className="flex h-10 w-full items-center gap-2 rounded-lg border bg-card/80 px-3 text-sm text-muted-foreground backdrop-blur-sm focus-within:border-primary sm:max-w-64 lg:ml-auto">
							<Search className="size-4 shrink-0" />
							<input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a champion" aria-label="Find a champion" className="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-muted-foreground" />
						</label>
					</div>
				</div>
			</HeroBanner>
			<div className="mx-auto max-w-6xl px-4 pt-2 pb-10">
				{isError && !data ? (
					UNAVAILABLE
				) : !data || !version ? (
					<div className="space-y-4 py-4">
						{[7, 11, 24, 24].map((height, i) => (
							<Skeleton key={i} style={{ height: `${height}rem` }} />
						))}
					</div>
				) : !list ? (
					<EmptyState title="The Master+ list is being prepared" description="Check back later." className="py-16" />
				) : entries.length === 0 ? (
					<EmptyState
						title={elsewhere.length > 0 ? `Not on the ${ROLE_LABELS[role]} list` : query ? `No champion matches "${query.trim()}"` : "No champions in this role"}
						description={elsewhere.length > 0 ? "Played in another role:" : undefined}
						action={elsewhere.length > 0 && (
							<div className="flex flex-wrap justify-center gap-2">
								{elsewhere.map((r) => (
									<button key={r} type="button" onClick={() => go({ role: r })} className="rounded-md border px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary/50">
										{ROLE_LABELS[r]}
									</button>
								))}
							</div>
						)}
						className="py-16"
					/>
				) : (
					<div key={`${role}-${rank}`} className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200">
						{/* Only the Emerald+ list knows the last patch's ranks */}
						{rank === "emerald" && (
							<p className="pt-3 text-right text-xs text-muted-foreground">
								<span className="font-semibold text-win">▲</span>
								<span className="font-semibold text-loss">▼</span> places moved since the last patch
							</p>
						)}
						{GRADES.map((grade) => {
							const inTier = entries.filter((c) => tierGrade(c.tier, c.rank) === grade);
							// The Master+ numbers come rounded to whole percents
							return inTier.length > 0 && <TierRow key={grade} grade={grade} entries={inTier} hrefFor={(slug) => buildHref(slug, { role, rank })} championIds={championIds} version={version} digits={rank === "master" ? 0 : 1} />;
						})}
					</div>
				)}
			</div>
		</>
	);
}
