# Overview "Last N ranked games" panel — design (small change)

Owner-picked mockup: `.superpowers/brainstorm/2113-1795981203/content/overview-panel-v4.html`, variant **C2**.

- **Intent:** the Overview's recent-performance panel gets the Statistics Playstyle look so both tabs read as one system, and it is less sterile.
- **Layout:** header "Last N ranked games" with "Full statistics →" (link to `${basePath}/statistics`) and the purple glow. Top row: the existing score circle, win rate, W–L, MVP/ACE (unchanged) and, on the right, three splash cards for the top champions (splash background, display name, win rate coloured, W–L, KDA). Bottom row: the Statistics radar and the category bars with ⓘ, bars sorted by score. Mobile: cards wrap, radar above bars.
- **Non-goals:** no strengths / work-on chips (owner said no), no new data or API — `RecentSummary` already has `champions` and `categories`.
- **Approach:** reuse the Statistics `RadarChart` and `CategoryBars`, moved to `src/components/shared/performance/`; the old `category-radar.tsx` and `top-champions.tsx` are deleted. The only other sensible option (restyling the old radar in place) would keep two radars that drift apart.
- **Left to the builder:** card sizes, empty state when there is no score (keep current behaviour: headline and cards only).
