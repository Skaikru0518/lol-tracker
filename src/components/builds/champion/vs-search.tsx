"use client";

import { useId, useRef, useState } from "react";
import { X } from "lucide-react";
import { ChampionIcon } from "@/components/ui/champion-icon";
import { matchesName, searchOpponents } from "@/lib/builds/search";
import { cn } from "@/lib/utils";
import { type TierEntry } from "@/lib/validators/builds";

/** Opponent picker: the five most played champions of the role, narrowed by typing. */
export function VsSearch({
	champion,
	opponents,
	value,
	onChange,
	championIds,
	version,
}: {
	/** The champion whose page this is. */
	champion: string;
	/** The role's tier list; undefined until it has loaded. */
	opponents: TierEntry[] | undefined;
	value: string | null;
	onChange: (opponent: string | null) => void;
	championIds: Map<string, string>;
	version: string;
}) {
	const listId = useId();
	const input = useRef<HTMLInputElement>(null);
	const [query, setQuery] = useState<string | null>(null);
	const [active, setActive] = useState(0);
	const open = query !== null;
	const { shown, more } = searchOpponents(opponents ?? [], query ?? "");
	const unplayed = open && shown.length === 0 ? [...championIds.keys()].find((name) => name !== champion && matchesName(name, query)) : undefined;

	const type = (text: string | null) => {
		setQuery(text);
		setActive(0);
	};
	const pick = (name: string) => {
		input.current?.blur();
		onChange(name);
	};
	const onKeyDown = (event: React.KeyboardEvent) => {
		if (event.key === "Escape") input.current?.blur();
		else if (event.key === "Enter" && shown[active]) pick(shown[active].name);
		else if (shown.length > 0 && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
			event.preventDefault();
			setActive((active + (event.key === "ArrowDown" ? 1 : -1) + shown.length) % shown.length);
		}
	};

	return (
		<div className="relative w-full sm:ml-auto sm:w-60">
			<div className="flex h-10 items-center gap-2 rounded-lg border border-primary/45 bg-card px-3 focus-within:border-primary">
				<span className="text-xs font-bold text-primary">vs</span>
				<input
					ref={input}
					role="combobox"
					aria-label="Opponent"
					aria-expanded={open}
					aria-controls={listId}
					aria-activedescendant={open && shown[active] ? `${listId}-${active}` : undefined}
					autoComplete="off"
					disabled={!opponents}
					placeholder="Pick an opponent"
					value={query ?? value ?? ""}
					onFocus={() => type("")}
					onBlur={() => type(null)}
					onChange={(e) => type(e.target.value)}
					onKeyDown={onKeyDown}
					className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground disabled:opacity-60"
				/>
				{value && !open && (
					<button type="button" onClick={() => onChange(null)} aria-label="Clear opponent" className="text-muted-foreground hover:text-foreground">
						<X className="size-4" />
					</button>
				)}
			</div>
			{open && (
				<div
					// Keeps the focus in the input, so a click picks before the blur closes the list
					onMouseDown={(e) => e.preventDefault()}
					className="absolute inset-x-0 top-full z-30 mt-1.5 rounded-lg border bg-popover p-1 shadow-xl motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 motion-safe:duration-120"
				>
					<ul id={listId} role="listbox" aria-label="Opponents">
						{shown.map((opponent, i) => {
							const id = championIds.get(opponent.name);
							return (
								<li
									key={opponent.name}
									id={`${listId}-${i}`}
									role="option"
									aria-selected={i === active}
									onMouseEnter={() => setActive(i)}
									onClick={() => pick(opponent.name)}
									className={cn("flex h-9 cursor-pointer items-center gap-2.5 rounded-md px-2 text-sm text-foreground", i === active && "bg-accent")}
								>
									{id && <ChampionIcon version={version} championName={id} size={24} />}
									<span className="truncate font-medium">{opponent.name}</span>
								</li>
							);
						})}
					</ul>
					{more > 0 && <p className="px-2 py-1.5 text-xs text-muted-foreground">… {more} more, keep typing</p>}
					{shown.length === 0 && <p className="px-2 py-2 text-xs text-muted-foreground">{unplayed ? `Too few ${unplayed} games in this role` : "No other champion found"}</p>}
				</div>
			)}
		</div>
	);
}
