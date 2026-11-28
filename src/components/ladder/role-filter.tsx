import { Asterisk } from "lucide-react";
import { getRoleIcon } from "@/lib/game/icon-helpers";
import { ROLE_LABELS, ROLES, type Role } from "@/lib/performance/roles";
import { cn } from "@/lib/utils";

/** All / one role; each role's share of the top 100 shows once enough roles are known. */
export function RoleFilter({ value, onChange, shares }: { value: Role | null; onChange: (role: Role | null) => void; shares: Record<Role, number> | null }) {
	const button = (active: boolean) =>
		cn("flex h-8 w-9 items-center justify-center rounded-md transition-colors", active ? "bg-primary text-primary-foreground shadow-sm ring-1 ring-primary" : "text-muted-foreground opacity-60 hover:bg-accent/50 hover:opacity-100");
	return (
		<div className="flex items-start gap-0.5 rounded-lg border bg-card/80 p-1 backdrop-blur-sm">
			<button type="button" onClick={() => onChange(null)} className={button(value === null)} aria-pressed={value === null} aria-label="All roles">
				<Asterisk className="size-4" />
			</button>
			{ROLES.map((role) => (
				<div key={role} className="flex flex-col items-center">
					<button type="button" onClick={() => onChange(role)} className={button(value === role)} aria-pressed={value === role} aria-label={ROLE_LABELS[role]} title={ROLE_LABELS[role]}>
						<img src={getRoleIcon(role)} alt="" width={18} height={18} className="size-4.5" />
					</button>
					{shares && <span className="text-3xs tabular-nums text-muted-foreground">{shares[role]}%</span>}
				</div>
			))}
		</div>
	);
}
