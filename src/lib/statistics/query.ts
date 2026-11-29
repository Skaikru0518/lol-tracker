import { prisma } from "@/lib/server/db";
import { RIFT_QUEUE_IDS } from "@/lib/game/queue-filters";
import { REMAKE_SECONDS } from "@/lib/match/remake";
import { type StatsGame, type StatsQueue } from "./window";

const QUEUE_IDS: Record<StatsQueue, number[]> = { solo: [420], flex: [440], premade: [710], all: RIFT_QUEUE_IDS };

/** The player's stored games of the queue since `since`, newest first, projected to the fields Statistics reads. */
export async function loadStatsGames(puuid: string, queue: StatsQueue, since: Date): Promise<StatsGame[]> {
	const rows = await prisma.$queryRaw<(Omit<StatsGame, "gameCreation"> & { gameCreation: bigint })[]>`
		SELECT
			m."matchId",
			m."queueId",
			m."gameCreation",
			m."gameDuration",
			COALESCE((
				SELECT jsonb_agg(jsonb_build_object(
					'puuid', x->'puuid',
					'teamId', x->'teamId',
					'win', x->'win',
					'teamPosition', COALESCE(NULLIF(x->'teamPosition', 'null'::jsonb), '""'::jsonb),
					'championName', x->'championName',
					'kills', x->'kills',
					'deaths', x->'deaths',
					'assists', x->'assists',
					'riotIdGameName', COALESCE(NULLIF(x->'riotIdGameName', 'null'::jsonb), '""'::jsonb),
					'riotIdTagline', COALESCE(NULLIF(x->'riotIdTagline', 'null'::jsonb), '""'::jsonb),
					'profileIcon', x->'profileIcon'
				))
				FROM jsonb_array_elements(m.data->'info'->'participants') AS x
			), '[]'::jsonb) AS participants,
			COALESCE((
				SELECT jsonb_agg(jsonb_build_object(
					'teamId', t->'teamId',
					'firstBlood', COALESCE((t->'objectives'->'champion'->>'first')::boolean, false),
					'firstDragon', COALESCE((t->'objectives'->'dragon'->>'first')::boolean, false),
					'firstTower', COALESCE((t->'objectives'->'tower'->>'first')::boolean, false)
				))
				FROM jsonb_array_elements(COALESCE(m.data->'info'->'teams', '[]'::jsonb)) AS t
			), '[]'::jsonb) AS teams
		FROM "Match" m
		WHERE m.data->'metadata'->'participants' @> ${JSON.stringify(puuid)}::jsonb
			AND m."queueId" = ANY(${QUEUE_IDS[queue]}::int[])
			AND m."gameDuration" >= ${REMAKE_SECONDS}
			AND m."gameCreation" >= ${BigInt(since.getTime())}
		ORDER BY m."gameCreation" DESC
	`;
	return rows.map((r) => ({ ...r, gameCreation: Number(r.gameCreation) }));
}
