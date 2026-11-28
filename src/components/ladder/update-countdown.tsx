"use client";

import { useEffect, useState } from "react";
import { formatCountdown } from "@/lib/ladder/schedule";

const TICK_MS = 30_000;

/** Time left to the next daily refresh; once it is due, asks for fresh data every tick until it arrives. */
export function UpdateCountdown({ nextUpdateAt, onDue }: { nextUpdateAt: number | null; onDue: () => void }) {
	const [now, setNow] = useState(() => Date.now());
	useEffect(() => {
		const id = setInterval(() => setNow(Date.now()), TICK_MS);
		return () => clearInterval(id);
	}, []);

	const left = nextUpdateAt === null ? null : formatCountdown(nextUpdateAt - now);
	const due = nextUpdateAt !== null && left === null;
	useEffect(() => {
		if (due) onDue();
	}, [due, now, onDue]);

	if (nextUpdateAt === null) return null;
	return <span className="text-xs text-muted-foreground">{left ? `Ladder update in ${left}` : "Updating…"}</span>;
}
