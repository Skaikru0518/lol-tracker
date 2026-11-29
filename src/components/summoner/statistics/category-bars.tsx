import { useState } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { CATEGORY_LABELS, type CategoryId } from "@/lib/performance/weights";
import { cn } from "@/lib/utils";

const INFO: Record<CategoryId, string> = {
	laning: "Gold, XP, CS and damage lead over your lane opponent, per minute.",
	farming: "CS and gold per minute.",
	combat: "KDA, deaths per minute and kill participation.",
	teamfight: "Your share of team damage, damage taken or healing and shielding (whichever is highest), plus kill participation.",
	objectives: "Damage to objectives, dragons and barons, turrets and inhibitors, and steals.",
	vision: "Vision score, wards placed and cleared, and control wards per minute.",
};

const tone = (score: number) => (score >= 75 ? "win" : score <= 55 ? "loss" : "primary");

export function CategoryBars({ categories }: { categories: { id: CategoryId; score: number }[] }) {
	// Controlled so a tap opens it on phones, where hover never fires
	const [open, setOpen] = useState<CategoryId | null>(null);
	return (
		<ul className="grid gap-2.5">
			{categories.map((c) => (
				<li key={c.id} className="grid grid-cols-[6.75rem_1fr_2rem] items-center gap-2.5 text-sm">
					<span className="flex items-center gap-1.5">
						{CATEGORY_LABELS[c.id]}
						<Tooltip open={open === c.id} onOpenChange={(next) => setOpen(next ? c.id : null)}>
							<TooltipTrigger asChild>
								<button
									type="button"
									onClick={() => setOpen((current) => (current === c.id ? null : c.id))}
									aria-label={`What ${CATEGORY_LABELS[c.id]} measures`}
									className="grid size-4 place-items-center rounded-full border font-serif text-3xs font-bold italic text-muted-foreground hover:border-primary hover:text-foreground"
								>
									i
								</button>
							</TooltipTrigger>
							<TooltipContent className="max-w-56">{INFO[c.id]}</TooltipContent>
						</Tooltip>
					</span>
					<div className="h-1.5 overflow-hidden rounded-full bg-muted">
						<div className={cn("h-full rounded-full", { win: "bg-win", loss: "bg-loss", primary: "bg-primary" }[tone(c.score)])} style={{ width: `${c.score}%` }} />
					</div>
					<span className={cn("text-right font-semibold tabular-nums", { win: "text-win", loss: "text-loss", primary: "text-foreground" }[tone(c.score)])}>{c.score}</span>
				</li>
			))}
		</ul>
	);
}
