# Round Notes

A coach has ten minutes after a practice set. Which opening is worth rehearsing again, and which one fell apart as soon as the other side changed its routine?

Round Notes gives two coaches the same fictional practice log to discuss. One can look for an alternative route. The other can review how predictable their own opening was. A saved Markdown note keeps the observations, the proposed drill and the condition for stopping it together.

All four teams, the two floor plans and all 768 rounds were invented for this exercise. This is a stand-alone post-session teaching aid. It has no player profiles, match imports, live feeds, accounts, tracking, uploads or connection to a game. The scripted examples make different outcomes easy to inspect. They tell us nothing about how real teams play.

## Try it

[Open Round Notes](https://round-notes-practice.pages.dev/) in a current browser. The source link and the MIT terms are at the foot of the page.

To run it locally, serve the `site` directory with a static HTTP server. For example, with Python 3.9 or later installed, run this from the root of the repository.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

Open [the local practice log](http://127.0.0.1:8080/) in a current browser with JavaScript enabled. Opening the HTML file directly can block loading the log. No build or package install is needed.

1. Start in **Opposition**. Copper Kites set a trip sensor at Tide gate in 27 of 36 earlier rounds. Session 04 shows eight in 12. The arrow offers a rehearsal through Dry dock. Its counts were three in 36 and one in 12. A low count is no guarantee of free passage.
2. Choose a letter on the plan or a lane row. The round strip switches to that lane, while the original check stays fixed. Use Tab, Enter or Space to operate the plan by keyboard.
3. Switch to **Our side** to design a variation on the same opening. **Save note** downloads a Markdown file. Nothing is submitted.
4. Open **Track record**. Filter to **Dropped off** and select a team. The earlier lane is still visible, but the route disappears. Follow **Back to track record** to return to the filtered list.

## What the counts mean

The unit is one logged round. An event counts through 30 seconds inclusive. Repeated placements on one lane in a round count once. One round can contribute to two lanes, so the three counts need not sum to the denominator. The long rifle view uses full buys only. Unlogged rounds never enter the denominator.

For each team, exercise, side and signal, the log checks session 02 against 01, then 03 against 01–02, then 04 against 01–03. It chooses the busiest earlier lane before inspecting the next session. A check needs at least two earlier sessions, 16 eligible earlier rounds, six eligible later rounds, one earlier leader and at least half of those earlier rounds on that lane. The first comparison shows why a one-session read is set aside.

The reference is a beta-binomial distribution for the later sample size. A uniform prior gives posterior parameters of one plus the earlier hits and one plus the earlier misses. The endpoints are the smallest counts reaching the 5th and 95th cumulative percentiles. The model assumes exchangeable observations. A team deliberately changing its routine can break that assumption.

| Later count | Label |
| --- | --- |
| Below the lower bound | Dropped off |
| Above the upper bound | Stronger |
| Inside the bounds and at least half the later rounds | Repeated |
| Inside the bounds and fewer than half | Mixed |

For a repeated or stronger read, **Opposition** draws a route only when the earlier leader is selected. Alternatives must have fewer hits in both sets. The lowest earlier count wins, with A, B, C as a tie-break among alternatives. This is a practice prompt. None of the counts estimate win probability.

## Reproduce the exercise

Use Python 3.9+ and Node.js 22+ from the repository root. Both tools use only their standard libraries.

```sh
python3 tools/build_fixture.py --check
node --test
node tools/records.mjs | python3 tools/audit.py
```

The first check rebuilds the fixture in memory. To replace the working copy of `site/rounds.json` with freshly generated examples, omit `--check`. The tests cover thresholds, duplicate placements, held-out sessions, notes and route selection. The last command recomputes all 144 comparisons from the round log in Python and checks each field against the browser's analysis module.

The original drawings, exercise data, source and documentation are distributed under the [MIT license](LICENSE).
