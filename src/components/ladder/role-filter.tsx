import { Asterisk } from "lucide-react";
import { getRoleIcon } from "@/lib/game/icon-helpers";
import { ROLE_LABELS, ROLES, type Role } from "@/lib/performance/roles";
import { cn } from "@/lib/utils";

/** All / one role, each role with its share of the top 100. */
export function RoleFilter({ value, onChange, shares }: { value: Role | null; onChange: (role: Role | null) => void; shares: Record<Role, number> }) {
	const button = (active: boolean) =>
		cn("flex size-10 items-center justify-center rounded-lg transition-colors", active ? "bg-primary/25 ring-1 ring-primary/50" : "hover:bg-accent/50");
	return (
		<div className="flex items-start gap-1.5">
			<button type="button" onClick={() => onChange(null)} className={button(value === null)} aria-pressed={value === null} aria-label="All roles">
				<Asterisk className="size-5" />
			</button>
			{ROLES.map((role) => (
				<div key={role} className="flex flex-col items-center gap-0.5">
					<button type="button" onClick={() => onChange(role)} className={button(value === role)} aria-pressed={value === role} aria-label={ROLE_LABELS[role]}>
						<img src={getRoleIcon(role)} alt="" width={22} height={22} className="size-5.5" />
					</button>
					<span className="text-3xs tabular-nums text-muted-foreground">{shares[role]}%</span>
				</div>
			))}
		</div>
	);
}
