type RiotId = { gameName: string; tagLine: string };

/** An Account name wins; ranked/batch leaves Account rows with an empty name, so those fall back to the ladder's own lookup. */
export function pickName(account: RiotId | null, stored: RiotId | null): RiotId | null {
	if (account?.gameName) return { gameName: account.gameName, tagLine: account.tagLine };
	return stored ? { gameName: stored.gameName, tagLine: stored.tagLine } : null;
}
