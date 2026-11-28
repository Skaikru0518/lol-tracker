# Summon.gg SoloQ leaderboard — design

A public ranked Solo/Duo ladder for EUW and EUNE: Challenger first, then Grandmaster, then Master, 50 players at a time, plus a top-5 ladder card on the home page in place of Free Rotation.

## Why

The owner wants a dpm.lol-style SoloQ leaderboard on the site. dpm.lol's own endpoint is behind Cloudflare bot protection and is an undocumented third-party API, so the ladder is built from Riot's official league-v4 data instead.

## Goals

- **Leaderboard page** listing the Solo/Duo ladder of one platform (EUW or EUNE, switchable), ordered Challenger → Grandmaster → Master, each tier by LP descending.
- Opens with the top 50; "Load more" appends the next 50, crossing from one tier into the next without a break, until Master ends. A tier label appears where the ladder crosses into the next tier.
- Each row: ladder rank (1, 2, 3 …), profile icon, Riot ID, tier, LP, wins/losses and win rate; the row links to the player's profile.
- **Home page card** replacing Free Rotation: a server switch on top (EUW / EUNE tabs with flags, as in the owner's reference screenshot), then the top 5 rows — rank, icon, name with `#tag` underneath, tier emblem, LP, win-rate chip — and a "Full leaderboard →" link.
- Page views make **no more than 3 Riot calls per platform per 15 minutes**, however many visitors there are.
- **Minimal database footprint** (owner's request): only Riot IDs are stored.

## Non-goals

- Flex, Diamond and below, other platforms (the reference screenshot shows KR/NA; the site only serves EUW and EUNE), pro/streamer flags, LP history or rank-change arrows, champion pools per player, search inside the ladder.

## Anti-goals

- Per-visit Riot calls beyond the bounded league refresh; dev and prod share one personal key (95 calls / 2 min).
- Storing the ladder order in Postgres: rewriting several thousand rows every 15 minutes would add about a million row writes a day.
- Using dpm.lol or any third-party data.

## Constraints

- Riot league-v4: `/lol/league/v4/{challenger|grandmaster|master}leagues/by-queue/RANKED_SOLO_5x5` per platform. Entries carry `puuid`, `leaguePoints`, `wins`, `losses`, no Riot ID. `getApexLeague` in `src/lib/riot/apex.ts` covers challenger and grandmaster; master needs adding.
- Riot IDs come from account-v1 by puuid (one call per player, regional `europe` host — shared with match-v5 and profile lookups, 95 calls / 2 min, enforced per process). Known players already sit in `Account` (`ranked/batch` creates rows with `gameName: ""`, which count as unnamed); icons sit in `Summoner.profileIconId` for players ever loaded on the site.
- `Account` rows with a non-empty `gameName` are processed by the ranked cron (LP history) and the achievement cron, so ladder players must not be added to `Account`.
- One web pod runs today; in-memory caches are per process.
- Prisma schema change needs a migration. The builder writes the migration file; **the owner applies migrations**, never the builder.
- Next 16 App Router, Zod schemas with inferred types in `src/lib/validators/`, logic in `src/lib/` with unit tests, small components in separate files, very few comments, rem sizing, mobile-friendly (375px), pnpm only.
- Cron routes use `isAuthorizedCronRequest`; schedules live outside the repo and the owner adds them.

## Approaches

- **A — cron snapshot in Postgres.** A cron stores the whole ladder every 15 minutes. Chosen first, then replaced: the owner asked for the smallest database footprint, and the ladder rewrite is the bulk of it.
- **B — fetch on page open, cached.** League data on demand; the first visitor after expiry would also fetch up to 50 names, spending half the shared budget.
- **A′ — ladder in memory, names in Postgres (chosen).** The ladder order lives in a 15-minute in-memory cache filled on demand (3 league calls per platform, concurrent requests share one fetch); a cron only fills Riot IDs into a small table. Visitors never trigger name lookups, and the database holds only names.

## Design

### Ladder (in memory)

- `ladder(platform)`: returns the ordered ladder from a per-process cache younger than 15 minutes; otherwise fetches the three leagues, builds the order, caches it. Concurrent callers share the in-flight fetch (pattern: `apexCutoffs` in `src/lib/summoner/profile/apex-cutoffs-store.ts`).
- Order: Challenger, Grandmaster, Master; inside a tier `leaguePoints` desc, then `wins` desc, then `puuid`. Position = index + 1.
- If a league call fails, the previous cached ladder is served (stale) and the next request retries; with no cache at all, the API answers 503.

### Names (Postgres)

- New table `LadderName`: `puuid` (primary key), `gameName`, `tagLine`, `updatedAt`. About one row per ladder player (≈10,000 rows, 1–2 MB with the index).
- A row's Riot ID: the `Account` row when its `gameName` is non-empty, else `LadderName`, else none (placeholder name, no link).
- Icons: `Summoner.profileIconId` when present, else the default icon. No summoner-v4 calls.

### Name cron

- `GET /api/cron/ladder-names` (cron-authorised), every 5 minutes (owner's choice after seeing the real ladder size: about 21,700 players).
- Reads both platforms' ladders via `ladder(platform)`, walks them from position 1 interleaved, and fetches account-v1 for players without a Riot ID, **40 lookups per run in total**; upserts `LadderName`. With budget left, it re-fetches `LadderName` rows older than 7 days. A failed or 404 lookup is skipped; a Riot 429 stops the run.
- Prunes `LadderName` rows whose puuid is on neither ladder.
- Fill pace at 40 per 5 minutes: Challenger and Grandmaster of both platforms (about 2,000 players) in about 4 hours, every name in about 2 days.

### API

- `GET /api/ladder?platform=euw&start=0&count=50` → `{ rows, total, updatedAt }`; `count` at most 50; rows joined with Riot IDs and icons from Postgres. Per-IP rate limit like the other public routes; 400 on a bad platform, start or count.

### Pages

- `/leaderboard/[server]` (`eune` | `euw`) in `src/app/(site)/leaderboard/[server]/` (owner's request); any other server value → 404. `/leaderboard` redirects to `/leaderboard/eune` (`DEFAULT_PLATFORM`) and is the navbar link. The server tabs on the page are links to the two URLs. The page shows "Updated N min ago", rows, "Load more" until `total`; rows never duplicate when the ladder refreshes between pages (dedupe by puuid).
- Home page: the ladder card takes Free Rotation's slot in `src/app/(site)/page.tsx`, fetching `count=5`; its tabs switch in place and "Full leaderboard →" links to `/leaderboard/<selected server>`. Free Rotation becomes unused and is deleted with its hook, API route, lib and validator (builder's call: dead code).
- Mobile: rank, icon, name, LP stay; W/L and win rate move under the name below `sm`.

## Left to the builder

- File names under `src/lib/ladder/`, component names, placeholder text, the flag images or emoji for the server tabs.
- Infinite query or plain paging for "Load more".
