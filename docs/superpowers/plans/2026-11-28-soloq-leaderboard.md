# SoloQ Leaderboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Solo/Duo ladder (Challenger → Grandmaster → Master) for EUW and EUNE on `/leaderboard/[server]` (eune | euw), paged by 50, and a top-5 ladder card on the home page in place of Free Rotation.

**Architecture:** The ladder order lives in a per-process 15-minute cache filled from Riot league-v4 on demand; only Riot IDs are stored, in a small `LadderName` table filled by a cron. One public API route serves pages of rows joined with stored names and icons.

**Tech Stack:** Next 16 App Router, TypeScript, Prisma (Postgres), Zod, TanStack Query, Vitest, Tailwind.

**Spec:** `docs/superpowers/specs/2026-11-28-soloq-leaderboard-design.md`

## Global Constraints

- Ladder cache TTL 15 minutes, per process; concurrent callers share one in-flight fetch; 3 league calls per platform per refresh.
- Order: CHALLENGER, GRANDMASTER, MASTER; inside a tier `leaguePoints` desc, then `wins` desc, then `puuid` asc; position = index + 1.
- Name cron: 40 account-v1 lookups per run in total, interleaved across `PLATFORM_LIST`, top-down; refresh `LadderName` rows older than 7 days with leftover budget; skip failed/404 lookups; stop on a Riot 429; prune `LadderName` rows on neither ladder.
- Riot ID source: `Account` with non-empty `gameName`, else `LadderName`, else none (placeholder, no link). Ladder players are never written to `Account` or `Summoner`.
- API `count` ≤ 50; per-IP `rateLimited(req, "ladder")`; 400 on a bad platform/start/count; 503 when no ladder is cached and Riot fails.
- The builder writes `prisma/migrations/20261128120000_add_ladder_name/migration.sql` and never applies it; the owner runs `migrate deploy`.
- pnpm only; very few comments; Zod schemas with inferred types in `src/lib/validators/`; rem sizing; works at 375px. Verification makes at most one ladder load per platform (6 league calls) and no name-cron run against prod.

## Review Focus

- A league call fails while a cached ladder exists: the stale ladder is served, not an error → Task 1 test `serves the stale ladder when a refresh fails`.
- A player on the ladder twice is impossible, but the same puuid appearing in two tier responses during a promotion must not produce two rows → Task 1 test `keeps one row per puuid, in the higher tier`.
- `start` beyond the ladder end returns an empty page with the right `total`, not an error → Task 3 test `returns an empty page past the end`.
- An `Account` row with `gameName: ""` counts as unnamed and falls back to `LadderName` → Task 2 test `treats an empty Account name as unnamed`.
- "Load more" after the ladder refreshed between pages shows no duplicate player → Task 4 dedupes by puuid (`mergeLadderPages` test).

---

### Task 1: Ladder order and cache

**Files:**
- Create: `src/lib/ladder/order.ts`, `src/lib/ladder/ladder.ts`
- Modify: `src/lib/riot/apex.ts` (accept `"master"`, return `{ entries: { puuid: string; leaguePoints: number; wins: number; losses: number }[] }`)
- Test: `src/lib/ladder/order.test.ts`, `src/lib/ladder/ladder.test.ts`

**Interfaces:**
- Produces:
  - `type LadderTier = "CHALLENGER" | "GRANDMASTER" | "MASTER"`
  - `interface LadderEntry { position: number; puuid: string; tier: LadderTier; leaguePoints: number; wins: number; losses: number }`
  - `buildLadder(leagues: Record<LadderTier, { puuid: string; leaguePoints: number; wins: number; losses: number }[]>): LadderEntry[]` (in `order.ts`)
  - `ladder(platform: Platform): Promise<{ entries: LadderEntry[]; updatedAt: number }>` (in `ladder.ts`), plus `resetLadderCache(): void` for tests. Fetch is injectable for tests: `ladder(platform, fetchLeague = getApexLeague, now = Date.now)`.

- [ ] **Step 1: Write failing tests**
  - `order.test.ts`: `orders tiers then LP desc, wins desc, puuid` (a Challenger at 900 LP before a Grandmaster at 1200 LP; equal LP sorted by wins; positions 1..n); `keeps one row per puuid, in the higher tier` (same puuid in CHALLENGER and GRANDMASTER → one CHALLENGER row).
  - `ladder.test.ts` with a fake `fetchLeague` counting calls and a fake clock: `fetches the three leagues once for concurrent callers` (two parallel calls → 3 fetches); `refetches after 15 minutes` (`now` + 15 min + 1 → 6 fetches); `serves the stale ladder when a refresh fails` (second fetch throws → same entries returned); `throws when nothing is cached and Riot fails`.
- [ ] **Step 2:** `pnpm vitest run src/lib/ladder` — Expected: FAIL, modules missing.
- [ ] **Step 3: Implement** `buildLadder`, `ladder`, and widen `getApexLeague` (tier union `"grandmaster" | "challenger" | "master"`, entry type above; existing callers keep compiling).
- [ ] **Step 4:** `pnpm vitest run src/lib/ladder` and `pnpm tsc --noEmit` — PASS, no errors.
- [ ] **Step 5: Commit** `git add src/lib/ladder src/lib/riot/apex.ts && git commit -m "feat(ladder): in-memory Solo/Duo ladder from the apex leagues"`

### Task 2: LadderName table, Riot ID resolution and name cron

**Files:**
- Modify: `prisma/schema.prisma` (model `LadderName { puuid String @id; gameName String; tagLine String; updatedAt DateTime @updatedAt }`)
- Create: `prisma/migrations/20261128120000_add_ladder_name/migration.sql` (written by hand to match the model; not applied), `src/lib/ladder/names.ts`, `src/lib/ladder/fill.ts`, `src/app/api/cron/ladder-names/route.ts`
- Modify: `src/lib/riot/account.ts` (add `getAccountByPuuid(puuid: string): Promise<Account>` via `${EUROPE_URL}/riot/account/v1/accounts/by-puuid/{puuid}`)
- Test: `src/lib/ladder/names.test.ts`, `src/lib/ladder/fill.test.ts`

**Interfaces:**
- Consumes: Task 1 `ladder`, `LadderEntry`.
- Produces:
  - `pickName(account: { gameName: string; tagLine: string } | null, stored: { gameName: string; tagLine: string } | null): { gameName: string; tagLine: string } | null` (in `names.ts`)
  - `planLookups(ladders: LadderEntry[][], named: Set<string>, stale: string[], budget = 40): string[]` (in `fill.ts`) — unnamed puuids interleaved by position across ladders, then stale ones, capped at `budget`.
  - `fillLadderNames(): Promise<{ looked: number; saved: number; pruned: number }>` (in `fill.ts`, DB + Riot).

- [ ] **Step 1: Write failing tests**
  - `names.test.ts`: `prefers the Account name`; `treats an empty Account name as unnamed` (`gameName: ""` → stored name); `gives null without any name`.
  - `fill.test.ts`: `interleaves platforms top-down` (`[[a1,a2],[b1,b2]]` → `[a1,b1,a2,b2]`); `skips named players and caps at the budget`; `adds stale names after the unnamed ones`.
- [ ] **Step 2:** `pnpm vitest run src/lib/ladder` — Expected: FAIL.
- [ ] **Step 3: Implement** `pickName`, `planLookups`, `getAccountByPuuid`, `fillLadderNames` (reads both ladders; `named` = puuids with an `Account` row with non-empty `gameName` or a `LadderName` row; `stale` = `LadderName` rows with `updatedAt` older than 7 days; looks up sequentially, upserts `LadderName`; on `RiotApiError` 404 skip, on 429 stop; finally `deleteMany` `LadderName` where puuid not in either ladder), the schema model, the migration SQL, and the cron route (`isAuthorizedCronRequest`, returns the counts, 500 with a logged error).
- [ ] **Step 4:** `pnpm vitest run src/lib/ladder`, `pnpm prisma generate`, `pnpm tsc --noEmit` — PASS, no errors. Do not run `prisma migrate`.
- [ ] **Step 5: Commit** `git add prisma/schema.prisma prisma/migrations/20261128120000_add_ladder_name src/lib/ladder src/lib/riot/account.ts src/app/api/cron/ladder-names && git commit -m "feat(ladder): LadderName table and name-filling cron"`

### Task 3: Ladder API

**Files:**
- Create: `src/lib/validators/ladder.ts`, `src/lib/ladder/page.ts`, `src/app/api/ladder/route.ts`
- Test: `src/lib/ladder/page.test.ts`

**Interfaces:**
- Consumes: Task 1 `ladder`; Task 2 `pickName`.
- Produces:
  - `ladderRowSchema` = `{ position, puuid, tier, leaguePoints, wins, losses, winRate, gameName: string | null, tagLine: string | null, profileIconId: number | null }`; `ladderPageSchema` = `{ rows: LadderRow[], total: number, updatedAt: number }`; inferred types `LadderRow`, `LadderPage`.
  - `slicePage(entries: LadderEntry[], start: number, count: number): LadderEntry[]` (in `page.ts`); `ladderPage(platform, start, count): Promise<LadderPage>` joins `Account`, `LadderName`, `Summoner` for the slice's puuids in three `findMany` calls.
  - `GET /api/ladder?platform=&start=&count=`.

- [ ] **Step 1: Write failing tests** in `page.test.ts`: `slices a page`; `returns an empty page past the end`; `rounds the win rate` (exported `winRate(wins, losses)`; 0 games → 0).
- [ ] **Step 2:** `pnpm vitest run src/lib/ladder/page.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** the validator, `slicePage`, `winRate`, `ladderPage`, and the route (400 / 429 / 503 / 500 per Global Constraints).
- [ ] **Step 4:** tests PASS; `pnpm tsc --noEmit` clean; one smoke call `curl -s "http://localhost:3000/api/ladder?platform=euw&count=5"` returns 5 rows (names may be null before the cron) and `curl -s -o /dev/null -w "%{http_code}" "http://localhost:3000/api/ladder?platform=kr"` → `400`.
- [ ] **Step 5: Commit** `git add src/lib/validators/ladder.ts src/lib/ladder/page.ts src/lib/ladder/page.test.ts src/app/api/ladder && git commit -m "feat(ladder): ladder page API"`

### Task 4: Leaderboard page and home card

**Files:**
- Create: `src/hooks/useLadder.ts`, `src/app/(site)/leaderboard/page.tsx` (redirect to `/leaderboard/${DEFAULT_PLATFORM}`), `src/app/(site)/leaderboard/[server]/page.tsx` (`notFound()` unless `isPlatform(server)`), `src/components/ladder/ladder-page.tsx`, `src/components/ladder/ladder-row.tsx`, `src/components/ladder/server-tabs.tsx`, `src/components/home/ladder-card.tsx`, `src/lib/ladder/merge.ts`
- Modify: `src/app/(site)/page.tsx` (ladder card replaces `<FreeRotation />`), `src/components/layout/navbar.tsx` (link "Leaderboard")
- Delete: `src/components/home/free-rotation.tsx`, `src/hooks/useRotation.ts`, `src/app/api/rotation/route.ts`, `src/lib/home/rotation.ts`, `src/lib/home/rotation.test.ts`, `src/lib/validators/rotation.ts`, `src/lib/riot/rotation.ts` (each only after `grep` shows no other user)
- Test: `src/lib/ladder/merge.test.ts`

**Interfaces:**
- Consumes: Task 3 schemas and route; `readPlatformPreference`/`subscribePlatformPreference`; `RankEmblem`, `getSummonerIcon`, `toSummonerSlug`.
- Produces: `useLadderPages(platform)` (infinite query, key `["ladder", platform]`, 50 per page, `getNextPageParam` from `total`); `useLadderTop(platform, count = 5)` (key `["ladder-top", platform]`); `mergeLadderPages(pages: LadderRow[][]): LadderRow[]` (dedupe by puuid, first wins); `ServerTabs({ value, onChange?, hrefFor? })` (links when `hrefFor` is given — the page; buttons with `onChange` — the home card); `LadderRow({ row, version, compact? })`.

- [ ] **Step 1: Write failing test** `merge.test.ts`: `drops a player repeated on the next page`.
- [ ] **Step 2:** `pnpm vitest run src/lib/ladder/merge.test.ts` — FAIL.
- [ ] **Step 3: Implement** `mergeLadderPages`, the hooks, `ServerTabs` (EUW/EUNE tabs with flags, active tab highlighted, as in the owner's screenshot), `LadderRow` (rank, icon or default, name + `#tag` underneath or the placeholder "Name loading…" without a link, tier emblem, LP, win-rate chip; W/L under the name below `sm`), the leaderboard page (tabs linking to `/leaderboard/eune` and `/leaderboard/euw`, "Updated N min ago", rows, tier label where `tier` changes, "Load more" until `total`), the home card (tabs switching in place, top 5 with the compact row, "Full leaderboard →" to `/leaderboard/<selected>`), the navbar link to `/leaderboard`, and delete Free Rotation's files.
- [ ] **Step 4:** `pnpm tsc --noEmit`, `pnpm vitest run` (whole suite), `pnpm eslint src/components/ladder src/components/home src/hooks/useLadder.ts "src/app/(site)"` — clean. Browser check once at desktop and 375px: home card, `/leaderboard` redirecting to `/leaderboard/eune`, one "Load more", the EUW tab, and `/leaderboard/kr` → 404.
- [ ] **Step 5: Commit** `git add -A src/hooks/useLadder.ts "src/app/(site)/leaderboard" src/components/ladder src/components/home src/lib/ladder/merge.ts src/lib/ladder/merge.test.ts "src/app/(site)/page.tsx" src/components/layout/navbar.tsx src/hooks/useRotation.ts src/app/api/rotation src/lib/home/rotation.ts src/lib/home/rotation.test.ts src/lib/validators/rotation.ts src/lib/riot/rotation.ts && git commit -m "feat(ladder): leaderboard page and home card; remove Free Rotation"`
