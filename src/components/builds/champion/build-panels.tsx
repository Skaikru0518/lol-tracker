"use client";

import { useState } from "react";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { Skeleton } from "@/components/ui/skeleton";
import { changedFrom } from "@/lib/builds/compare";
import { cn } from "@/lib/utils";
import { type Build, type BuildOption } from "@/lib/validators/builds";
import { BuildStrip } from "./build-strip";
import { SampleNote } from "./champion-list-panel";
import { CoreBuilds } from "./core-builds";
import { RuneTrees } from "./rune-trees";
import { SkillGrid } from "./skill-grid";

const NO_CHANGES = { runes: false, skills: false, spells: [], items: [] };

function Share({ option }: { option: { play: number; pickRate: number } }) {
	return (
		<span className="text-xs tabular-nums text-muted-foreground">
			{Math.round(option.pickRate)}% pick · {option.play.toLocaleString("en-US")} games
		</span>
	);
}

function Title({ text, changed }: { text: string; changed: boolean | null }) {
	return (
		<>
			<h2>{text}</h2>
			{changed !== null && <span className={cn("text-2xs font-medium", changed ? "text-gold" : "text-muted-foreground")}>{changed ? "changed" : "same as usual"}</span>}
		</>
	);
}

export function BuildPanelsSkeleton() {
	return (
		<div className="space-y-4">
			<Skeleton className="h-84 sm:h-62 lg:h-35" />
			<div className="grid gap-4 lg:grid-cols-2">
				<Skeleton className="h-75 sm:h-98" />
				<div className="space-y-4">
					<Skeleton className="h-47" />
					<Skeleton className="h-47" />
				</div>
			</div>
		</div>
	);
}

/** The strip, runes, skill order and core builds of one role and rank, or of one matchup. */
export function BuildPanels({
	championId,
	build,
	cores,
	coresNote,
	sample = false,
	usual,
	aside,
	children,
}: {
	championId: string;
	build: Build;
	/** undefined while they load. */
	cores: BuildOption[] | undefined;
	coresNote?: string;
	sample?: boolean;
	/** The champion's everyday build, to mark what a matchup changes. */
	usual?: Build;
	/** Shown under the skill order and core builds. */
	aside?: React.ReactNode;
	/** Shown right under the strip. */
	children?: React.ReactNode;
}) {
	const [selected, setSelected] = useState(0);
	const changes = usual ? changedFrom(usual, { ...build, cores: cores ?? [] }) : NO_CHANGES;
	const { runes, skills } = build;

	return (
		<div className="space-y-4 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200">
			<BuildStrip championId={championId} build={build} core={cores && (cores[selected] ?? null)} fresh={changes} />
			{children}
			<div className="grid gap-4 lg:grid-cols-2">
				<Panel className="flex flex-col">
					<PanelHeader title={<Title text="Runes" changed={usual?.runes && runes ? changes.runes : null} />} actions={runes && <Share option={runes} />} />
					<PanelBody className="flex-1">{runes ? <RuneTrees runes={runes} /> : <EmptyState title="No games yet" />}</PanelBody>
				</Panel>
				<div className="min-w-0 space-y-4">
					<Panel>
						<PanelHeader title={<Title text="Skill order" changed={usual?.skills && skills ? changes.skills : null} />} actions={skills && <Share option={skills} />} />
						<PanelBody>{skills ? <SkillGrid championId={championId} order={skills.order} /> : <EmptyState title="No games yet" />}</PanelBody>
					</Panel>
					{cores === undefined ? (
						<Skeleton className="h-47" />
					) : (
						cores.length > 1 && (
							<Panel>
								<PanelHeader
									title={
										<>
											<h2>Core builds</h2>
											{sample && <SampleNote />}
										</>
									}
									actions={coresNote && <span className="text-xs text-muted-foreground">{coresNote}</span>}
								/>
								<CoreBuilds cores={cores} selected={selected} onSelect={setSelected} fresh={changes.items} />
							</Panel>
						)
					)}
					{aside}
				</div>
			</div>
		</div>
	);
}
