# Statistics tab — design

Owner-approved mockup: `.superpowers/brainstorm/205-1795976895/content/statistics-v8.html` (git-ignored; the reference for layout, copy and colours).

## Intent

A self-improvement page on the summoner profile. A player opens it to learn **what they are good at, what to work on, which teammates and which conditions they win with**, based on as much of their stored data as we have. The Duo tab stays; Statistics is a new tab beside it.

## Goals

- New profile tab **Statistics** with a "NEW" marker, placed after Duo: `Overview · Champions · LP History · Duo · Statistics NEW · Achievements`. Route `/summoner/[name]/statistics`.
- Every panel computes from **all stored games in the chosen window** (default: the whole current season), never only the last 50.
- Every panel says how many games it is based on; a top **Data** bar shows coverage.
- No Riot API calls: everything is computed from the database.

## Non-goals

- No change to the Duo tab, the Champions tab or the Overview.
- No "best champions" panel and no summon.gg champion ranking (removed by the owner).
- No new stored tables (no per-player statistics snapshot).
- No fetching of missing season games from Riot to raise coverage.

## Anti-goals

- Showing an unofficial rank while Riot reviews the production key. Everything that names a tier (Rank check) ships hidden behind `SHOW_SKILL_ESTIMATES` (currently `false`).
- A sterile page: it keeps the profile's splash hero, card panels, purple accent and win/loss colours, and every panel leads with a finding.
- Extra Riot budget use (dev and prod share one key).

## Constraints

- Next.js 16 App Router, Prisma 7 + PrismaPg, TanStack Query, Zod schemas with inferred types, Vitest, pnpm only.
- Logic lives in `src/lib/statistics/` as pure, unit-tested functions; route handler and hooks stay thin.
- Small components, rem sizing, works at 375 px.
- The builder writes migration files but never applies them; the owner runs migrations.
- Minimal comments; English UI copy.

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | One `/api/statistics` endpoint aggregating from the DB on request, short in-memory cache | No schema change, reuses existing scoring/duo/MMR code; cost is one JSONB scan per request (mitigated by a GIN index) |
| B | Precomputed per-player statistics table refreshed on update | Faster reads, but a migration, DB growth and staleness; unnecessary at ~8.5k matches |
| C | Client computes from `/api/matches` | Ships 200+ full match JSONs (several MB) to the browser |

## Data window

- **Queue:** `Ranked Solo` (420, default) / `Ranked Flex` (440) / `Ranked 5s` (710, 5v5 premade) / `All` (Summoner's Rift queues, `RIFT_QUEUE_IDS`). Remakes (`gameDuration < REMAKE_SECONDS`) excluded everywhere.
- **Range:** `This season` (default, from `currentSeason().start`) / `Last 50` / `Last 20` — counted after the queue filter.
- **Coverage (Data bar):** "**{n}** of **{total}** ranked solo games this season analysed", bar = n/total, "{pct}% · the rest load as you play and update". `total` = `wins + losses` of the stored `RankedEntry` for the queue. For `All`, or with no ranked entry, show only "{n} games analysed" with no bar. With range ≠ season, show "{n} games analysed (last 50)".

## Sections (top to bottom)

### 1. Playstyle (full width)

- Uses only games on the **main role** = most played `teamPosition` in the window. Header: "{Role} main · {k} of {n} games · vs. other {role players} · 65 = average".
- **Scale (builder-check call):** scores keep the existing calibrated scale where the average game is ~65 (`curve.ts`, `AVERAGE_SCORE = 65`); no re-centring. The mockup's "50 = average" copy is superseded.
- **Only scored games count (builder-check call):** scoring exists only for ranked queues (`ACHIEVEMENT_QUEUE_IDS`: 420, 440, 710). Under `All`, Playstyle and role scores use the scored games of the window and the header's "{k} of {n}" says so; normals are never scored (extending scoring is out of scope).
- Six category scores = mean of each game's `CategoryScore.score` from the stored `MatchPerformance` (`data[puuid].categories`). Games without a cached performance row are scored with the existing `scoreAndCache` path (DB only).
- Radar (hexagon) + six bars sorted by score. Bar colour: score ≥ 75 win, ≤ 55 loss, else primary (builder may tune the two cut-offs around the 65 average).
- Each category label has an **ⓘ** with this hover text (from `CATEGORY_METRICS`):
  - Laning: Gold, XP, CS and damage lead over your lane opponent, per minute.
  - Farming: CS and gold per minute.
  - Combat: KDA, deaths per minute and kill participation.
  - Teamfight: Your share of team damage, damage taken or healing and shielding (whichever is highest), plus kill participation.
  - Objectives: Damage to objectives, dragons and barons, turrets and inhibitors, and steals.
  - Vision: Vision score, wards placed and cleared, and control wards per minute.
- **Strengths ▲ (2)** and **Work on ▼ (2)**: the two highest and two lowest categories, each a small coloured pill with the category name plus one short fact taken from that category's best/worst metric: the mean metric value and its mean percentile phrased as "top X%" / "bottom X%" (e.g. "31% damage share · top 22% of ADCs", "−0.9 CS/min vs lane opponent"). Metric value formatting per `METRIC_LABELS`.
- Minimum: 5 main-role games with scores; otherwise an empty state.

### 2. Teammates (full width, below Playstyle)

- Same partner rule as the Duo tab (`src/lib/duo/partners.ts`: same team, 3+ games together), but over the whole window.
- Two columns: **Best with** (top 3 by win rate together) and **Tough pairings** (bottom 2 by win rate together, only partners with WR below the player's own). Row: profile icon, Riot ID, "{g} games · {their most played role}", WR together, and the difference exactly as `duoPartners` computes it (vs the player's WR in games without that partner), so Duo and Statistics show the same number (builder-check call).
- Header: "3+ games together this season · your WR {x}% · Open Duo →" (link to the Duo tab). Rows link to the partner's profile (`prefetch={false}`).

### 3. Rank check — hidden behind `SHOW_SKILL_ESTIMATES`

Built and tested now, rendered only when the flag is true. All three panels use the existing per-game `performanceRank(baseRankAt(...), score, cutoff)`.

The section needs one queue's rank, LP history and MMR, so it exists only for `Ranked Solo`, `Ranked Flex` and `Ranked 5s` with a stored ranked entry; under `All` it is omitted from the payload and the page (builder-check call).

- **Where your games land:** dot per game over time (x = game date, y = rank level of that game), band at the player's current rank; green above, grey at, red below. Verdict: "{a}% of your season games above {rank}, {b}% below". Dot hover shows champion + KDA; click opens the match page.
- **Wins vs. losses:** two distributions (wins, losses) of per-game rank level; labels show each median level; verdict on the gap in divisions ("Big gap … consistency" when ≥ 3 divisions, else "steady").
- **Climb readiness (full width):** gauge 0–100 with "Falling" (<40) / "Holding" (40–60) / "Ready to climb" (>60), caption **"Based on our data (MMR, rank, form)"** — no breakdown shown. Score:
  - 50% performance vs rank: mean per-game rank level minus current rank in divisions, −2 → 0, 0 → 50, +2 → 100 (clamped).
  - 25% MMR vs rank: existing `mmrEstimates` for the queue, same division mapping; if no estimate, its weight moves to performance.
  - 25% form: half last-20 win rate (40% → 0, 60% → 100), half LP change over the last 14 days from `LPHistory` (−150 → 0, +150 → 100), both clamped.
  - Needs 20+ games in the window; otherwise "Not enough games yet".
  - Right side: rank level by champion (champions with 5+ games, sorted by level): icon, name, games, bar, crest + level. Verdict names the highest ("{champ} carries your climb") and, if below rank, the lowest champion.

### 4. Patterns (2×2 grid)

Every card: header with game count, a big **headline** finding, one sub-line, then the chart.

- **Best role:** roles with 5+ games as rows (role icon, name + MAIN tag, "{g} games · score {avg}", WR bar with 50% dashed line, WR %, the role's top 2–3 champions by games as icons). Footer: "{x}% on your main role vs {y}% when autofilled / off-role · {g} games" (off-role = games not on the main role).
- **Game length:** buckets <20, 20–25, 25–30, 30–35, 35+ min; columns = games, line = WR with green/red points vs 50%; dashed marker at the player's average game length. Headline: best bucket WR; sub-line: worst bucket WR + average length.
- **Tilt check:** WR of the next game after 2+ wins, 1 win, 1 loss, 2 losses, 3+ losses (streak = consecutive results in the filtered, time-ordered window); diverging bars around 50% with WR and sample size. Headline: difference between "after 2+ losses" (2 and 3+ merged) and the overall WR; sub-line advice when that is ≤ −10%.
- **Side:** split bar blue/red WR with games; mirrored bars for first blood, first dragon, first tower (from `info.teams[].objectives.*.first` of the player's team) and the player's KDA per side. Headline: better side and the difference.

Each card shows an empty state if the window has fewer than 10 games; a bucket/row with fewer than 3 games is drawn muted.

## API

- `GET /api/statistics?puuid=&queue=solo|flex|premade|all&range=season|50|20` → Zod-validated `StatisticsPayload` (coverage, playstyle, teammates, patterns, and `rank` only when `SHOW_SKILL_ESTIMATES`). 400 on bad params, 500 logged. Rate limited like other profile APIs (`rateLimited(req, "statistics")`).
- One SQL query loads the window, projecting only the needed participant/team fields (pattern: `loadDuoWindow` / `loadScoringMatches`); the player is found with `data->'metadata'->'participants' @> '["<puuid>"]'`.
- Cache: in-memory per `puuid:queue:range`, keyed also by the newest stored matchId, short TTL (builder's call, ~5 min). `shortcut:` comment — per-process, breaks if the app scales out.
- Hook `useStatistics(puuid, queue, range)`; add `"statistics"` to `REFRESHED_KEYS` so the profile Update button refreshes it.

## Index

No new migration. The needed index already exists: `prisma/migrations/20260904012844_add_match_indexes` creates `"Match_metadata_participants_idx"` — GIN on `(data->'metadata'->'participants') jsonb_path_ops`, exactly what the `@>` lookup uses. The builder's query must use that expression unchanged so the index applies (builder-check finding).

## Changelog

After the feature works, add a new changelog entry (`src/components/changelog/changes/<date>/metadata.ts`, registered in `registry.ts`). The last entry is 2026-10-13, so the entry covers **all user-visible changes since then**, compiled from `git log` (e.g. Leaderboard, Duo tab, achievement and match badge rework, mobile layouts, Statistics). Hidden features (Rank check) are not mentioned.

## Left to the builder

- Component split and file names under `src/components/summoner/statistics/`.
- Exact chart implementation (inline SVG like the mockup, or the project's existing chart setup) as long as it matches the mockup and works at 375 px.
- Colour cut-offs, cache TTL, skeletons and empty-state copy.
- Fact phrasing for Strengths/Work on per metric, within the "one short fact" rule.
