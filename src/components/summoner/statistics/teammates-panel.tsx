import Link from "next/link";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { EmptyState } from "@/components/ui/empty-state";
import { getSummonerIcon } from "@/lib/game/icon-helpers";
import { toSummonerSlug } from "@/lib/game/riot-id";
import { asRole, ROLE_LABELS } from "@/lib/performance/roles";
import { cn } from "@/lib/utils";
import { type DuoPartnerPayload } from "@/lib/validators/duo";
import { type TeammatesPayload } from "@/lib/validators/statistics";

function MateRow({ mate, version }: { mate: DuoPartnerPayload; version: string }) {
	const role = mate.role && asRole(mate.role);
	const body = (
		<>
			<img src={getSummonerIcon(version, mate.profileIcon)} alt="" width={32} height={32} className="size-8 shrink-0 rounded-md" />
			<div className="min-w-0 flex-1 text-sm">
				<p className="truncate font-medium text-foreground">
					{mate.gameName}
					{mate.tagLine && <span className="ml-1 text-muted-foreground">#{mate.tagLine}</span>}
				</p>
				<p className="text-xs text-muted-foreground">
					{mate.games} games{role ? ` · ${ROLE_LABELS[role]}` : ""}
				</p>
			</div>
			<div className="shrink-0 text-right leading-tight">
				<p className={cn("text-sm font-semibold", mate.winRate >= 50 ? "text-win" : "text-loss")}>{mate.winRate}%</p>
				{mate.difference !== null && (
					<p className={cn("text-3xs", mate.difference >= 0 ? "text-win" : "text-loss")}>
						{mate.difference >= 0 ? "+" : "−"}
						{Math.abs(mate.difference)}%
					</p>
				)}
			</div>
		</>
	);
	const className = "flex items-center gap-3 rounded-md px-2 py-1.5";
	return mate.tagLine ? (
		<Link prefetch={false} href={`/summoner/${toSummonerSlug(mate.gameName, mate.tagLine)}`} className={cn(className, "transition-colors hover:bg-accent")}>
			{body}
		</Link>
	) : (
		<div className={className}>{body}</div>
	);
}

function Column({ title, tone, mates, version }: { title: string; tone: "win" | "loss"; mates: DuoPartnerPayload[]; version: string }) {
	if (mates.length === 0) return null;
	return (
		<div>
			<p className={cn("px-2 pb-1 text-3xs font-bold tracking-wider", tone === "win" ? "text-win" : "text-loss")}>{title}</p>
			{mates.map((m) => (
				<MateRow key={m.puuid} mate={m} version={version} />
			))}
		</div>
	);
}

export function TeammatesPanel({ teammates, basePath, version }: { teammates: TeammatesPayload; basePath: string; version: string }) {
	return (
		<Panel>
			<PanelHeader
				title="Teammates"
				actions={
					<span className="text-xs text-muted-foreground">
						3+ games together · your WR {teammates.winRate}% ·{" "}
						<Link href={`${basePath}/duo`} className="font-medium text-primary hover:underline">
							Open Duo &rarr;
						</Link>
					</span>
				}
			/>
			{teammates.best.length === 0 ? (
				<EmptyState title="No regular teammates yet" description="Players with 3+ games on your team show up here." />
			) : (
				<PanelBody className="grid gap-4 p-2 md:grid-cols-2">
					<Column title="BEST WITH" tone="win" mates={teammates.best} version={version} />
					<Column title="TOUGH PAIRINGS" tone="loss" mates={teammates.tough} version={version} />
				</PanelBody>
			)}
		</Panel>
	);
}
