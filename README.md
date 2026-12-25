# Test Cricket Atlas

**Explore live:** https://sanh2o.github.io/test-cricket-atlas/

An interactive, zero-dependency HTML5 Canvas atlas rendering **25 iconic Test cricket series (2001–2025)**, all **3 World Test Championship Finals (2021, 2023, 2025)**, **both Tied Tests in history (Brisbane 1960 & Chennai 1986)**, and **6 classic standalone Tests**. Series are drawn in an animated **Longhand** visual grammar that ends in bars; Tests with ball-by-ball data play as a **Pulse**, one beat per ball.

## What's inside

- **25 Iconic Test Series (2001–2025):** Chronological animated Series Longhand generalized for 2, 3, 4, and 5-Test series, with team/decade/result filters, 25-node timeline rail, playback & seek controls, WebAudio sound toggle, and a subtle factual **Keen-Eye signature motif** rooted in real match events (with an optional spoiler spotlight reveal).
- **From a series to one match and back:** tap a Test's heading, its line in the side panel or its chip in the Archive. 121 Tests play ball by ball, 87 of them from inside a series. Each has its own link, and the browser's Back button works. Rows there are innings, because Cricsheet does not record when a day ended.
- **WTC Finals & Classic Standalone Tests (11 Tests, Tier 1):** a Pulse film, one beat per ball and one bar per over, that ends in a scorecard to explore. The three Tests with no ball-by-ball record stay in Longhand:
  - **WTC Finals (100% Cricsheet):** 2021 (IND vs NZ), 2023 (AUS vs IND), 2025 (SA vs AUS at Lord's)
  - **Both Tied Tests (dead-even 50/50 final bar):** Brisbane 1960 (AUS vs WI, 737–737) & Chennai 1986 (IND vs AUS, 744–744)
  - **6 Classic Tests:** Kolkata 2001, Edgbaston 2005, Durban 2019, Headingley 2019, Sydney 2021, Brisbane 2021
- **Follow one player:** tap a name on the scorecard to light up their part in the match, with every ball they faced or bowled, partnerships, and head-to-head against each opponent. Drag across a day for a stretch of overs.
- **Playback speed:** half, 1x, 2x or 4x.
- **Bowling strip under every innings:** one lane per end, tinted seam / spin / other, with the bowler's initials at every change, a cherry ball and 15-over sheen for each new ball, and a hollow ball where the next one falls due after 80 overs (Cricsheet does not record when it was taken).
- **Special overs and outliers, louder as they get rarer:** 2 wickets in an over, 3 in an over, a named hat-trick, a bracket for collapses (6+ wickets for 20 runs or fewer), and *ALL OUT 36* written in the empty paper beside the line for totals of 80 or fewer.
- **Run-rate wash:** a pale tide behind the handwriting, averaged over about 11 overs, that drains in a stall and swells under attack.
- **Zoom:** buttons, `+` / `-`, double-click, pinch or Ctrl+wheel, redrawn sharp up to 8x. Tap an over for its bowler, ball age and run rate.
- **Tier 2 (26 Tests):** close finishes and tense draws, chosen by one rule: won by 20 runs or fewer, by one or two wickets, or drawn with nine down or at most 12 runs short. Bowling styles come from the players' Wikipedia articles.
- **Archive Matrix:** Compact scannable overview of all 25 series and 37 standalone Tests, with a tier filter, with scoreline chips, search, data provenance badges, and one-click jump to Film, Final Frame, or Test Card.

## Data provenance & verification

Every number can be checked against open data:

- **Cricsheet ball-by-ball (`cricsheet`):** 23 full series (92 Tests) + 4 of 5 Tests in Ashes 2005 (`mixed`) + 8 standalone Tests (including all 3 WTC Finals) are parsed directly from official [Cricsheet](https://cricsheet.org/) Men's Test JSONs and verified with **426,950 automated recount assertions (0 discrepancies)** across runs, wickets, overs, bowlers, special overs, declarations, and match outcomes.
- **Scorecard-reconstructed (`scorecard-reconstructed`):** Pre-Cricsheet landmarks (`bgt-2001`, `ashes-2005` Old Trafford, `kolkata-2001`, `tied-1960-brisbane`, `tied-1986-chennai`) match exact verified historical totals, wickets, overs, fall-of-wickets, and match outcomes, and are transparently badged in the UI and Archive Matrix. A scorecard does not say who bowled which over, so the bowling strip is left hatched there, except for documented overs such as Harbhajan Singh's hat-trick.
- **Bowling styles** (seam / spin / other) are not in Cricsheet. They come from a hand-made table; *other* means a bowler of mixed or very occasional style.

## Architecture & privacy

- **Strict CSP (`script-src 'self'`):** Zero inline scripts, zero inline event handlers, zero external CDNs, zero trackers/analytics.
- **Self-hosted typography:** SIL OFL `Anek Latin` (400–700) bundled locally in `site/fonts/`.
- **Lightweight static delivery:** Split on-demand JSON payloads (`~53 KB` initial catalogs; `~14 MB` data in all, but only the series or match being watched is loaded, under 50 KB gzipped each).

## Local preview

```bash
python3 -m http.server 8080 --directory site
```

Then open `http://localhost:8080/`.

## License

MIT License (see `LICENSE`). Ball-by-ball match records originate from [Cricsheet](https://cricsheet.org/) (CC BY 4.0); typography uses SIL Open Font License (`site/fonts/OFL_Anek_Latin.txt`).
