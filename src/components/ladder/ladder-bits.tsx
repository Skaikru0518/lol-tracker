import { getChampionIcon, getRoleIcon, type Champion } from "@/lib/game/icon-helpers";
import { cn } from "@/lib/utils";
import { type LadderRow } from "@/lib/validators/ladder";

export function RoleBadge({ row }: { row: LadderRow }) {
	if (!row.role) return <span className="text-3xs text-muted-foreground">—</span>;
	return (
		<span className="flex flex-col items-center">
			<img src={getRoleIcon(row.role)} alt={row.role} width={18} height={18} className="size-4.5 opacity-80" />
			{row.roleShare !== null && <span className="text-3xs tabular-nums text-muted-foreground">{row.roleShare}%</span>}
		</span>
	);
}

export function RecentChamps({ ids, champions, version, size = 24 }: { ids: number[]; champions?: Record<number, Champion>; version: string; size?: number }) {
	return (
		<span className="flex gap-1">
			{ids.map((id) => {
				const champ = champions?.[id];
				return champ ? (
					<img key={id} src={getChampionIcon(version, champ.id)} alt={champ.name} title={champ.name} width={size} height={size} className="rounded" style={{ width: size / 16 + "rem", height: size / 16 + "rem" }} />
				) : null;
			})}
		</span>
	);
}

export function WinrateBar({ row, className }: { row: LadderRow; className?: string }) {
	return (
		<div className={cn("relative flex h-6 items-center overflow-hidden rounded bg-muted/40 text-xs tabular-nums", className)}>
			<div className={cn("absolute inset-y-0 left-0", row.winRate >= 55 ? "bg-primary/35" : "bg-win/25")} style={{ width: `${row.winRate}%` }} />
			<span className="relative flex-1 px-2 text-muted-foreground">
				{row.wins}W – {row.losses}L
			</span>
			<span className="relative px-2 font-semibold text-foreground">{row.winRate}%</span>
		</div>
	);
}

export function playerName(row: LadderRow): string {
	return row.gameName ?? "Name loading…";
}
