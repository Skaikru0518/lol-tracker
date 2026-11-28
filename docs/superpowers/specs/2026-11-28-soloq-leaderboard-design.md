# Summon.gg SoloQ leaderboard — design

A public ranked Solo/Duo ladder for EUW and EUNE: Challenger first, then Grandmaster, then Master, 50 players at a time.

## Why

The owner wants a dpm.lol-style SoloQ leaderboard on the site. dpm.lol's own endpoint is behind Cloudflare bot protection and is an undocumented third-party API, so the ladder is built from Riot's official league-v4 data instead.

## Goals

- A page listing the Solo/Duo ladder of one platform (EUW or EUNE, switchable), ordered Challenger → Grandmaster → Master, each tier by LP descending.
- Opens with the top 50; "Load more" appends the next 50, crossing from one tier into the next without a break, until Master ends.
- Each row: ladder rank (1, 2, 3 …), profile icon, Riot ID, tier, LP, wins/losses and win rate; the row links to the player's profile.
- Page views make **no Riot API calls**; the data is refreshed in the background.

## Non-goals

- Flex, Diamond and below, other platforms, pro/streamer flags (dpm's `isPro`), LP history or rank-change arrows, champion pools per player.
- Search inside the ladder.

## Anti-goals

- Per-visit Riot calls: dev and prod share one personal key (95 calls / 2 min); a visitor burst must never spend it.
- Using dpm.lol (or any third-party) data.

## Constraints

- Riot league-v4: `/lol/league/v4/{challenger|grandmaster|master}leagues/by-queue/RANKED_SOLO_5x5` per platform. Entries carry `puuid`, `leaguePoints`, `wins`, `losses` but no Riot ID. Existing helper `getApexLeague` in `src/lib/riot/apex.ts` covers challenger and grandmaster; master needs adding.
- Riot IDs come from account-v1 by puuid (one call per player, regional `europe` host — the same host match-v5 and profile lookups use, limit 95 calls / 2 min, enforced per process). Known players already sit in `Account` (`puuid`, `gameName`, `tagLine`; `ranked/batch` creates rows with `gameName: ""`, which count as unnamed); profile icons sit in `Summoner.profileIconId` when the player was ever loaded.
- `Account` rows with a non-empty `gameName` are processed by the ranked cron (`src/app/api/cron/ranked/route.ts`, LP history) and the achievement cron. Ladder players must not be added there: thousands of strangers would slow the ranked refresh for real users and start collecting their LP history.
- Ladder sizes per platform: Challenger 300 (EUW) / 200 (EUNE), Grandmaster 700 / 500, Master several thousand. Too big for an `AppSettings` JSON value; a table is needed.
- Prisma schema change needs a migration. The builder writes the migration file; **the owner applies migrations** (`migrate deploy` on prod), never the builder.
- Next 16 App Router, Zod schemas with inferred types in `src/lib/validators/`, logic in `src/lib/` with unit tests, small components in separate files, very few comments, rem sizing, mobile-friendly (375px), pnpm only.
- Cron routes are authorised with `isAuthorizedCronRequest` (`src/lib/server/cron-auth.ts`) and scheduled outside the repo (like the other crons); the owner adds the schedule.

## Approaches

- **A — cron snapshot (chosen).** A cron fetches the three leagues per platform every 15 minutes, stores the ladder, and fills missing Riot IDs top-down within a per-run budget. The page reads only the database.
- **B — fetch on page open, cached.** No cron; the first visitor after the cache expires triggers the league call and up to 50 account calls for the visible page. Simpler, but a cold page spends half the 2-minute budget and stalls other Riot work.
- **C — on-demand ladder, background names.** Like B for the ladder, names filled asynchronously; placeholder names on first visits.

The owner picked **A**: visitors never spend the shared key, and it follows the existing cron pattern. The owner then extended the scope from Challenger only to Challenger → Grandmaster → Master, paged by 50.

## Design

### Data

- New table `LadderEntry`: `platform` (eune | euw), `position` (1-based ladder rank), `puuid`, `tier` (CHALLENGER | GRANDMASTER | MASTER), `leaguePoints`, `wins`, `losses`, `updatedAt`. Primary key `(platform, position)`.
- New table `LadderName`: `puuid` (primary key), `gameName`, `tagLine`, `updatedAt` — Riot IDs fetched for the ladder, kept across refreshes. It is separate from `Account` so the ranked and achievement crons never pick ladder players up (builder's call).
- A row's Riot ID: the `Account` row when its `gameName` is non-empty, else `LadderName`, else none.
- Icons: `Summoner.profileIconId` when the player was ever loaded on the site, else the default icon. No summoner-v4 calls for the ladder (builder's call: another per-player call, and storing `Summoner` rows would put strangers into search suggestions).
- A refresh replaces a platform's rows in one transaction (delete the platform's rows, insert the new order), so a page never sees half a ladder.
- Order: tiers Challenger, Grandmaster, Master; inside a tier `leaguePoints` desc, then `wins` desc, then `puuid` for a stable order.

### Refresh cron

- `GET /api/cron/ladder` (cron-authorised), scheduled every 15 minutes.
- Per platform: 3 league calls → build the order → store it.
- Name fill: walk both platforms' ladders from position 1 (interleaved, so both fill at the same pace) and pick puuids without a Riot ID (see Data), up to **40 lookups per run in total** (builder's call: about 40% of the shared `europe` 2-minute budget once every 15 minutes, leaving room for match loading). Fetch account-v1 by puuid and upsert `LadderName`. A failed or 404 lookup is skipped for that run; on a Riot 429 the fill stops for that run.
- Fill pace at 40 per run: Challenger and Grandmaster of both platforms (about 1,700 players) in roughly 11 hours, Master over the following days; afterwards only newcomers and refreshes. Rows without a Riot ID show the placeholder until then.
- If a league call fails, that platform keeps its previous ladder (no partial replace); the response reports per-platform results.

### API and page

- `GET /api/ladder?platform=euw&start=0` → 50 rows from `start`, joined with `Account` (Riot ID) and `Summoner` (icon), plus `total` and `updatedAt`. Rows without an `Account` show a placeholder name and do not link. Per-IP rate limit like the other public routes; 400 on a bad platform or start.
- Page `/leaderboard` in `src/app/(site)/leaderboard/`, linked from the navbar. Platform switch (EUW / EUNE, default from the existing platform preference), "Updated N min ago", the rows, "Load more" until `total` is reached. A tier label appears where the ladder crosses into the next tier.
- Mobile: rank, icon, name, LP stay; W/L and win rate move under the name below `sm`.
- Riot IDs in `LadderName` can go stale after a name change; the fill also re-fetches the oldest `LadderName` rows (older than 7 days) when the per-run budget has room left (builder's call).

## Left to the builder

- Exact file names under `src/lib/ladder/`, component names, and the placeholder text.
- Whether "Load more" uses an infinite query or plain paging, as long as rows never duplicate when the ladder refreshes between pages (dedupe by puuid).
