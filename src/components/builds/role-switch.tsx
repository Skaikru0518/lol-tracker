import { getRoleIcon } from "@/lib/game/icon-helpers";
import { ROLE_LABELS, ROLES, type Role } from "@/lib/performance/roles";
import { cn } from "@/lib/utils";
import { SEGMENT, segmentButton } from "./segment";

/** One role at a time; with `shares`, roles the champion is not played in are disabled and the current one shows its share of the games. */
export function RoleSwitch({ value, onChange, shares, className }: { value: Role | null; onChange: (role: Role) => void; shares?: Partial<Record<Role, number>>; className?: string }) {
	return (
		<div className={cn(SEGMENT, className)} role="group" aria-label="Role">
			{ROLES.map((role) => {
				const active = role === value;
				const disabled = !!shares && shares[role] === undefined;
				return (
					<span key={role} title={disabled ? `${ROLE_LABELS[role]}: not enough games` : ROLE_LABELS[role]}>
						<button type="button" onClick={() => onChange(role)} disabled={disabled} aria-pressed={active} aria-label={ROLE_LABELS[role]} className={segmentButton(active)}>
							<img src={getRoleIcon(role)} alt="" width={18} height={18} className="size-4.5" />
							<span className={cn(!active && (shares ? "hidden" : "hidden md:inline"))}>{ROLE_LABELS[role]}</span>
							{active && shares?.[role] !== undefined && <span className="text-2xs font-normal tabular-nums text-muted-foreground max-sm:hidden">{Math.round(shares[role])}%</span>}
						</button>
					</span>
				);
			})}
		</div>
	);
}
