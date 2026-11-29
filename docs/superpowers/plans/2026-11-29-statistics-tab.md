# Statistics Tab Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A new profile tab "Statistics NEW" showing Playstyle, Teammates, Patterns (and a flag-hidden Rank check) computed from every stored game of the season.

**Architecture:** Pure, unit-tested aggregation functions in `src/lib/statistics/` take a projected list of the player's stored games plus their cached performance scores. One route `/api/statistics` loads the window with a single SQL query (GIN-indexed `@>` lookup), scores from `MatchPerformance`, assembles a Zod-validated payload and caches it in memory. Client components render the mockup.

**Tech Stack:** Next.js 16 App Router, Prisma 7 (`$queryRaw`), TanStack Query, Zod, Vitest, Tailwind.

**Spec:** `docs/superpowers/specs/2026-11-29-statistics-tab-design.md` · mockup `.superpowers/brainstorm/205-1795976895/content/statistics-v8.html` (layout, copy, colours).

## Global Constraints

- pnpm only. Never run prettier on project files.
- No migration: the GIN index `"Match_metadata_participants_idx"` on `(data->'metadata'->'participants') jsonb_path_ops` already exists; the lookup must use exactly `data->'metadata'->'participants' @> ${JSON.stringify(puuid)}::jsonb`.
- No Riot API calls anywhere in this feature.
- Scores keep the existing scale: average game ≈ 65 ("65 = average").
- Rank check renders only when `SHOW_SKILL_ESTIMATES` (`src/lib/shared/features.ts`, currently `false`) is true, and only for queue `solo`/`flex`/`premade` (Ranked 5s) with a stored ranked entry.
- Remakes (`gameDuration < REMAKE_SECONDS` = 300) excluded everywhere.
- Window: current season only (`currentSeason().start`); `Last 50` / `Last 20` slice the newest games of that season after the queue filter.
- Zod schemas with inferred types; minimal comments; English UI copy; rem sizing; works at 375 px; links to other profiles/matches use `prefetch={false}`.
- Tests are colocated `*.test.ts` next to the module (project convention), run with `pnpm test <path>`.

## Review Focus

1. A player with zero stored games in the window → payload with `playstyle: null`, `patterns: null`, empty teammates; the page shows empty states, no crash. (Task 6 test)
2. Participants with empty `teamPosition` or a game where the player is missing → ignored by `mainRole`/patterns, never counted as a role. (Task 1 test)
3. Some games without a score (normals under `All`, missing baseline) → Playstyle counts only scored games and reports `scoredGames < roleGames`. (Task 2 test)
4. Master+ players in Rank check → divisions measured in LP (100 LP = one division), landing/readiness still sensible. (Task 5 test)
5. Older matches whose `teams[].objectives` are missing or null → Side counts them as "not first", no crash. (Task 4 test)

---

### Task 1: Payload schema and window helpers

**Files:**
- Create: `src/lib/validators/statistics.ts`
- Create: `src/lib/statistics/window.ts`
- Test: `src/lib/statistics/window.test.ts`

**Interfaces:**
- Produces (`window.ts`):
  - `StatsParticipant` = `DuoParticipant` (re-export the type from `src/lib/duo/partners.ts`).
  - `interface StatsTeam { teamId: number; firstBlood: boolean; firstDragon: boolean; firstTower: boolean }`
  - `interface StatsGame { matchId: string; queueId: number; gameCreation: number; gameDuration: number; participants: StatsParticipant[]; teams: StatsTeam[] }` — newest first; structurally a `DuoGame`.
  - `type StatsQueue = "solo" | "flex" | "premade" | "all"`, `type StatsRange = "season" | "50" | "20"`, `STATS_QUEUES`, `STATS_RANGES` arrays, `parseStatsQueue(v: string | null): StatsQueue | null` (null input → `"solo"`), `parseStatsRange(v: string | null): StatsRange | null` (null → `"season"`).
  - `applyRange(games: StatsGame[], range: StatsRange): StatsGame[]`
  - `playerOf(game: StatsGame, puuid: string): StatsParticipant | undefined`
  - `mainRole(games: StatsGame[], puuid: string): Role | null` — most frequent `asRole(teamPosition)`; ties → the role of the newest game among the tied.
  - `percent(part: number, whole: number): number` — rounded %, 0 when `whole` is 0.
  - `coverage(analysed: number, entry: { wins: number; losses: number } | null, queue: StatsQueue, range: StatsRange): Coverage`
- Produces (`validators/statistics.ts`): `statisticsSchema` and `type StatisticsPayload = z.infer<...>` with this shape (sub-schemas exported for components):
  - `coverage: { analysed: number; total: number | null; range: StatsRange }`
  - `playstyle: { role: Role; roleGames: number; scoredGames: number; categories: { id: CategoryId; score: number }[]; strengths: Fact[]; weaknesses: Fact[] } | null` with `Fact = { category: CategoryId; metric: MetricId; value: number; percentile: number }`
  - `teammates: { winRate: number; best: DuoPartnerPayload[]; tough: DuoPartnerPayload[] }` (reuse `duoPartnerSchema`)
  - `patterns: { games: number; roles: { role: Role; games: number; winRate: number; avgScore: number | null; champions: string[] }[]; mainRole: Role | null; offRole: { mainWinRate: number; offWinRate: number; offGames: number } | null; length: { buckets: { id: "lt20" | "20-25" | "25-30" | "30-35" | "35+"; games: number; winRate: number }[]; averageMinutes: number }; tilt: { overallWinRate: number; rows: { id: "w2" | "w1" | "l1" | "l2" | "l3"; games: number; winRate: number }[] }; sides: { blue: Side; red: Side } } | null` with `Side = { games: number; winRate: number; firstBlood: number; firstDragon: number; firstTower: number; kda: number }`
  - `rank?: { current: Level; games: { matchId: string; gameCreation: number; win: boolean; championName: string; kills: number; deaths: number; assists: number; level: Level }[]; landing: { above: number; at: number; below: number }; winsVsLosses: { win: Level | null; loss: Level | null; gapDivisions: number | null }; readiness: { score: number | null; label: "falling" | "holding" | "climbing" | null }; champions: { championName: string; games: number; level: Level }[] }` with `Level = { absolute: number; tier: string; rank: string }`

- [ ] **Step 1: Write failing tests** in `window.test.ts`:
  - `applyRange keeps all for season and the newest 50/20 otherwise` — 60 games → lengths 60 / 50 / 20, first element unchanged.
  - `mainRole ignores empty and unknown positions` — positions `["", "BOTTOM", "BOTTOM", "MIDDLE", "Invalid"]` → `"BOTTOM"`; a game without the player is skipped; all empty → `null`.
  - `mainRole breaks ties by the newest game` — newest MIDDLE, then BOTTOM, MIDDLE, BOTTOM → `"MIDDLE"`.
  - `coverage uses ranked wins + losses only for solo/flex/premade season` — `(214, {wins:140,losses:128}, "solo", "season")` → `{ analysed: 214, total: 268, range: "season" }`; `"all"` → `total: null`; `range "50"` → `total: null`; `entry null` → `total: null`.
  - `parseStatsQueue/Range defaults and rejects` — `null → "solo"/"season"`, `"flex"/"premade"/"20"` pass, `"x"` → `null`.
- [ ] **Step 2:** `pnpm test src/lib/statistics/window.test.ts` → FAIL (module missing).
- [ ] **Step 3:** Implement `window.ts` and `validators/statistics.ts` per the interfaces.
- [ ] **Step 4:** `pnpm test src/lib/statistics/window.test.ts` → PASS.
- [ ] **Step 5:** Commit `feat(statistics): payload schema and window helpers`.

### Task 2: Playstyle

**Files:**
- Create: `src/lib/statistics/playstyle.ts`, `src/lib/statistics/facts.ts`
- Test: `src/lib/statistics/playstyle.test.ts`, `src/lib/statistics/facts.test.ts`

**Interfaces:**
- Consumes: `StatsGame`, `mainRole`, `playerOf` (Task 1); `PerformanceScore`, `CategoryScore` (`src/lib/performance/score.ts`); `CATEGORIES`, `CATEGORY_METRICS`.
- Produces:
  - `playstyle(games: StatsGame[], scores: Record<string, PerformanceScore>, puuid: string): StatisticsPayload["playstyle"]` — `scores` is keyed by matchId and already holds this player's score.
  - `factText(fact: Fact, role: Role): string` (UI copy; `facts.ts`).
  - `MIN_PLAYSTYLE_GAMES = 5`.

Rules: main role from the whole window; use main-role games that have a score; `null` if fewer than 5. Category score = rounded mean of `categories[].score`; `categories` sorted by score desc. Strengths = top 2 categories, weaknesses = bottom 2. For each, the fact's metric is the category metric with the highest (strength) / lowest (weakness) mean percentile across those games; `value` = mean value (2 decimals), `percentile` = rounded mean percentile. `roleGames` = main-role games, `scoredGames` = those with a score.

`factText` rules: share metrics (`damageShare`, `damageTakenShare`, `killParticipation`) as `"31% damage share"` (value × 100 if ≤ 1); per-minute metrics one decimal with the `METRIC_LABELS` unit (`"8.4 CS/min"`); diff metrics signed with "vs lane opponent" (`"−0.9 CS/min vs lane opponent"`); counts one decimal "/game" (`"0.4 dragons and barons/game"`); then `" · top X%"` when percentile ≥ 50 (X = 100 − percentile, min 1) else `" · bottom X%"` (X = percentile, min 1). Strength copy appends ` of {ROLE_LABELS[role]} players` after "top X%".

- [ ] **Step 1: Failing tests** (`playstyle.test.ts`):
  - `returns null below 5 scored main-role games`.
  - `averages category scores over scored main-role games only` — 6 BOTTOM games, 4 scored with teamfight 80/70/90/80 → teamfight 80; `roleGames 6`, `scoredGames 4`; off-role games ignored.
  - `picks top two strengths and bottom two weaknesses` — ids match expected order.
  - `fact uses the best metric for a strength and the worst for a weakness` — metric ids and rounded means asserted.
  (`facts.test.ts`): `formats share, per-minute, diff and count metrics` with the four example strings above; `top/bottom phrasing at percentile 78 → "top 22%", 35 → "bottom 35%", 100 → "top 1%"`.
- [ ] **Step 2:** run both → FAIL.
- [ ] **Step 3:** implement.
- [ ] **Step 4:** run both → PASS.
- [ ] **Step 5:** Commit `feat(statistics): playstyle aggregation`.

### Task 3: Teammates

**Files:**
- Create: `src/lib/statistics/teammates.ts`
- Test: `src/lib/statistics/teammates.test.ts`

**Interfaces:**
- Consumes: `duoPartners(games, puuid, limit)` from `src/lib/duo/partners.ts` (call with `Number.POSITIVE_INFINITY`), `StatsGame`, `percent`.
- Produces: `teammates(games: StatsGame[], puuid: string): StatisticsPayload["teammates"]` — `winRate` = player's WR in the window; `best` = partners sorted by winRate desc, then games desc, top 3; `tough` = partners with `winRate < winRate(player)`, sorted winRate asc, then games desc, top 2, never also in `best`.

- [ ] **Step 1: Failing tests:** `best is the top three by win rate together`; `tough only holds partners below the player's own win rate`; `a partner is never in both lists` (only 3 partners, all below → best 3, tough empty); `difference matches duoPartners` (same number as `duoPartners` for one partner).
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** run → PASS.
- [ ] **Step 5:** Commit `feat(statistics): teammates from the season window`.

### Task 4: Patterns

**Files:**
- Create: `src/lib/statistics/patterns.ts`
- Test: `src/lib/statistics/patterns.test.ts`

**Interfaces:**
- Consumes: Task 1 helpers; `PerformanceScore` map as in Task 2.
- Produces: `patterns(games: StatsGame[], scores: Record<string, PerformanceScore>, puuid: string): StatisticsPayload["patterns"]`, built from exported helpers `roleRows`, `lengthBuckets`, `tiltRows`, `sideStats` (same arguments, each returns its payload part). `MIN_PATTERN_GAMES = 10` → `null` below.

Rules:
- Roles: rows for roles with ≥ 5 games (sorted games desc); `avgScore` = rounded mean score of scored games in that role or `null`; `champions` = up to 3 champion names by games in that role. `offRole` = games with a known role not equal to the main role; `null` when 0.
- Length: minutes = `gameDuration / 60`; buckets `lt20` (<20), `20-25`, `25-30`, `30-35` (lower bound inclusive), `35+`; always all five buckets in order; `averageMinutes` rounded.
- Tilt: order oldest → newest; for each game after the first, the state is the streak ending at the previous game: 2+ wins `w2`, 1 win `w1`, 1 loss `l1`, 2 losses `l2`, 3+ losses `l3`. Rows always all five in that order. `overallWinRate` over the window.
- Sides: team 100 = blue, 200 = red; `firstBlood/Dragon/Tower` = % of that side's games where the player's team had it (missing team or field = false); `kda` = (Σkills + Σassists) / max(1, Σdeaths), 1 decimal.

- [ ] **Step 1: Failing tests:** `returns null below 10 games`; `roles hide roles under 5 games and list top champions`; `offRole compares main role with the rest`; `game length buckets by minutes with inclusive lower bounds` (1199 s → lt20, 1200 s → 20-25, 2100 s → 35+); `tilt reads the streak before each game` (sequence oldest→newest `W W L L L W` → w2 gets the 3rd game, l3 gets the 6th…assert each row's games/winRate); `sides treat missing objectives as not first` (a game with `teams: []` counts in games, 0 in first-*).
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** run → PASS.
- [ ] **Step 5:** Commit `feat(statistics): role, game length, tilt and side patterns`.

### Task 5: Rank check (flag-hidden)

**Files:**
- Create: `src/lib/statistics/rank-check.ts`
- Test: `src/lib/statistics/rank-check.test.ts`

**Interfaces:**
- Consumes: `baseRankAt`, `performanceRank` (`src/lib/performance/performance-rank.ts`), `toAbsoluteLp`, `fromAbsoluteLp`, `TIERS` (`src/lib/summoner/profile/lp-change.ts`), `LPSnapshot`, `ApexCutoff`, `MmrEstimate`.
- Produces: `rankCheck(input: RankCheckInput): NonNullable<StatisticsPayload["rank"]>` with
  `interface RankCheckInput { games: StatsGame[]; scores: Record<string, PerformanceScore>; puuid: string; current: { tier: string; rank: string; leaguePoints: number }; snapshots: LPSnapshot[]; cutoff: ApexCutoff | null; mmr: MmrEstimate | null; now: number }`, plus exported `readinessScore(parts: { divisions: number; mmrDivisions: number | null; recentWinRate: number; lpChange: number | null }): number`, `lpChange14d(snapshots: LPSnapshot[], now: number): number | null`, `MIN_READINESS_GAMES = 20`.

Rules:
- Per scored game: `base = baseRankAt(snapshots, gameCreation + gameDuration*1000, current, now)`; skip if null; `{tier, rank} = performanceRank(base, score, cutoff)`; `absolute = toAbsoluteLp(tier, rank, 0)`.
- Current level absolute: Master+ → `toAbsoluteLp(tier, rank, leaguePoints)`, else `toAbsoluteLp(tier, rank, 0)`. Level `{tier, rank}` via `fromAbsoluteLp(absolute, cutoff)`.
- Landing: diff = game − current; above if ≥ 100, below if ≤ −100, else at; percentages via `percent`.
- Wins vs losses: median absolute of wins / of losses (null if none); `gapDivisions = round((win − loss) / 100)`.
- Champions: champions with ≥ 5 levelled games, mean absolute, sorted by level desc.
- Readiness: `divisions` = (mean game absolute − current absolute) / 100; `mmrDivisions` = `(mmr.absolute − current absolute) / 100` or null; `recentWinRate` = WR of the newest 20 games; `lpChange` = `lpChange14d`. Each part to 0–100: `perf = clamp(50 + 25·divisions)`, `mmr = clamp(50 + 25·mmrDivisions)`, `wr = clamp((recentWinRate − 40)·5)`, `lp = clamp((lpChange + 150) / 3)`, `form = lp === null ? wr : (wr + lp) / 2`; score = round(mmr === null ? 0.75·perf + 0.25·form : 0.5·perf + 0.25·mmr + 0.25·form). Label: > 60 climbing, ≥ 40 holding, else falling. Fewer than 20 levelled games → `{ score: null, label: null }`.
- `lpChange14d`: newest snapshot absolute minus the absolute of the newest snapshot at or before `now − 14 days` (else the oldest snapshot); null with fewer than 2 snapshots.

- [ ] **Step 1: Failing tests:** `landing splits games above, at and below the current division` (current PLATINUM I; levels Emerald IV / Platinum I / Platinum III → 1/1/1 → 33/33/33); `apex current rank measures divisions in LP` (current MASTER 250 LP; a game levelled MASTER at 100 LP equivalent → at; GRANDMASTER level → above); `wins vs losses gap in divisions`; `readinessScore weights` — `{divisions:1, mmrDivisions:0.5, recentWinRate:55, lpChange:86}` → `round(0.5·75 + 0.25·62.5 + 0.25·((75+78.67)/2))` = 72; without MMR `{divisions:0, mmrDivisions:null, recentWinRate:50, lpChange:null}` → 50; clamps at 0 and 100; `readiness is null under 20 games`; `lpChange14d picks the snapshot 14 days back`; `champions need 5 games`.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** run → PASS.
- [ ] **Step 5:** Commit `feat(statistics): rank check and climb readiness (hidden)`.

### Task 6: Server: query, scores, assembly, API, hook

**Files:**
- Create: `src/lib/statistics/query.ts`, `src/lib/statistics/scores.ts`, `src/lib/statistics/build.ts`, `src/app/api/statistics/route.ts`, `src/hooks/useStatistics.ts`
- Modify: `src/lib/summoner/profile/refresh-tick.ts:2` (add `"statistics"` to `REFRESHED_KEYS`)
- Test: `src/lib/statistics/build.test.ts`

**Interfaces:**
- Consumes: Tasks 1–5; `scoreAndCache` (`src/lib/performance/batch.ts`); `mmrEstimates` (`src/lib/summoner/profile/mmr.ts`); `platformOf`, `cachedApexCutoffs`; `rateLimited`, `withApiLog`; `currentSeason`; `RIFT_QUEUE_IDS`; `REMAKE_SECONDS`; `SHOW_SKILL_ESTIMATES`.
- Produces:
  - `loadStatsGames(puuid: string, queue: StatsQueue, since: Date): Promise<StatsGame[]>` (`query.ts`) — one `$queryRaw` modelled on `loadDuoWindow`: same participant projection plus `gameDuration`, plus `teams` projected from `data->'info'->'teams'` as `{teamId, firstBlood: objectives.champion.first, firstDragon: objectives.dragon.first, firstTower: objectives.tower.first}` with JSON nulls coalesced to false; queue ids `solo [420]`, `flex [440]`, `premade [710]`, `all RIFT_QUEUE_IDS`; `gameCreation >= since`; no LIMIT; newest first.
  - `playerScores(matchIds: string[], puuid: string): Promise<Record<string, PerformanceScore>>` (`scores.ts`) — read `MatchPerformance.data` for the ids, take `data[puuid]`; score the uncached ids with `scoreAndCache`; omit games without a score.
  - `assembleStatistics(input: { games: StatsGame[]; scores: Record<string, PerformanceScore>; puuid: string; queue: StatsQueue; range: StatsRange; entry: { wins: number; losses: number } | null; rank: Omit<RankCheckInput, "games" | "scores" | "puuid"> | null }): StatisticsPayload` (`build.ts`, pure) — applies `applyRange`, calls each aggregator, includes `rank` only when `input.rank` is non-null and `queue !== "all"`.
  - `buildStatistics(puuid: string, queue: StatsQueue, range: StatsRange): Promise<StatisticsPayload>` (`build.ts`) — loads games, the queue's `RankedEntry` (`RANKED_SOLO_5x5` / `RANKED_FLEX_SR` / `RANKED_PREMADE_5x5`), scores for the ranged window; when `SHOW_SKILL_ESTIMATES && queue !== "all" && entry`, also loads LPHistory snapshots for the queue since season start (as `LPSnapshot`), cutoff via `platformOf` + `cachedApexCutoffs`, and the queue's `mmrEstimates` entry. Cache: module `Map` keyed `${puuid}:${queue}:${range}:${newestMatchId}`, 5 min TTL, with a `shortcut:` comment (per-process; breaks when the app scales out).
  - `GET /api/statistics?puuid&queue&range` → 429 if `rateLimited(req, "statistics")`, 400 on missing puuid or invalid queue/range, 500 logged as `[api/statistics] failed:`, else `statisticsSchema`-shaped JSON. Wrapped in `withApiLog`.
  - `useStatistics(puuid: string, queue: StatsQueue, range: StatsRange)` — query key `["statistics", puuid, queue, range]`, parses with `statisticsSchema`, `staleTime` 5 min, `retry: retryUnlessNotFound` (pattern of `useDuo.ts`).

- [ ] **Step 1: Failing tests** (`build.test.ts`, pure `assembleStatistics` only): `empty window yields empty states` (games `[]` → `playstyle null`, `patterns null`, `teammates.best []`, `coverage.analysed 0`); `range slices before aggregating` (60 games, range "20" → `coverage.analysed 20`); `rank is omitted for all queue even with rank input`; `rank is present for solo, flex and premade with rank input`.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement all files above. **Step 4:** run → PASS; `pnpm typecheck` → no errors.
- [ ] **Step 5:** Smoke the API on the dev server against one known dev-DB puuid (one request; no Riot calls happen): `curl "http://localhost:3000/api/statistics?puuid=<puuid>&queue=solo"` → 200 JSON with `coverage.analysed > 0`. Note the response time in the ledger.
- [ ] **Step 6:** Commit `feat(statistics): api, scoring and cache`.

### Task 7: Tab, route and page shell with Playstyle and Teammates

**Files:**
- Modify: `src/components/ui/tabs-nav.tsx` (`TabItem` gets optional `badge?: string`, rendered after the label as `<sup className="ml-1 text-3xs font-bold text-primary">`), `src/components/summoner/shell/summoner-tabs.tsx` (insert `{ label: "Statistics", segment: "statistics", badge: "NEW" }` after Duo), `next.config.ts:9` (add `statistics` to the excluded segments)
- Create: `src/app/(site)/summoner/[name]/statistics/page.tsx` (same `Suspense` shape as the Duo page), `src/components/summoner/statistics/statistics-tab.tsx`, `statistics-toolbar.tsx`, `data-bar.tsx`, `playstyle-panel.tsx`, `radar-chart.tsx`, `category-bars.tsx`, `teammates-panel.tsx`
- Test: `src/lib/statistics/radar.test.ts` (+ `src/lib/statistics/radar.ts`)

**Interfaces:**
- Consumes: `useStatistics`, `useSummonerContext` (`puuid`, `basePath`, `version`), `factText`, `Panel`/`PanelHeader`/`PanelBody`, `EmptyState`, `Skeleton`, `Tooltip` (`src/components/ui/tooltip.tsx`), `getRoleIcon`, `getSummonerIcon`, `toSummonerSlug`, `CATEGORY_LABELS`, `ROLE_LABELS`.
- Produces: `radarPoints(scores: number[], radius: number): string` (`radar.ts`) — SVG polygon points for N values on 0–100, first axis straight up, clockwise.

UI rules (match mockup v8):
- Toolbar: two segmented controls, `Ranked Solo | Ranked Flex | Ranked 5s | All` and `This season | Last 50 | Last 20`; active `bg-primary/35 text-foreground` (same as the leaderboard switches); state in component (`useState`), defaults solo/season.
- Data bar: "Data" label; with `total`: "**{analysed}** of **{total}** ranked {solo|flex|5s} games this season analysed", progress bar, "{pct}% · the rest load as you play and update"; without: "{analysed} games analysed" (+ " (last 50/20)" for those ranges).
- Playstyle (full width): header "Playstyle" + role icon "{Role} main · {scoredGames} of {coverage.analysed} games · vs. other {Role} players · 65 = average"; radar (190 px, `radarPoints`), six bars sorted, colour ≥ 75 `bg-win`, ≤ 55 `bg-loss`, else `bg-primary`; ⓘ per label with the six spec texts in a `Tooltip`; Strengths/Work on as two small pill lists using `factText`. Grid `auto 1fr 1fr`, collapsing to one column on small screens. Empty state when `playstyle` is null.
- Teammates (full width, below): header "Teammates", right side "3+ games together this season · your WR {x}% · Open Duo →" (link `${basePath}/duo`); two columns Best with / Tough pairings, rows like `PlayedWithList` (icon, name #tag, "{games} games · {role}", WR, signed difference), linking to `/summoner/{slug}` with `prefetch={false}`; one column under `md`.

- [ ] **Step 1: Failing test** `radarPoints puts the first value straight up` — `radarPoints([100, 0, 0, 0, 0, 0], 80)` starts with `"0,-80"`; `[50×6]` → regular hexagon radius 40.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement `radar.ts` and all files above. **Step 4:** test → PASS; `pnpm typecheck` and `pnpm lint` clean.
- [ ] **Step 5:** Verify once in the browser pane (dev server, one profile): tab shows "Statistics NEW", Playstyle and Teammates render, 375 px has no horizontal scroll. One page load only.
- [ ] **Step 6:** Commit `feat(statistics): tab, page shell, playstyle and teammates`.

### Task 8: Patterns cards and flag-hidden Rank check UI

**Files:**
- Create: `src/components/summoner/statistics/pattern-card.tsx` (header with game count, headline, sub-line, children), `role-card.tsx`, `length-card.tsx`, `tilt-card.tsx`, `side-card.tsx`, `rank-check/landing-chart.tsx`, `rank-check/wins-losses-chart.tsx`, `rank-check/readiness-panel.tsx`, `rank-check/rank-check-section.tsx`
- Modify: `statistics-tab.tsx` (render Rank check only when `SHOW_SKILL_ESTIMATES && data.rank`, then the Patterns 2×2 grid)

**Interfaces:**
- Consumes: payload parts from Task 1; `RankEmblem`, `ChampionIcon`, `getRoleIcon`.

UI rules (mockup v8, inline SVG):
- Role card: headline main role + "{wr}% WR · avg score {s}"; rows with role icon, MAIN tag, "{g} games · score {s}", WR bar with 50% dashed line, WR %, champion icons; footer "{x}% on your main role vs {y}% when autofilled / off-role · {g} games" (hidden when `offRole` null).
- Length card: headline best bucket WR "in games {label}", sub-line worst bucket WR + "your average game: {m} min"; columns = games, line = WR, points green ≥ 50 / red < 50, dashed marker at average.
- Tilt card: headline "{diff}%" = WR of l2+l3 combined minus overall, "win rate after 2+ losses in a row"; sub-line "Take a break after the second loss" when diff ≤ −10; diverging bars around 50% with "{wr}% · {games}".
- Side card: headline better side + "+{d}% over {other} side"; split bar; mirrored rows First blood / First dragon / First tower / Your KDA.
- Buckets/rows with < 3 games drawn at 40% opacity. Patterns empty state when `patterns` null.
- Rank check: three panels as spec §3 (landing dot chart with match links `prefetch={false}`, wins/losses curves, readiness gauge with caption "Based on our data (MMR, rank, form)" and champion level rows). "Not enough games yet" when readiness score null.

- [ ] **Step 1:** Implement the components (logic is already tested in Tasks 4–5; components only map payload to markup).
- [ ] **Step 2:** `pnpm typecheck`, `pnpm lint`, `pnpm test` → all green.
- [ ] **Step 3:** Temporarily set `SHOW_SKILL_ESTIMATES = true` locally, load the page once to check the Rank check renders, then revert the flag (do not commit it as true). Check Patterns at 375 px.
- [ ] **Step 4:** Commit `feat(statistics): patterns and hidden rank check`.

### Task 9: Changelog entry

**Files:**
- Create: `src/components/changelog/changes/<YYYY-MM-DD of the commit day>/metadata.ts`
- Modify: `src/components/changelog/registry.ts` (import and put first)

**Interfaces:**
- Consumes: `ChangelogEntry` type.

Content: run `git log --since=2026-10-13 --pretty="%h %s" --no-merges` and group user-visible changes into `changes[]` (`category` feature / improvement / fix / design). Must cover at least: Statistics tab (feature), Leaderboard EUNE/EUW top 100 with roles and recent champions + home card replacing Free Rotation (feature), Duo tab (feature), current-form achievements rework (improvement), new match badges and badge rule changes (improvement), mobile layouts for the home page, match cards and scoreboard (design), search fix for Riot IDs without a LoL account (fix). Do not mention Rank check, MMR or skill estimates. Title ≤ 6 words, one-sentence `summary`, plain user-facing descriptions.

- [ ] **Step 1:** Write the entry and register it.
- [ ] **Step 2:** `pnpm typecheck` clean; open `/changelog` once in the browser pane and confirm the entry is first.
- [ ] **Step 3:** Commit `docs(changelog): statistics, leaderboard and recent updates`.
