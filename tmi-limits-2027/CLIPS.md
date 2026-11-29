# CLIPS — tmi-limits-2027

Sourced by the `clip-scout` agent rules (`.claude/agents/clip-scout.md`). Each clip
scored 0–3 on **L**iteral · **S**pecific · **M**otion · **C**lean. Ship at 9/12 with C = 3.

| Time | Line | Clip | Tier | L S M C | Total | Why |
|---|---|---|---|---|---|---|
| 0.00–6.96 | "$25,500 … up a thousand dollars" | `E1` elevator floor counter climbing (Stock 179035383), sharp band over its own blur | 2 | 1 2 2 3 | **8 — UNDER** | Reads as "counting up", but the reel's push-in stops the digit reading as a number. **Fix: tier 1**, the IRS release with `$25,500` marked (`IRS-LIMIT` in clips.spec.json). Runs on the owner's Mac |
| 6.96–11.04 | "The IRA limit? … It didn't move." | `S1` stalled traffic, brake lights through rain (548096197) | 2 | 2 2 2 3 | 9 | Going nowhere, literally |
| 11.04–17.87 | "rise in $500 steps … one step is 2%" | `LS` feet climbing concrete stairs, low angle (436755179) | 2 | 3 2 3 3 | 11 | The step *is* the metaphor |
| 17.87–20.22 | "On an IRA, it's nearly seven" | `K1` glass roof (193781283) under the 2% vs 6.7% versus card | 2 | 2 2 1 3 | 8 — UNDER | The chart carries this beat; the plate is texture. Accepted because the figure is on screen |
| 20.22–22.52 | "So the IRA stalls more often" | `S1` again | 2 | 3 2 2 3 | 10 | "Stalls", shown |
| 22.52–23.77 | "But here's the catch." | `M1` mousetrap snapping shut (757662783), the snap timed to the word *catch* (plate 2.72s) | 2 | 3 3 3 3 | **12** | A visual pun read in under a second |
| 23.77–28.47 | "only 14% of savers hit last year's limit" | `C1` overhead commuters streaming into work (509929942) under the 14% vs 86% card | 2 | 2 2 2 3 | 9 | Savers, as a crowd |
| 28.47–31.07 | "the ceiling isn't the problem" | `K1` camera on a glass ceiling | 2 | 3 3 1 3 | 10 | The line, literally |
| 31.07–32.26 | "The paycheck is." | `B1` hands sorting a stack of bills (396670555), no face | 2 | 2 2 2 3 | 9 | Where the paycheck goes |
| 32.26–35.70 | "check … what your employer matches" | `O1` legs of colleagues walking into the office (115483961) | 2 | 2 1 2 3 | 8 — UNDER | Employer, but generic. **Fix: tier 1**, a plan-match explainer page with the match line marked |

**Three lines under 9.** Two have a tier-1 fix specced and ready, but this cloud container
cannot run it: irs.gov and the other news hosts are refused by its proxy (probed 2026-11-29).

## Rejected (and why)
- `LJ` coins dropping into a glass jar · `LK` coin stacks · `LH` fanned cash · `LC`
  calculator over a pie chart · `LP` hand signing a contract. Licensed and graded for
  the first cut; **the owner rejected them as weak, and they were**. They fit any
  finance video, which is why they fit none. All are banned as clichés in clip-scout.
- ATM withdrawal (536517245): about withdrawing, not saving.
- Paper shredder (794817090): too negative for an educational close.
- Shibuya crossing (243647877, 309687096): a real, identifiable location, with faces at that height.
- "Empty wallet" and "stopped escalator": no usable results in Stock.

## Tier 1 — screen recordings, specced in `clips.spec.json`
Run on the owner's Mac (open network):
`node engine/screenrec.js tmi-limits-2027/clips.spec.json tmi-limits-2027/plates 30`.
The recorder refuses any page that does not visibly show the figure, and writes
provenance to `plates/clips.json`.
