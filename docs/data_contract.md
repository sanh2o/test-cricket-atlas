# Test Cricket Atlas — Data Contract (`main/web/data/`)

All JSON files live under `main/web/data/` (fetched on demand via relative paths `data/...`, and mirrored in `main/data/`).

---

## 1. Team Palette & 3-Letter Codes

Every series and standalone Test JSON includes `teams: [T0, T1]`, `codes: [C0, C1]`, `col: [hex0, hex1]`, `txt: [hex0, hex1]`, and `tint: [hex0, hex1]` (high-contrast accessible inks on warm paper `#F6F3EC`):

| Team | Code | `col` (stroke/bar) | `txt` (label ink) | `tint` (wash) |
|---|---|---|---|---|
| India | `IND` | `#1F5FBF` | `#1A4F9E` | `#D9E7F8` |
| Australia | `AUS` | `#C98A00` | `#8F6200` | `#FAEBC2` |
| England | `ENG` | `#1E3A6D` | `#182F59` | `#D8E0F0` |
| South Africa | `SA` | `#1A7A4C` | `#14613C` | `#D4EFE0` |
| New Zealand | `NZ` | `#2E3440` | `#232832` | `#DDE1E8` |
| West Indies | `WI` | `#7A1F3D` | `#661832` | `#F0D6DF` |
| Sri Lanka | `SL` | `#B86B00` | `#8F5300` | `#F9E2BC` |
| Pakistan | `PAK` | `#136F3A` | `#0F592E` | `#D1EBD9` |
| Bangladesh | `BAN` | `#006A4E` | `#00523C` | `#CFE8E0` |

---

## 2. `data/series_catalog.json`

Lightweight index loaded on startup (< 35 KB). Ordered strictly chronologically from 2001 to 2025/26.

```json
{
  "version": 1,
  "generatedAt": "2026-12-25",
  "count": 25,
  "series": [
    {
      "id": "bgt-2001",
      "order": 1,
      "year": 2001,
      "decade": "2000s",
      "label": "Border-Gavaskar Trophy 2001",
      "shortLabel": "BGT 2001",
      "event": "Border-Gavaskar Trophy",
      "place": "India",
      "date": "February to March 2001",
      "teams": ["India", "Australia"],
      "codes": ["IND", "AUS"],
      "col": ["#1F5FBF", "#C98A00"],
      "txt": ["#1A4F9E", "#8F6200"],
      "tint": ["#D9E7F8", "#FAEBC2"],
      "numTests": 3,
      "winner": "India",
      "winnerIdx": 0,
      "score": [2, 1],
      "result": "India win 2-1",
      "resultType": "decisive",
      "tagline": "Follow-on reversal in Kolkata and a 2-wicket decider in Chennai.",
      "testResults": [1, 0, 0],
      "source": "scorecard-reconstructed",
      "sourceNote": "Pre-Cricsheet classic; exact innings totals, wickets, overs, FOW & player stats verified from official scorecards.",
      "motif": {
        "type": "follow_on_band",
        "label": "Unbroken Day 4 & Harbhajan Hat-Trick"
      },
      "file": "data/series/bgt-2001.json"
    }
  ]
}
```

- `winnerIdx`: `0` (`teams[0]` won), `1` (`teams[1]` won), or `-1` (series drawn).
- `resultType`: `"decisive"` | `"drawn"`.
- `testResults`: array of length `numTests` where each entry is `0` (`teams[0]` won), `1` (`teams[1]` won), `-1` (drawn), or `-2` (tied). Used for Archive Overview sparkline/result chips.
- `source`: `"cricsheet"` (100% Cricsheet ball-by-ball JSON) | `"scorecard-reconstructed"` (pre-Cricsheet verified scorecard totals/FOW/overs) | `"mixed"` (if a series spans partial coverage; avoided where possible).

---

## 3. `data/series/<id>.json`

Full Series Longhand payload consumed by `series_engine.js`. Supports `2`, `3`, `4`, or `5` Tests cleanly.

```json
{
  "id": "bgt-2020-21",
  "fmt": "Series",
  "order": 18,
  "year": 2020,
  "label": "Border-Gavaskar Trophy 2020-21",
  "shortLabel": "BGT 2020-21",
  "event": "Border-Gavaskar Trophy",
  "place": "Australia",
  "date": "December 2020 to January 2021",
  "teams": ["Australia", "India"],
  "codes": ["AUS", "IND"],
  "col": ["#C98A00", "#1F5FBF"],
  "txt": ["#8F6200", "#1A4F9E"],
  "tint": ["#FAEBC2", "#D9E7F8"],
  "winner": "India",
  "winnerIdx": 1,
  "score": [1, 2],
  "result": "India win 2-1",
  "resultHeadline": "INDIA WIN THE SERIES 2-1",
  "openHeadline": "AUSTRALIA V INDIA, FOUR TESTS",
  "source": "cricsheet",
  "sourceNote": "100% Cricsheet ball-by-ball JSON (matches 1223869, 1223870, 1223871, 1223872).",
  "cricsheetIds": ["1223869", "1223870", "1223871", "1223872"],
  "motif": {
    "type": "collapse_fracture",
    "testIdx": 0,
    "innIdx": 2,
    "overStart": 0,
    "overEnd": 21,
    "label": "36 All Out Fracture & Sydney Brick Wall",
    "clue": "Look at Adelaide's 3rd innings (a hairline fracture notch across 21 overs) and the end of Sydney's 4th innings (faint defensive bricks).",
    "revealText": "India's lowest Test total (36/9 ret. hurt in 21.2 overs at Adelaide) bookended by Ashwin & Vihari's 259-ball survival wall in Sydney and Pant's Gabba chase.",
    "secondary": {
      "type": "brick_wall",
      "testIdx": 2,
      "innIdx": 3,
      "overStart": 88,
      "overEnd": 130
    }
  },
  "tests": [
    {
      "n": 1,
      "mid": "1223869",
      "city": "Adelaide",
      "date": ["2020-12-17", "2020-12-18", "2020-12-19"],
      "toss": ["India", "bat"],
      "say": "36 all out. Australia win in three days.",
      "res": "Australia by 8 wickets",
      "w": 0,
      "score": [1, 0],
      "inn": [
        {
          "sd": 1,
          "R": 244,
          "W": 10,
          "dec": false,
          "fo": false,
          "n": 559,
          "o": [
            { "r": 0, "f": 0, "s": 0, "k": 1, "p": [0.412, 0.251, 0.337] }
          ]
        }
      ]
    }
  ],
  "who": [
    [
      ["Labuschagne", [53, 0, 1], [76, 0, 1], [164, 0, 1], [133, 0, 1]]
    ],
    [
      ["Pujara", [43, 0, 1], [20, 0, 1], [127, 0, 1], [81, 0, 1]]
    ]
  ]
}
```

### Field notes for `series/<id>.json`
- `openHeadline`: e.g. `"AUSTRALIA V INDIA, FOUR TESTS"` (precomputed for dynamic 2/3/4/5-Test headers).
- `resultHeadline`: e.g. `"INDIA WIN THE SERIES 2-1"` or `"SERIES DRAWN 2-2"`.
- `tests[k]`:
  - `w`: `0` (`teams[0]` won), `1` (`teams[1]` won), `-1` (drawn), `-2` (tied).
  - `score`: cumulative `[team0Wins, team1Wins]` after Test `k`.
  - `inn[q]`:
    - `sd`: `0` or `1` (batting side index into `teams`).
    - `R`: total runs, `W`: wickets lost, `dec`: declared boolean, `fo`: follow-on innings boolean (`true` if this team batted consecutively after following on), `n`: legal deliveries bowled.
    - `o`: array of overs `{ r, f, s, k, p }`:
      - `r`: runs in over, `f`: fours, `s`: sixes, `k`: wickets in over
      - `p`: `[pTeam0Win, pDraw, pTeam1Win]` (sums to 1.0; last over of a completed won match is `[1,0,0]` or `[0,0,1]`; last over of a draw is `[0,1,0]`; last over of a tie is `[0.5,0,0.5]`).
- `who`: `[team0List, team1List]`. Each row is `[shortName, test0Cell, ..., testNCell]`, where each cell is `null` (did not play) or `[runs, wickets, battedFlag]` (`battedFlag` is `1` if batted in that Test, `0` if played but DNB).

### Supported `motif.type` values (for `series_engine.js`)
Every series has `motif` with `{ type, testIdx, innIdx, overStart, overEnd, label, clue, revealText, secondary? }`. The 14 motif types are:
1. `follow_on_band` — faint golden unbroken horizontal thread across `[overStart, overEnd]`
2. `ankle_plaster` — small subtle crossed plaster mark at `overStart` + hairline margin bracket
3. `reverse_swing_ink` — subtle warm copper sheen along `[overStart, overEnd]`
4. `chase_surge` — faint ascending dotted arc across `[overStart, overEnd]`
5. `brick_wall` — tiny pale-ink brick hatch underneath `[overStart, overEnd]`
6. `collapse_fracture` — subtle hairline fracture notch + ruby tick at `[overStart, overEnd]`
7. `hat_trick_dots` — three tight ruby dots with a tiny arc above `overStart`
8. `one_run_hairline` — razor-thin vertical caliper tick at `overEnd`
9. `concussion_pulse` — faint double concentric pulse ring at `overStart`
10. `spin_spiral` — delicate tiny ink whorl at `[overStart, overEnd]`
11. `marathon_ribbon` — subtle double baseline underline across `[overStart, overEnd]`
12. `rain_curtain` — faint diagonal blue-grey rain hatch across `[overStart, overEnd]`
13. `pace_thunderbolt` — crisp tiny jagged ink streak across `[overStart, overEnd]`
14. `debut_star` — tiny subtle 4-point ink star at `overStart`

`secondary` (optional): `{ type, testIdx, innIdx, overStart, overEnd }` using the same 14 types, when a series has two iconic moments (e.g., BGT 2001 follow-on + hat-trick, BGT 2020-21 36 all out + Sydney wall, Ashes 2019 concussion sub + Headingley 1-wicket stand).

---

## 4. `data/tests_catalog.json`

Index of the 11 curated WTC Finals & Iconic Standalone Tests (including all 3 WTC Finals + both Tied Tests + 6 all-time classic Tests).

```json
{
  "version": 1,
  "generatedAt": "2026-12-25",
  "count": 11,
  "tests": [
    {
      "id": "tied-1960-brisbane",
      "category": "tied-test",
      "categoryLabel": "Tied Test",
      "year": 1960,
      "label": "Brisbane 1960",
      "event": "First Tied Test",
      "place": "Brisbane",
      "date": "9 to 14 December 1960",
      "teams": ["West Indies", "Australia"],
      "codes": ["WI", "AUS"],
      "col": ["#7A1F3D", "#C98A00"],
      "txt": ["#661832", "#8F6200"],
      "tint": ["#F0D6DF", "#FAEBC2"],
      "outcomeType": "tie",
      "winner": null,
      "winnerIdx": -2,
      "result": "Match tied",
      "summary": "WI 453 & 284; AUS 505 & 232. Run out off the penultimate ball of the 8-ball final over.",
      "source": "scorecard-reconstructed",
      "file": "data/tests/tied-1960-brisbane.json"
    }
  ]
}
```

- `category`: `"wtc-final"` | `"tied-test"` | `"classic-test"`.
- `outcomeType`: `"win"` | `"draw"` | `"tie"`.
- `winnerIdx`: `0` (`teams[0]` won), `1` (`teams[1]` won), `-1` (drawn), `-2` (tied).

---

## 5. `data/tests/<id>.json`

Full Iteration 6 Test Match Longhand + Dense Card payload, directly compatible with `5_test.js` & `5b_testcard.js` and generalized for wins, draws, ties, and 3–6 day Tests:

```json
{
  "id": "sydney-2021",
  "fmt": "Test",
  "category": "classic-test",
  "label": "Sydney 2021",
  "event": "Third Test, Border-Gavaskar Trophy",
  "place": "Sydney",
  "date": "7 to 11 January 2021",
  "teams": ["Australia", "India"],
  "codes": ["AUS", "IND"],
  "col": ["#C98A00", "#1F5FBF"],
  "txt": ["#8F6200", "#1A4F9E"],
  "tint": ["#FAEBC2", "#D9E7F8"],
  "toss": ["Australia", "bat"],
  "p0": [0.391, 0.289, 0.320],
  "outcomeType": "draw",
  "winner": null,
  "winnerIdx": -1,
  "result": "Match drawn",
  "resultHeadline": "DRAWN",
  "resultSubline": "NOBODY WINS",
  "finalOdds": [0.0, 1.0, 0.0],
  "target": 407,
  "source": "cricsheet",
  "sourceNote": "100% Cricsheet ball-by-ball JSON (match 1223871).",
  "cricsheetId": "1223871",
  "days": [
    { "overs": 55, "rain": [7.17, 35], "wear": 0.0 }
  ],
  "inn": [
    { "sd": 0, "R": 338, "W": 10, "dec": false, "fo": false, "n": 106 }
  ],
  "overs": [
    {
      "i": 1, "sd": 0, "o": 0, "g": 0, "day": 1, "slot": 0,
      "w": "Bumrah", "r": 0, "d": 6, "f": 0, "s": 0,
      "k": [], "bt": ["Pucovski", "Warner"],
      "R": 0, "W": 0, "sc": [["Pucovski", 0], ["Warner", 0]],
      "m": 1, "p": [0.39, 0.29, 0.32], "lead": 0
    }
  ],
  "stay": [
    { "p": "Pucovski", "l": 0, "i": 1, "sd": 0, "a": 0.0, "z": 34.167, "out": 1, "r": 62, "b": 110 }
  ],
  "bat": [
    [
      ["Pucovski", 62, 110, 4, 0, "lbw", ["Saini", ""]],
      ["Hazlewood", null]
    ]
  ],
  "bowl": [
    [
      ["Bumrah", 150, 66, 2, 7]
    ]
  ],
  "wallMode": "wall",
  "wallTitle": "THE WALL",
  "wallNotes": [
    "The last 42.4 overs. A brick is a ball.",
    "225 without a run, 62 runs, no wicket."
  ],
  "wall": [],
  "snap": {},
  "events": [
    ["ball", 80, "", "assumed"]
  ],
  "caps": [
    [54, "Stumps. 166 for 2."]
  ],
  "wallcaps": [],
  "open": ["Australia win the toss and bat."],
  "end": ["487 dots today. Not one of them wasted."],
  "full": { "Smith": "SPD Smith" }
}
```

### Generalized Test Engine Rules (`5_test.js` & `5b_testcard.js`)
- **`outcomeType` & `finalOdds`**:
  - `"win"`: `finalOdds` is `[1, 0, 0]` (`winnerIdx === 0`) or `[0, 0, 1]` (`winnerIdx === 1`). Background washes with `M.tint[M.winnerIdx]`. Headline is `M.resultHeadline` (e.g. `"INDIA WIN"`, `"AUSTRALIA WIN"`), subline is `M.resultSubline` (e.g. `"BY 3 WICKETS"`).
  - `"draw"`: `finalOdds` is `[0, 1, 0]`. Background splits horizontally between `M.tint[0]` and `M.tint[1]`. Headline is `"DRAWN"`, subline `"NOBODY WINS"`.
  - `"tie"`: `finalOdds` is `[0.5, 0.0, 0.5]` (3-part win/draw/win bar ends dead-even 50% / 0% / 50% with zero draw slice!). Background splits cleanly between `M.tint[0]` and `M.tint[1]`. Headline is `"TIED"`, subline `"LEVEL AFTER FOUR INNINGS"`.
- **`wall` & `wallMode`**:
  - When `wallMode === "wall"` and `wall.length > 0` (e.g., Sydney 2021): renders the full flying-bricks wall phase identically to Iteration 6, using `wallTitle`, `wallNotes`, `wall`, `wallcaps`, `snap`.
  - When `wallMode === "none"` (`wall: []`): skips the brick-wall squeeze (`M.sq = M.done`), plays all overs linearly through the final over, and renders a clean Match Key / Summary block in the bottom-right card space instead of `THE WALL`.
- **`days.length`**: Can be 3, 4, 5, or 6 (e.g. WTC 2021 Final had 6 days with Reserve Day; Day 1 & Day 4 washed out with `overs: 0` or rain-only). Engine should compute `yF(d, e)` and `cardT.rh` dynamically from `M.days.length` (e.g., `rh = Math.min(136, Math.floor(680 / M.days.length))`) and safely handle days with `overs === 0` (washout days)!
- **`target`**: Present (positive integer) whenever there is a 4th-innings chase target; `null` if match ended before 4th innings.
- **`bowl` tuple**: `[shortName, legalBalls, runsConceded, wickets, maidens]`.
- **`bat` tuple**: `[shortName, runs, balls, fours, sixes, dismissalKindOrNull, [bowler, fielder]OrNull]` or `[shortName, null]` for DNB.
- **`overs[k].k`**: array of `[batterShortName, runs, dismissalKind, ballsFaced]` for each wicket in that over.

---

## 6. Bowling layer (added 2026-12-25)

Built by `scripts/bowling_layer.py`, drawn by `web/engine/bowling.js`, recounted by `check_bowling()` in `scripts/check_data.py`.

- `bowlers` (series and tests): `[team0List, team1List]`, each row `[shortName, initials, style, fullName]`, in order of first over. `style` is `"seam"`, `"spin"` or `"other"` (mixed or very occasional). Styles are a hand-made table, not Cricsheet data; the build stops on a bowler who is not in it.
- Per innings (`tests[k].inn[q]` in a series, `inn[q]` in a Test):
  - `b` (series only): for each over, the index into `bowlers[1 - sd]` of the bowler who started it; `-1` = not recorded. Tests use `overs[k].w`, `""` = not recorded.
  - `x`: special overs `[overIndex, wickets, hatTrick]` with 2+ wickets (run outs count, retired hurt does not) or a hat-trick completed.
  - `nb`: overs where a new ball starts (`0`) or falls due (`80`, `160`, ...). Cricsheet does not record when it was actually taken. 1960 and 1986 have only `0`.
  - `z` (optional): collapse `[firstOver, lastOver, wickets, runs]`, at least 6 wickets for at most 20 runs, counted from the fall of the first of them.
  - `rec: 1`: reconstructed innings. Its runs per over are synthetic, so the run-rate wash is drawn flat at the true innings average and only documented overs name a bowler. `bpo` = balls per over when not 6.
- Never fill in a bowler for a reconstructed over by guesswork: until 2026-12-25 the build invented that order and credited Harbhajan's hat-trick over to Ganguly.

## 7. Ball-by-ball layer for the Pulse (added 2026-12-25)

In every Test with `"source": "cricsheet"`; drawn by `web/engine/pulse.js` and `web/engine/detail.js`. A Test without `balls` uses the Longhand film and the old card.

- `people`: short names, indexed by `balls`.
- `balls`: one row per delivery, `[total, bat, wickets, illegal, striker, nonStriker, bowler, out, conceded]`. `illegal` is `0` none, `1` wide, `2` no-ball; `out` is `-1` when nobody is out; `conceded` is what counts against the bowler.
- `days[k].early`: `"RAIN"` or `"BAD LIGHT"`, play that ended early.
- `gabba-2021` takes its win odds from `series/bgt-2020-21.json`.
- `check_data.py` recounts every ball against the scorecard and compares the score at each close of play (`CLOSES`).
- Corrected on 2026-12-25: day breaks of Edgbaston 2005 (80/83/90/21 overs), Durban 2019 (76/82/70/58) and Headingley 2019 (53/85/91/54), and a rain break at the start of day 2 of the 2021 WTC Final that never happened.
- The series film ends by turning letters into bars, one per over. In a reconstructed innings (`rec`) every bar has the innings average, because its runs per over are not known.

## 8. The Tests inside the series (added 2026-12-25)

- `series_catalog.json` has `matches` per series: `{id, city, year, res, w}` for each Test. `id` is a file in `data/tests/`, or `null` when only the scorecard survives. Five Tests use their standalone file (`edgbaston-2005`, `durban-2019`, `headingley-2019`, `sydney-2021`, `gabba-2021`), plus `kolkata-2001`; the other 87 are `<series id>-<number>`.
- Those 87 have `"category": "series-test"` and `"rows": "innings"`: `days` holds one entry per innings, not per day. Cricsheet does not record when a day ended. Never guess day breaks; use `CLOSES` in `check_data.py` when they are known from a source.
- Win odds are the same as in the series. `sydney-2021` keeps its own, and the series shows those.
- `caps` are written by `auto_caps()` and every number in them is recounted by `check_captions()`.
- Someone who retires hurt (Cricsheet: `retired hurt`, `retired not out`) is not a wicket and not credited to the bowler. `inn[].ret` counts those who never came back; with nine wickets down the side is all out and `W` is `10`. Fixed on 2026-12-25: Lord's 2015 (254/2, not 254/3), Adelaide 2024 (26/0, not 26/1), Adelaide 2020 (Cummins 4 for 21, not 5), and one wicket too many during Sydney 2009 and Brisbane 2024.

## 9. Tier 2 and the local library (added 2026-12-25)

- `tests_catalog.json` entries carry `tier`: 1 for the 11 curated Tests, 2 for the ones listed in `main/library/tier2.txt`. All 25 series are Tier 1.
- Tier 2 and library files have the format of section 8 (`rows: "innings"`, counted captions) with `category: "more-test"`. Nothing in them is written by hand: the closing line is result, top score and best bowling.
- `light`: the two team colours on the dark monitor. Where two sides look alike (Pakistan and Bangladesh, for example) one takes a second colour, on paper too (`kits()`).
- **Lost time in a drawn Test:** the win-chance model counts down from 450 overs, but a drawn match ended when time did. The overs not bowled are taken off with the fourth power of the share of the match gone, so the clock reaches zero with the last over. This uses the known length of the match. It is not applied to Tier 1.
- **Women's Tests:** 400 overs instead of 450, the first innings read on the 450 scale. The model learned from men's Tests only; the summary says so.
- **Held back** (in the index with the reason, no film): fewer than three innings, penalty runs outside any ball, two wickets on one ball, and the Test awarded at The Oval in 2006.
- A bowler whose style is not known is grey ("other") in the library and stops the build in the atlas.
- `web/lab/library/` is local and tailnet only.
