# Long-form documentary scripts — 2026-12-09 (owner brief)

Owner: two viral, trending but **evergreen** long-forms per channel, with value for the viewer (not a news blip),
a stellar hook, emotional depth, a like/subscribe CTA, SEO titles built in. Built by an outside team ("grok bot").

| File | Channel | Story | Runtime | Primary SEO title |
|---|---|---|---|---|
| PX-A-move-37.md | PARADOCS10X | AlphaGo's Move 37 vs Lee Sedol's Move 78 | ~8.9 min | AlphaGo Move 37: The Move No Human Would Play (Lee Sedol vs AI) |
| PX-B-euv-machine.md | PARADOCS10X | ASML's EUV machine, the chokepoint under every AI chip | ~8.7 min | The ASML EUV Machine: How Every AI Chip Is Made (50,000 Tin Drops a Second) |
| TMI-A-janitor-millionaire.md | TMI | Ronald Read and Grace Groner, secret millionaires | ~8.7 min | The Janitor Millionaire: How Ronald Read Secretly Built $8 Million |
| TMI-B-lottery-winners.md | TMI | Jack Whittaker, the "70%" myth, the real research | ~8.8 min | Why Lottery Winners Go Broke: The 70% Myth and the Real Data (Documentary) |
| TMI-C-index-fund-40-percent.md | TMI | Enron's 401(k)s, and the S&P 500's top 10 at ~40% | ~8.6 min | Your Index Fund Is 40% Just 10 Stocks. Here's What That Means for Your 401(k) |
| TMI-D-saylor-bitcoin-mstr.md | TMI | Saylor's 2000 cliff, the bitcoin machine, the Dec 2026 crash | ~8.6 min | Michael Saylor Bet Everything on Bitcoin. Then It Fell Below His Price. |
| TMI-E-300k-this-market.md | TMI | $300K in 5 years: the honest math (the market does ~16%) | ~8.6 min | How to Get to $300,000 in 5 Years (The Honest Math) |

Runtime is measured from the narration word count at the PX voice's ~166 wpm. Chapters are timed from each
chapter's word position, so they should land within a few seconds. Re-time them from the real VO before upload.

## Notes for the build team
- **Every script carries:** its SEO package (title A + two test titles, vidIQ keyword table, description opener,
  tags, chapters), an A/B thumbnail brief, a retention map, the full VO with `[VISUAL]` direction, a mid and an
  end CTA, a debate question (= the pinned comment = the description's last line), and a graded fact table with a
  "Not used" list.
- **Quotations are paraphrased on purpose.** Primary sources are unreachable from our side, so nothing is set as a
  verbatim on-screen quote. If you add one, verify it against the primary source first.
- **CTAs are spoken, once mid and once at the end, after an emotional payoff.** No subscribe animations or button
  graphics (house style). The owner asked for the CTA, so it goes in; how it's delivered stays on-brand.
- **PX:** documentary grammar (`CLAUDE.md`): datelines, a timeline or clock, receipts, a two-sided close. No
  financial disclaimer (no ticker or valuation). Sourcing strip on frame. No logos; plain text name-tags.
- **TMI:** `Educational only. Not financial advice.` on screen for the first 4s and on the end card; the full
  `DISCLAIMER.md` text in the description, with the named-person line above it. Zul hosts (reactions only),
  never redrawn: poses from `engine/zulsheet/poses/`.
- **Faceless:** real people appear only in genuine archival footage (e.g. the 2016 match), never as presenters.
  TMI-B: no images of Brandi Bragg; no cause of death.
- **All four clear 8:00 (mid-roll eligible), extended 2026-12-09.** Measured at 166 wpm they run 8.7–8.9 min; at a
  brisk 175 wpm the shortest is 8.3 min. Re-time chapters from the real VO and keep the master over 8:00. Additions,
  each fact-checked:
  - PX-A: Go in sixty seconds (the rules).
  - PX-B: "not every layer, and the next machine" (EUV on critical layers only, High-NA 0.55).
  - TMI-A: a third case, Sylvia Bloom, plus a $100/month line and a fifth rule (automate).
  - TMI-B: a second case, Abraham Shakespeare, plus a seventh playbook rule.

## Added 2026-12-11: TMI set (C, D, E)
- Owner: "another long form that's trending" + "a bitcoin and MSTR story too" + "how to get to 300k in this market".
  The three link to each other: C (what's inside your fund) → D (concentration taken all the way) → E (the plan).
- **TMI-D is price-sensitive.** Prices and holdings are as of 4–10 Dec 2026 and labelled on screen. Re-check bitcoin,
  Strategy's latest 8-K and the MSTR close before posting. Re-record 0:00 and the December section if bitcoin has moved >15%.
- TMI-D carries the crypto line from DISCLAIMER.md above the verbatim disclaimer. No buy/sell/hold call anywhere.
- Tools: `build_page.py` rebuilds scripts.json for the binder; `retime.py <dir>` re-times chapters from word positions.

## Added 2026-12-12: four more (PX-C, PX-D, TMI-F, TMI-G)
| File | Channel | Story | Runtime | Primary SEO title |
|---|---|---|---|---|
| PX-C-xz-backdoor.md | PARADOCS10X | The xz backdoor, caught by half a second | ~8.5 min | The xz Backdoor: How One Engineer and Half a Second Saved the Internet |
| PX-D-attention-paper.md | PARADOCS10X | "Attention Is All You Need": the T in ChatGPT, and all 8 authors leaving Google | ~8.5 min | The Paper That Created ChatGPT: "Attention Is All You Need", Explained |
| TMI-F-minimum-payment-trap.md | TMI | $5,000 at 22.36%: 19 years and $8,241 on minimums; the CARD Act box; the way out | ~8.5 min | The Minimum Payment Trap: How $5,000 Becomes 19 Years of Debt |
| TMI-G-social-security.md | TMI | Ida May Fuller's $22.54; 2032 means 78%, not zero; the claiming ladder 62/67/70 | ~8.5 min | Is Social Security Running Out? What Actually Happens in 2032 |

- vidIQ credits were exhausted (1 left, resets 2027-01-03), so the keyword volumes for these four are marked "not
  measured" where they weren't already measured this week. Measure after the reset and re-rank the A/B/C titles.
- TMI-F rate (22.36%) and TMI-G Trustees figures are dated: refresh the APR at build; the Trustees update each year (~June).

## Published binder = the current build batch only (2026-12-12)
The binder page now shows only the batch being sent to the build team: PX-C, PX-D, TMI-C, TMI-D, TMI-E, TMI-F, TMI-G. All other
scripts stay in this folder. To publish a different set:
`python3 reference/longform-scripts-2026-12-09/build_page.py reference/longform-scripts-2026-12-09/scripts.json --only px-c,px-d`
(omit `--only` for all eleven), then republish index.html with scripts.json.
