# Summon.gg champion builds — design

Two new pages fed by OP.GG's public MCP server: `/builds`, a champion tier list per role, and `/builds/[champion]`, one champion's build, matchups, partners and top players, with a "vs" view for a single opponent. A **Builds** link sits before Leaderboard in the navbar.

## Why

The owner wants builds and "who plays this champion most" on the site without leaving for op.gg. Our own stored matches are far too few to compute builds (39 Karma support games in 30 days on dev), and Riot has no build API. OP.GG's MCP server returns the numbers as data, so nothing is scraped from HTML.

## Goals

- **`/builds`**: tiers S+, S, A, B, C, D per role, switchable between Emerald+ and Master+, with a champion search.
- **`/builds/[champion]`**: runes, spells, skill order, starting items, boots and up to three selectable core builds for one role; best and hardest matchups; best partners; the ten players with the most games on EUNE and EUW.
- **vs view**: pick an opponent and every build panel switches to what works into that champion.
- OP.GG is asked for each thing **at most once a day**; every later visitor is served from our database.
- OP.GG being slow, down or changed never breaks a page that has data from an earlier day.
- Both pages look and move like the rest of the site, and work at 375 px.

## Non-goals

- Ranks other than Emerald+ and Master+, other queues, other regions' builds, TFT, Valorant.
- Win-rate history charts, skill combo videos, item timelines, ability descriptions (all available from OP.GG, none asked for).
- A champion ladder longer than ten players: OP.GG returns no more.
- Hosting item or champion icons ourselves; they stay on Data Dragon.

## Anti-goals

- Calling OP.GG from the browser, or once per visitor.
- Showing a number next to another one from a different sample as if they were comparable.
- Sending any information about the site or its visitors to OP.GG. The optional `client_app` argument stays unset unless the owner decides otherwise.

## Permission (the launch gate)

OP.GG's terms forbid automated collection and republishing without written permission. The MCP repository shows one app allowed to use the endpoint (issue #17): free, non-commercial, on-demand, **nothing pre-fetched in bulk, nothing stored on a server**, logo with a link on every view. Ours does store on a server, and the Master+ list is a nightly run of about 173 calls, so that permission does not cover us.

- `SHOW_BUILDS` in `src/lib/shared/features.ts` is on in development and off in production. Off means: no navbar link, both pages answer 404, the API routes answer 404 and the nightly run does nothing.
- The owner turns it on after OP.GG agrees. The design keeps the Master+ list separable: without permission for a nightly run, only the rank switch on `/builds` goes.
- Every view names the source: "Data from OP.GG" linking to the champion's op.gg page. If OP.GG asks for its logo, it replaces that text.

## Constraints

- **OP.GG MCP**: `POST https://mcp-api.op.gg/mcp`, JSON-RPC `tools/call`, no key. Headers `Content-Type: application/json` and `Accept: application/json, text/event-stream`; the body may arrive as an SSE `data:` line. Calls take 0.4–1.1 s. No documented rate limit.

| Tool | Gives | Limits |
|---|---|---|
| `lol_list_lane_meta_champions` (`position: all`) | every role's tier list in one call: play, win, role rate, tier 1–5, rank, rank on the previous patch | Emerald+ only, no rank argument |
| `lol_get_champion_analysis` | per champion, role and rank: one core build, one rune page, spells, skills, starting items, boots, common late items; games, win rate, tier and rank for **every** role of the champion; the patch | one core build only; three counters |
| `lol_get_lane_matchup_guide` | champion against one opponent: 15 core builds, runes, spells, items, skills, a tip, lane and solo-kill edge | no rank argument; OP.GG does not state its rank or period |
| `lol_get_champion_synergies` | the ten partners in one other role | no rank argument |
| `lol_list_champion_leaderboard` | ten players per server with games, wins and rank | no win rate order, ten only |

- All five were called on real champions of different roles while writing this; arguments and fields are in the appendix. The guide returns plain JSON; the others a compact text (`class X: a,b` header lines, then positional constructors) that needs a small parser.
- Champion keys are the English display name, upper-cased, without `'`, `.` and `&`, spaces as `_`: `KAISA`, `DR_MUNDO`, `NUNU_WILLUMP`, `WUKONG`. Display names in OP.GG's answers match Data Dragon's `name` for all 173 champions, so they are the join key.
- Player PUUIDs from OP.GG are not ours. Players are linked by Riot ID.
- One web pod. Next 16 App Router, Zod schemas with inferred types in `src/lib/validators/`, logic in `src/lib/builds/` with unit tests, small components in `src/components/builds/`, rem sizing, very few comments, pnpm only. The builder writes the migration; **the owner applies it**.

## Approaches

- **A — scrape op.gg's HTML.** The owner's first test route did this. Breaks on any redesign and is what the terms forbid most plainly. Rejected.
- **B — compute builds from our own matches.** Too little data. Rejected.
- **C — OP.GG MCP, on demand, cached a day in Postgres (chosen).** Only the Master+ tier list needs a nightly run. Costs a table and a parser.

Where the cache lives: in memory it would be lost on every deploy, and a champion page costs 13 calls to rebuild; `AppSettings` is meant for a handful of keys. Hence one new table.

## Design

### Cache

- New table `OpggCache`: `key` (primary key), `data` (Json), `fetchedAt`. It stores our own trimmed shape, not OP.GG's 30–40 KB answers. Keys start with a version (`v1:`), so a changed shape is refetched rather than misread.
- Reading a key:

| Stored copy | What happens |
|---|---|
| under 24 h old | served |
| 24 h – 7 days | served, and refreshed in the background |
| older, or none | fetched while the visitor waits; if that fails, the old copy is served, else 503 |

- Concurrent requests for one key share one fetch. After a failed fetch the key is not retried for 10 minutes. At most 4 calls to OP.GG run at once; a call is abandoned after 10 seconds.
- An answer that no longer parses counts as a failed fetch and is logged, so a change on OP.GG's side freezes the data instead of breaking the page.
- The nightly run deletes rows older than 30 days, but only after it has saved a new Master+ list, so nothing is deleted while OP.GG is down.
- The Master+ list is the one key visitors never refresh: they get the stored copy at any age, and only the nightly run replaces it.

### Tiers

OP.GG's tier 1 with a role rank of 3 or better is **S+**; the rest of tier 1 is **S**; tiers 2, 3, 4, 5 are **A, B, C, D**. Colours come from `GRADE_COLORS`.

### `/builds`

- Short hero (splash behind it, like the leaderboard): title "Builds", "Pick a champion, or start from the tier list · updated 5h ago · Data from OP.GG" (the list carries no patch number); role switch, rank switch, "Find a champion".
- One row per tier: the coloured tier badge, then champion tiles (portrait, name, win rate), ordered by OP.GG rank, aligned to the top. A tile links to `/builds/<champion>?role=…`, keeping the rank.
- Tiles show three fading chevrons (up or down) on the icon's top right corner when the champion moved at least 5 places in its role since the last patch, with no number (Emerald+ only, owner's choice after the numbers read as unclear).
- The search filters tiles in every tier by name as you type; when the champion is not in the current role it offers the roles it is in.
- **Emerald+** comes from the one-call list. **Master+** is built nightly: one analysis call per champion, two at a time, about 90 seconds, started by the existing 23:45 cron (after its response, like the ladder names) or by `/api/cron/builds` for the first fill. Role entries under 50 games are left out. If more than a fifth of the calls fail, yesterday's list stays. Before the first run the Master+ tab says "The Master+ list is being prepared. Check back later."
- Opens on **Top** and Emerald+; `?role=` and `?rank=master` change that, so a list can be shared.

### `/builds/[champion]`

The URL holds the state: `/builds/karma?role=support&rank=master&vs=leona`. The champion slug is the display name in lower case with letters and digits only (`kaisa`, `drmundo`, `nunuwillump`, `wukong`; Data Dragon ids such as `monkeyking` work too); unknown champions are a 404. Without `role`, the champion's most played role; without `rank`, Emerald+. 

A champion has a role when it is on that role's Emerald+ tier list (about 150 games and up): 101 champions have one, 60 have two, 12 have three or four. For any other role OP.GG still answers, but with builds from one to four games (Karma mid: a core build played twice), so those roles are greyed out with the tooltip "Not enough games", and a URL asking for one opens the champion's most played role.

**Hero** (variant 2 of the mockups, large art): about 24 rem tall on desktop and 19 rem on phones, splash positioned on the champion, darkened only on the left and bottom where text sits. Portrait with the tier badge; "Karma build"; the champion's title under it ("the Enlightened One", from Data Dragon); "Patch 16.24 · 2,481 ranked games · updated 5h ago · Data from OP.GG". On the right, large: win rate, pick, ban, KDA.

**Filter bar** under the hero, sticky below the navbar on desktop and static on phones: role switch with the share of games on the current role (roles the champion is not played in are disabled), rank switch, and the vs search on the right.

**Build strip**, the first panel: Runes (keystone and second tree), Spells, Max first | Start › Boots › Core › Also built. Only win rates under the icons; the core also shows its games. "Also built" lists up to three common items not already in the core or boots.

**Panels**, two columns then three:

1. **Runes**: both full trees with the chosen runes lit, and the shards; pick rate and games in the header.
2. **Skill order**: levels 1–15 on a grid.
3. **Core builds**: up to three; choosing one updates the strip.
4. **Best matchups** and **Hardest matchups**: the five best and five worst of the ten most common opponents (the role's ten most played other champions on the Emerald+ list), with games and win rate. Clicking one opens its vs view.
5. **Best with**: the five best partners with at least 100 games — bot for supports, support for bot, mid for junglers, jungle for mid and top.
6. **Most Karma games**: the ten players with the most games, top three as cards and the rest as rows, with an EUNE/EUW switch; rows link to our profiles.

**Where the numbers come from.** The hero, the patch number, runes, spells, skills, starting items, boots and "Also built" use the analysis at the chosen rank. The matchups, and the Emerald+ core builds, are summed over the guides of the ten most common opponents, because the analysis carries one core build and three counters. That is a much larger sample whose rank OP.GG does not state, and its win rates run lower than the hero's. An ⓘ on both matchup panels and on the Emerald+ Core builds panel says: "From a larger sample than the numbers above. OP.GG does not say which ranks it covers." Master+ shows the analysis' own core build, since the guides cannot be filtered by rank.

**Few games**: a core build with fewer than 50 games shows its count in amber. In Master+ a line under the strip says "Few games at this rank: the core build comes from 20 games." with a **Show Emerald+** button.

**vs view** (`?vs=`): the title becomes "Karma vs Leona" with the opponent's icon on the portrait, and every build panel uses that guide. The stats become win rate, **Lane edge** and **Solo kills** (the champion's name, or "Even"). The rank switch is hidden. Runes and skill order are marked "same as usual" or "changed" against the Emerald+ build; changed items get a gold border. OP.GG's tip is shown when there is one. The matchup, partner and player panels stay, with the current opponent highlighted. The win rate is summed from the guide's spell pairs, the only complete sample in it, and the matchup lists use the same formula, so a row always equals the page it opens.

**vs search**: typing filters the other champions on the role's Emerald+ list, most played first, five at a time, then "… 12 more, keep typing". Arrow keys, Enter and Escape work; × clears. A champion outside that list says "Too few X games in this role"; a matchup OP.GG has no games for says "No games against X yet".

### Loading

Each part of the page has its own request, so a slow one never holds up the rest:

| Request | OP.GG calls on the day's first visit |
|---|---|
| build (per role and rank) | 1 |
| matchups: best and hardest, Emerald+ cores | up to 10 |
| partners | 1 |
| players (per server) | 1 |
| vs (per opponent) | 0–1: the ten common guides are already stored |

The strip's core item slot is a skeleton until the matchups arrive (about 4 seconds on the first visit of the day) and falls back to the analysis' core if they fail. Routes are rate limited per IP, accept only known champions, roles the champion is played in, and opponents on that role's tier list, so a visitor cannot make us ask OP.GG for anything outside that set.

### Motion

The site's motion today is sparse: shimmering skeletons, 150 ms colour changes on hover, a 110% icon scale on item hover, a slow 105% splash zoom on the new-skins cards, short fades for the search overlay and dropdowns, and bars that grow in. The builds pages use the same vocabulary and nothing louder.

| Where | Motion |
|---|---|
| Splash | fades in over 500 ms once loaded |
| Switching role, rank or opponent | the strip and panels fade in, 200 ms |
| Choosing a core build | its three items rise 6 px and fade in, 200 ms, 40 ms apart |
| Skill order | filled levels scale in together, 200 ms |
| vs search list | the dropdown's existing fade and zoom, 120 ms |
| Items and runes | scale to 110% on hover, with the name in a tooltip |
| Tier list tiles | portrait to 106% over 300 ms, border to primary |
| Waiting | `Skeleton` blocks in the final panel sizes, so nothing jumps |

No scroll-triggered effects, no counting numbers, no new library: `tw-animate-css` and Tailwind transitions are enough. Entrances are skipped with `prefers-reduced-motion`.

### Empty and failed states

- A panel that cannot load says "Unavailable right now. Try again in a few minutes."; the others stay. No retry button: a failed request is not repeated for 10 minutes anyway.
- Each guide is stored on its own. When some of the ten fail, the matchup panels and cores show what loaded as long as six did, the header says "of 7 common opponents", and the missing ones are fetched on a later visit.
- If the build itself cannot load and nothing is stored: "Builds are unavailable right now. Try again in a few minutes." The hero art and title stay.
- A champion on no role's tier list: "Not enough ranked games this patch."

## Policy page

The policy says all displayed data comes directly from the Riot Games API. With `SHOW_BUILDS` on, its data section also says: "The Builds pages show champion statistics from OP.GG. Nothing about you is sent to OP.GG."

## Testing

Unit tests for the text parser (recorded answers, strings containing brackets and quotes, `None`), the champion key and slug rules on all awkward names, tier mapping, matchup maths (the list equals the vs page), core sums, cache ages and failures, and URL state. Recorded OP.GG answers live as small fixtures; tests never call OP.GG. In the browser: 8–10 champions with very different splash art, desktop and 375 px.

## Left to the builder

Component boundaries, exact skeleton sizes, splash focus adjustments for single champions, log wording.

## Appendix: OP.GG calls

All through `tools/call` with `{ name, arguments }`; the answer is `result.content[0].text`, and `result.isError` or `error` marks a failure. `position` is `top`, `jungle`, `mid`, `adc` or `support`; `{a,b}` in `desired_output_fields` selects several fields.

| Tool | Arguments | Fields used |
|---|---|---|
| `lol_list_lane_meta_champions` | `position: "all"` | `data.positions.<position>[].{champion,play,win,role_rate,tier,rank,rank_prev_patch}` |
| `lol_get_champion_analysis` | `game_mode: "ranked"`, `champion`, `position`, `tier: "emerald_plus"` or `"master_plus"` | `data.summary.positions[].{name, stats.{play,win_rate,pick_rate,ban_rate,role_rate,kda}, stats.tier_data.{tier,rank}}`, `data.trends.win.version`; `{ids[],play,win,pick_rate}` of `starter_items`, `boots`, `core_items`, `last_items[]`, `summoner_spells`, `skill_masteries`; `data.skills.{order[],play,win,pick_rate}`; `data.runes.{primary_page_id,primary_rune_ids[],secondary_page_id,secondary_rune_ids[],stat_mod_ids[],play,win,pick_rate}` |
| `lol_get_lane_matchup_guide` | `my_champion`, `opponent_champion`, `position` | the same names, but always as lists, most played first; `opponent_champion_tip`, `lane_advantage_champion`, `lane_solo_kill_advantage_champion` (a name or `EVEN`) |
| `lol_get_champion_synergies` | `champion`, `my_position`, `synergy_position` | `data.synergies[].{synergy_champion_name,play,win}` |
| `lol_list_champion_leaderboard` | `region: "EUNE"` or `"EUW"`, `champion` | `leaderboard[].{rank, summoner.{game_name,tagline}, summoner.league_stats[].{game_type, tier_info.{tier,division,lp}}, most_champion_stat.{play,win}}` |

- `win_rate` fields are rounded to whole percents; win rates with a decimal are computed from `win` and `play`. The analysis has no `win` per role, so the hero and the Master+ tiles show whole percents.
- Ranked solo is `game_type: "SOLORANKED"`; a player may have none.
- The analysis omits groups it has no games for (Karma jungle has no build at all).
- The guide's own `counters` list is not usable for opponents: it holds only matchups with about 30 games in a small sample (Nunu jungle: one, Aurelion Sol mid: none), while a guide exists for every matchup (Nunu into Lee Sin: 295 games).

## ARAM (added after the first version)

- A SoloQ / ARAM switch on the champion page, SoloQ by default; the URL holds it as `mode=aram`.
- ARAM has one build per champion over all ranks: strip, runes, skill order and augments. Roles, ranks, opponents, partners and players belong to SoloQ and are hidden.
- After the core the strip shows the fourth item, for options with at least 10 games. SoloQ keeps "Also built": OP.GG has fewer than ten games for its fourth items there.
- Augments are the ARAM: Mayhem ones, five per rarity in OP.GG's order. Its last tier holds augments with a handful of games and is left out. Icons and rarity come from CommunityDragon.
- URF is not possible: OP.GG's server asks for position NONE, and its MCP tool refuses that value (checked 2026-12-11).
