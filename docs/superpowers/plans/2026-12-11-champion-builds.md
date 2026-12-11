# Champion Builds Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/builds` (tier list) and `/builds/[champion]` (build, matchups, partners, players, vs view) from OP.GG's MCP server, hidden in production until OP.GG agrees.

**Architecture:** A small client calls the MCP endpoint and parses its two answer formats into our own Zod shapes. Every answer is one row in `OpggCache`, read through one stale-while-revalidate cache with single flight, a failure cool-down and a limit of 4 calls at once. Five thin API routes feed client components through TanStack Query; the Master+ list is filled by the nightly cron.

**Tech Stack:** Next 16 App Router, Prisma 7, Zod, TanStack Query, Tailwind 4 + tw-animate-css, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-11-champion-builds-design.md`. Exact OP.GG arguments and fields are in its appendix. Approved look: `.superpowers/brainstorm/1004-1796950937/content/builds-v21.html`.

## Global Constraints

- pnpm only. Work on `main`; the owner pushes. Never run prettier on project files; very few comments.
- The builder writes the migration file and **never applies it**.
- Read the relevant guide in `node_modules/next/dist/docs/` before writing route or page code.
- Tests never call OP.GG. `client_app` stays unset; no site or visitor data goes to OP.GG.
- `SHOW_BUILDS`: on when `NODE_ENV !== "production"`. Off: no nav link, pages and API routes 404, nightly run does nothing.
- Tiers: 1 with rank ≤ 3 → S+, 1 → S, 2 → A, 3 → B, 4 → C, 5 → D.
- Cache: fresh under 24 h; served and refreshed until 7 days; older waits. Cool-down 10 min, 4 calls at once, 10 s timeout, keys prefixed `v1:`.
- Fewer than 50 core games: amber. Partners need 100 games. Movement shows from 5 places. Master+ role entries need 50 games.
- Motion only as in the spec's table, entrances behind `motion-safe:`.

## Review Focus

1. A champion whose name is not its key or id (Wukong, Nunu & Willump, Renata Glasc, Kai'Sa): page, links, icons and OP.GG calls all resolve to the same champion.
2. OP.GG down or changed format: yesterday's data still shows; nothing retries in a loop.
3. A URL with a role, rank or opponent that does not exist: falls back or says so, never a crash or an OP.GG call.
4. Sparse data: a missing build group, zero-game rows (no `NaN%`), an empty tip, a player without a solo rank.
5. Several visitors opening a cold champion at once: one set of OP.GG calls.

---

### Task 1: OP.GG client and text parser

**Files:** Create `src/lib/builds/opgg-text.ts`, `src/lib/builds/opgg-client.ts`; tests beside them.

**Interfaces — Produces:** `parseOpggText(text: string): unknown`; `callOpgg(tool: string, args: Record<string, unknown>): Promise<unknown>` (parsed answer; throws `OpggError` on HTTP, JSON-RPC, `isError`, timeout or parse failure).

- [ ] **Step 1: Failing tests.** `opgg-text.test.ts`: a recorded-shape answer (`class Root: data\nclass Data: name,items,tip\nclass Item: ids,play\n\nRoot(Data("Cho'Gath (AP)",[Item([1,2],3)],None))`) becomes `{ data: { name: "Cho'Gath (AP)", items: [{ ids: [1, 2], play: 3 }], tip: null } }`; escaped quotes and `\n\n` inside a string survive; plain JSON passes through; an undeclared class and an argument count mismatch throw. `opgg-client.test.ts` with a stubbed `fetch`: JSON and `data:` SSE bodies both parse; `isError: true`, HTTP 500 and a JSON-RPC `error` throw `OpggError`; five simultaneous calls never have more than four in flight.
- [ ] **Step 2:** `pnpm vitest run src/lib/builds` → FAIL, modules missing.
- [ ] **Step 3: Implement.** The body starts after the header lines and the first blank line, not the last one, so strings may contain blank lines. Rewrite constructors to tagged JSON with a string-aware regex, then rebuild objects from the headers.
- [ ] **Step 4:** Same command → PASS.
- [ ] **Step 5: Commit** `feat(builds): OP.GG MCP client and answer parser`.

### Task 2: Shapes, champion keys and tiers

**Files:** Create `src/lib/validators/builds.ts`, `src/lib/builds/champions.ts`, `src/lib/builds/tiers.ts`, `src/lib/builds/roles.ts`; tests for the last three. Modify `src/lib/game/icon-helpers.ts` (`Champion.title?: string`, `RuneStyle.slots: RuneData[][]`), `src/lib/shared/features.ts`.

**Interfaces — Produces:**
- Zod + types: `Tally {play, win}`, `Option {ids: number[], play, win, pickRate}`, `Runes {primary, primaryIds, secondary, secondaryIds, shards, play, win, pickRate}`, `Skills {order: string[], …}`, `SkillMax {keys: string[], …}`, `Build {runes, spells, skillMax, skills, start, boots: …|null, cores: Option[], late: Option[]}`, `Analysis {build, patch: string|null, roles: RoleStats[]}`, `RoleStats {role, play, winRate, pickRate, banRate, roleShare, kda, tier, rank}` (percents), `Guide {build, play, win, opponents: {name, play}[], tip, laneEdge, soloKills: string|null}`, `TierEntry {name, play, winRate, roleShare, tier, rank, moved: number|null}`, `TierList = Record<Role, TierEntry[]>`, `Partner {name, play, win}`, `ChampionPlayer {rank, gameName, tagLine, play, win, tier, division, lp}` (last three nullable).
- `BUILD_RANKS = ["emerald", "master"]`, `BuildRank`, `OPGG_TIER: Record<BuildRank, string>`.
- `opggKey(name: string): string`; `championSlug(name: string): string`; `findBuildChampion(champions, slug): Champion | null`.
- `tierGrade(tier: number, rank: number): Grade`; `OPGG_POSITION: Record<Role, string>`; `roleFromOpgg(name: string): Role | null`; `ROLE_SLUGS: Record<Role, "top"|"jungle"|"mid"|"bot"|"support">`; `roleFromSlug(slug: string | null): Role | null`; `PARTNER_ROLE: Record<Role, Role>`.

- [ ] **Step 1: Failing tests.** `opggKey`: `Kai'Sa`→`KAISA`, `Dr. Mundo`→`DR_MUNDO`, `Nunu & Willump`→`NUNU_WILLUMP`, `Wukong`→`WUKONG`, `Renata Glasc`→`RENATA_GLASC`, `Jarvan IV`→`JARVAN_IV`. `championSlug`: `kaisa`, `drmundo`, `nunuwillump`. `findBuildChampion` finds Wukong by `wukong`, `monkeyking` and `WuKong`; null for `notachamp`. `tierGrade`: (1,3)→S+, (1,4)→S, (2,1)→A, (5,40)→D, (0,9)→S+ (unseen, treat as top). Roles: `ADC`/`adc`→BOTTOM, `SUPPORT`→UTILITY; partners UTILITY→BOTTOM, BOTTOM→UTILITY, JUNGLE→MIDDLE, MIDDLE→JUNGLE, TOP→JUNGLE.
- [ ] **Step 2:** `pnpm vitest run src/lib/builds` → FAIL. **Step 3:** Implement. **Step 4:** PASS, and `pnpm typecheck` clean.
- [ ] **Step 5: Commit** `feat(builds): shapes, champion keys and tier mapping`.

### Task 3: Cache table and stale-while-revalidate cache

**Files:** Modify `prisma/schema.prisma`; create `prisma/migrations/20261211120000_add_opgg_cache/migration.sql`, `src/lib/builds/cache.ts`, `src/lib/builds/cache.test.ts`.

**Interfaces — Produces:** `createCache(store: CacheStore, now?: () => number)` with `read<T>(key, schema: ZodType<T>, load: () => Promise<T>): Promise<Cached<T>>`, `peek(key, schema): Promise<Cached<T> | null>`, `write(key, data): Promise<void>`, `prune(): Promise<number>`; `Cached<T> = { data: T; fetchedAt: number }`; `opggCache`, the instance on Prisma.

- [ ] **Step 1: Schema** `model OpggCache { key String @id; data Json; fetchedAt DateTime }` and its `CREATE TABLE`. `pnpm prisma generate` only.
- [ ] **Step 2: Failing tests** on an in-memory store: missing → loads and stores under `v1:`; 23 h → no load; 25 h → old value returned, then stored fresh; 8 days → waits for the new one; 8 days and load fails → old value; missing and load fails → throws, and a second read within 10 min throws without loading, after 10 min loads; two reads at once → one load; a row that no longer fits the schema counts as missing; a failing store read is logged and treated as missing; a failing store write still returns the data; `prune` removes rows past 30 days.
- [ ] **Step 3:** FAIL → implement → PASS. A failed background refresh also starts the cool-down.
- [ ] **Step 4: Commit** `feat(builds): OpggCache table and cache`.

### Task 4: Sources and matchup maths

**Files:** Create `src/lib/builds/sources.ts`, `src/lib/builds/matchups.ts`, fixtures `src/lib/builds/__fixtures__/{analysis,guide,tiers,players}.json|txt` (recorded, trimmed); tests for both.

**Interfaces — Produces:**
- Raw → ours: `toAnalysis(raw)`, `toGuide(raw)`, `toTierList(raw)`, `toPartners(raw)`, `toPlayers(raw)`.
- Cached reads: `getTierList(): Promise<Cached<TierList>>`, `getAnalysis(name, role, rank)`, `getGuide(name, role, opponent)`, `getPartners(name, role)`, `getPlayers(name, platform)`, `getMatchups(name, role): Promise<{ fetchedAt, opponents, rated: (Tally & {name})[], cores: Option[] }>`.
- `rateOpponents(guides: {name, guide}[]): (Tally & {name})[]` best first; `bestAndWorst(rated, n = 5): {best, worst}` (no champion in both, worst first in `worst`); `sumCores(guides: Guide[], n = 3): Option[]`.

- [ ] **Step 1: Failing tests.** `toAnalysis` on the Karma fixture: support 2,481 games, 50%, tier 2, rank 14, patch `16.24`, core `[6620, 6617, 3107]`; on an answer without build groups every group is null or `[]`. `toGuide`: `EVEN` and empty tip → null; `play`/`win` are the sums over spell pairs. `toTierList`: `moved = rank_prev_patch - rank`, null without a previous rank. `toPlayers`: solo rank chosen over flex, null when absent. `bestAndWorst` with 7 entries gives 4 and 3, with 10 gives 5 and 5. `sumCores` adds equal item sets and sorts by games. `getMatchups` with 4 of 10 guides failing returns 6 rated; with 5 failing it throws.
- [ ] **Step 2:** FAIL → implement → PASS. Opponents come from the guide against the role's most played other champion.
- [ ] **Step 3: Commit** `feat(builds): OP.GG sources and matchup maths`.

### Task 5: API routes and nightly Master+ list

**Files:** Create `src/lib/builds/request.ts`, `src/lib/builds/master-tiers.ts` (+ tests), `src/app/api/builds/route.ts`, `src/app/api/builds/[champion]/route.ts`, and `matchups/`, `partners/`, `players/`, `vs/` under it, `src/app/api/cron/builds/route.ts`; modify `src/app/api/cron/apex-cutoffs/route.ts`.

**Interfaces — Produces:**
- `GET /api/builds?rank=` → `{ fetchedAt: number | null, roles: TierList | null }`
- `GET /api/builds/[champion]?role=&rank=` → `Analysis & { fetchedAt }`; `/matchups?role=`; `/partners?role=` → `{ role, rows }`; `/players?platform=` → `{ rows }`; `/vs?role=&opponent=` → `Guide & { fetchedAt }`, 404 without games.
- `resolveBuildRequest(slug, roleSlug): Promise<{ champion, role } | null>`; `startMasterTiers(label): { started, done }`; `collectMasterTiers(names, load): Promise<TierList | null>`.

- [ ] **Step 1: Failing tests.** `collectMasterTiers`: role entries under 50 games dropped, sorted by rank, at most two loads at once, null when more than a fifth fail. `resolveBuildRequest`: null for an unknown champion and for a role the champion has no tier entry in. Vs route: an opponent outside the role's list is 404 without calling OP.GG.
- [ ] **Step 2:** FAIL → implement → PASS. Every route: flag check, `rateLimited` with its own scope, `withApiLog`, 503 on `OpggError`. Prune only after a saved Master+ list. One run at a time, separate from the ladder's guard.
- [ ] **Step 3: Commit** `feat(builds): API routes and nightly Master+ tier list`.

### Task 6: `/builds` page and navbar link

**Files:** Create `src/app/(site)/builds/page.tsx`, `src/hooks/useBuilds.ts`, `src/lib/builds/url-state.ts` (+ test), `src/components/builds/{builds-page,tier-row,role-switch,rank-switch,source-line}.tsx`; modify `src/components/layout/navbar.tsx`, `src/app/sitemap.ts`.

**Interfaces — Produces:** `buildHref(slug, state)`, `readBuildState(params, lanes): { role, rank, vs }`; `RoleSwitch {value, onChange, shares?, disabled?}`, `RankSwitch {value, onChange}`, `SourceLine`; hooks `useBuildTiers(rank)`, `useBuildAnalysis`, `useBuildMatchups`, `useBuildPartners`, `useChampionPlayers`, `useBuildVs`.

- [ ] **Step 1: Failing tests** for `url-state`: no role → most played lane; `role=mid` for Karma → support; `rank=foo` → emerald; `buildHref` leaves defaults out and keeps `vs`.
- [ ] **Step 2:** Implement state, hooks, page. Role and rank replace the URL, vs pushes it, so Back leaves the vs view.
- [ ] **Step 3:** Tests, `pnpm typecheck`, `pnpm lint` clean. **Commit** `feat(builds): tier list page and navbar link`.

### Task 7: `/builds/[champion]`

**Files:** Create `src/app/(site)/builds/[champion]/page.tsx`, `src/components/builds/champion/{champion-build-page,build-hero,filter-bar,vs-search,build-strip,rune-trees,skill-grid,core-builds,matchup-panel,partner-panel,champion-players,build-item}.tsx`, `src/lib/builds/vs-search.ts`, `src/lib/builds/compare.ts` (+ tests); modify `src/components/ui/hero-banner.tsx` (`art` variant).

**Interfaces — Produces:** `searchOpponents(opponents, query, limit = 5): { shown, more }`; `changedFrom(usual: Build, current: Build): { runes, skills, spells, start, boots, core: boolean }`.

- [ ] **Step 1: Failing tests.** `searchOpponents`: five most played first, `more` counts the rest, matches `velkoz` and `vel'k`; `changedFrom` ignores item order but not skill order.
- [ ] **Step 2:** Server page: flag, champion lookup, `notFound()`, metadata "Karma build, runes and counters". Client page per spec: art hero with the Data Dragon title under the name, sticky filter bar, strip, panels, vs view, skeletons in final sizes, failure and few-games texts.
- [ ] **Step 3:** Motion per the spec's table, with panels keyed by role, rank and opponent.
- [ ] **Step 4:** Tests, typecheck, lint clean. **Commit** `feat(builds): champion build page with vs view`.

### Task 8: Policy, changelog, verification

**Files:** Modify `src/components/policy/policy-sections.tsx`; the changelog entry waits until the flag goes on.

- [ ] **Step 1:** Policy sentence from the spec, only with `SHOW_BUILDS`; `POLICY_UPDATED` follows.
- [ ] **Step 2:** `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build` clean.
- [ ] **Step 3:** After the owner applies the migration on dev: browser check of Karma, Wukong, Nunu & Willump, Kai'Sa, Pantheon (4 roles), Aurelion Sol, Yuumi, Vi and one vs view each on desktop and 375 px; reduced motion; a second load makes no OP.GG call.
- [ ] **Step 4:** Commit; final review by a fresh reviewer; fix pass.
