import { platformUrl, type Platform } from "@/lib/game/platforms";
import { riotFetch } from "./riot";
import { type ApexQueue } from "../validators/apex";

export interface ApexLeagueEntry {
	puuid: string;
	leaguePoints: number;
	wins: number;
	losses: number;
}

export function getApexLeague(platform: Platform, tier: "grandmaster" | "challenger" | "master", queue: ApexQueue) {
	return riotFetch<{ entries: ApexLeagueEntry[] }>(`${platformUrl(platform)}/lol/league/v4/${tier}leagues/by-queue/${queue}`);
}
