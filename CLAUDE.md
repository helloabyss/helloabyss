# helloabyss — faceless finance YouTube Shorts

Repo holds scripts, shot lists and production records for a **faceless YouTube money
channel**. Video is generated with HeyGen; the repo is the durable record.

## Before writing any script

**Verify every factual claim with a web search first.** This channel publishes finance
content people may act on. Never script from memory — regulatory dates, ticker figures and
market-share numbers change. Record each claim in a fact table in `SCRIPT.md` with a
confidence level, and mark analyst estimates as estimates, never as market prices.

Include the disconfirming data. An explainer that admits where the thesis is weak is both
more honest and better content than a promo.

## Compliance is per channel, not per repo

This file began as a single money channel and the compliance rules were written for it.
There are two channels now, and applying the finance rules to both put **"Educational only.
Not financial advice."** on a video about AI benchmark pass rates. Nobody trades off a
benchmark score; a disclaimer with nothing to disclaim reads as boilerplate and costs
credibility on a channel whose whole pitch is accuracy. Corrected 2026-10-25 by the owner.

**The Meticulous Investor (money) — always, no judgement call:**
- On-screen card in the first 4 seconds: `Educational only. Not financial advice.`
- The full `DISCLAIMER.md` text in the description, verbatim. Both are required; neither
  replaces the other. `DISCLAIMER.md` holds the extra lines for options, crypto and videos
  naming a real person.

**PARADOCS10X (AI/tech) — only when the video gives a viewer something to trade on.**
Apply the test: does it name a ticker, value a company, quote a share price, or imply
buy / sell / hold? If yes, it carries the full money-channel treatment. If no — a
benchmark, a chip process, a robot, a launch — it carries **no financial disclaimer at
all**, because there is no financial claim.

What it carries instead is an **on-frame sourcing strip**, which is the thing that actually
earns trust here: what the figures are, and how good they are. For example
`Secondary reporting · sources in description`. The competitor teardown in
`reference/GROK-BOT-TEARDOWN.md` prints sourcing on the frame and it reads as more
rigorous than a legal card, not less.

## House style — apply to every short

**Read `STYLE-GUIDE.md` and build the brief from its template.** It is the channel's
locked visual identity. Summary of the non-negotiables:

- **Imagery-first, three-layer stack.** Cinematic photographic imagery is the BASE layer,
  motion graphics over it, type and captions on top. Never typography on abstract
  backgrounds — that was tried and rejected.
- **Faceless.** No avatars, no presenters, no identifiable people, ever.
- **No real corporate logos or badges.** Use plain text name-tags.
- **Three-colour editorial palette** — near-black, white, one red accent. Imagery graded
  dark and desaturated. No neon, gradients, sparkles or emoji.
- **Dramatic motion**, but from camera and animation, not decoration.
- **No clickbait.** No subscribe animations, no "what they don't want you to know" CTAs.
  Close on something the viewer can act on.

## Long-form

`STYLE-GUIDE.md` is written for Shorts and its pacing rules break at length.
**For anything over ~2 minutes, read `LONGFORM-GUIDE.md`** — 16:9, a 16-beat spine,
~166 wpm, ~66 words per scene, and its own brief template. The hard rules (faceless, palette,
no logos, compliance card, mandatory counter-evidence) are unchanged at any runtime.

## Fixed production settings

**The narrator is the same person in every video, whatever the format.**

| Setting | Value |
|---|---|
| **PARADOCS10X narrator** | **From 2026-11-29: ElevenLabs `eleven_v3`, voice `AyRP76uqZQgTZhqjfr3D`** (the playbook's PX voice, owner's instruction). Previously Alex Wright (HeyGen `0db3abd83c74452fb2460b0dd113daad`) |
| **TMI narrator** | **Alex Wright**, or **Sheldon** — a HeyGen voice. Sheldon does not surface through `list_voices` (the `search`/`voice_type` filters are ignored and it returns the public list); get the id from the HeyGen app |
| **Aaron** | `ESDuPqgyZIDDVZTlIrH7` (ElevenLabs). **Not the channel voice.** Used on the stickman long-form; superseded |
| **Channel host** | **Zul** — see `CHARACTER-ZUL.md`. Code in `engine/zul.py`; never drawn by hand |
| HeyGen style | Economist — `e7f9a12679ec426099db7646b70a4639` |
| Mode | `chat` (revisable — send follow-ups into the session) |
| Orientation | `portrait` (9:16) for shorts · `landscape` (16:9) for long-form |

✅ **Narrator settled 2026-10-25 by the channel owner: Alex Wright for PARADOCS10X.**
This file previously recorded Aaron as the locked narrator and called a second voice "a
defect, not a choice." That was wrong and it caused a real misbuild — a short was narrated
in Aaron on the strength of this line. **Alex Wright is the PARADOCS10X voice.** Use HeyGen
`create_speech`, which also returns **word-level timestamps** — true forced alignment, which
is what the Shorts cutting rhythm (a cut every 1.2–1.8s) needs.

Keep style, voice and host constant across videos so the channel reads as one series.

## Known environment constraints

- **HeyGen CDN egress is blocked** (`files2.heygen.ai`, `resource2.heygen.ai`, and also
  `static.heygen.ai`, which holds scene background images). Renders and stills cannot be
  downloaded or watched from here. Always report a render as *complete, not verified*, and
  give the user a verification checklist.
- **Primary sources are DNS-blocked, not just 403.** Verified 2026-10-25: `WebFetch` returns
  `getaddrinfo ENOTFOUND` for arxiv.org, metr.org, dailycal.org and others. Only server-side
  web search works, so nothing can be graded CONFIRMED. Corroborate across independent
  outlets and record the conflicts — a single search's headline number was wrong by 10x on
  2026-10-25 and re-checking is what caught it.
- **YouTube egress is blocked** (`www.youtube.com`, `googleapis.com`) — verified 2026-09-09.
  Source videos cannot be fetched, watched or transcribed directly. The only server-side
  routes are vidIQ (`vidiq_video_transcript`, 5 credits) and Higgsfield
  (`video_analysis_create`, accepts a YouTube URL) — both need credits.
- ~~**HeyGen `create_speech` needs separate `api` credits**~~ — **CORRECTED 2026-10-21. It
  works.** Called on the `creator` plan today and it returned audio **plus word-level
  timestamps**. A detached VO stem IS available. The word timestamps are the valuable part:
  they give true forced alignment of picture to narration, which no other route here does.
  (Narrator policy is unchanged — Aaron is the channel voice. Alex Wright is the shorts
  strand and adding it to a long-form would deepen the two-narrator defect, not fix it.)
- **The blocked HeyGen CDN can be routed around.** `resource2.heygen.ai` still 403s on
  CONNECT, but ElevenLabs will fetch it server-side: `creative_attach_reference_file`
  with the HeyGen URL → `creative_get_available_assets` → download the `preview_url` from
  `storage.googleapis.com`, which **is** reachable. Verified end to end 2026-10-21.
- ~~**Higgsfield's CDN is blocked, so generated plates cannot be downloaded here**~~ —
  **SOLVED 2026-10-26, verified end to end.** `d8j0ntlcm91z4.cloudfront.net` still 403s on
  CONNECT, but the same ElevenLabs bridge that rescues the HeyGen CDN works on it, with one
  extra step, because a *video* asset's `preview_url` is only a poster frame:
    1. `creative_attach_reference_file` with the cloudfront URL → `asset_id`
    2. `creative_create_flow` → `creative_add_flow_asset_node` (modality `video`)
    3. `creative_add_flow_node` type `composition`, model `eleven_composition`,
       `connect_from` the asset node — **0 credits**, confirmed with `estimate_only`
    4. `creative_run_flow_nodes` → poll → take `media[].master_url` (`content.mp4`),
       NOT `preview_url`, and curl it from `storage.googleapis.com`
  Round trip is about 90 seconds for a 5s 720p clip. **This makes Higgsfield B-roll
  generation fully usable**, which changes the shot-sourcing strategy: the exact shot a
  narration line needs can be generated rather than hunted for in stock.
- **Higgsfield: 0 credits** (plan `starter`). Unusable for B-roll or video analysis.
- **ElevenLabs can mux audio onto video, in-session and free.** A `composition` node takes a
  video input plus audio inputs and returns a single **H.264 + AAC MP4** — verified 2026-10-05 on
  an 8-minute 1080p render, **0 credits**, ~7 min for a 92 MB WebM source. Upload with
  `creative_create_asset_upload` → HTTP PUT → `creative_finalize_asset_upload` (200 MB cap);
  WebM in, MP4 out. **This removes the need for CapCut as a mux step.** Two caveats: each audio
  source gets **its own track starting at 0** (so sequential VO parts must be concatenated into
  one file first — no `set_clip_property` is exposed to offset them), and the signed download
  URLs expire after 2 hours.
- ~~**Anything involving audio must go server-side**~~ — **CORRECTED 2026-10-21.** Playwright's
  bundled ffmpeg is indeed crippled (two muxers, no audio codecs), but it is not the only one:
  `pip install imageio-ffmpeg` puts a full static **ffmpeg 7.0.2** on the box with `libx264`,
  `aac` and an mp3 decoder. PyPI is in the proxy's `noProxy` list so it installs directly.
  Audio mux, loudness normalisation and H.264 MP4 output are all local now, in one pass.
  **Note:** two interpreters exist here — install with `/usr/local/bin/python3 -m pip` so the
  default `python3` can find it.
- **vidIQ: 96 credits** re-measured 2026-10-25, later the same day (95 renewable of 150 + 1
  add-on of 60; resets 2026-11-03). It read **101** earlier on this same date — five credits
  went somewhere unlogged between the two reads. **Measure, never remember.**
  Affordable again. **Observed costs today:** `vidiq_channel_analytics` **5**,
  `vidiq_channel_videos` **5**, `vidiq_user_channels` **0** (the tool's own docs say 0 — this
  repo previously listed it as unverified), `vidiq_balance` **0**.
- **HeyGen: 1,571 premium credits**, plan `creator`, re-measured 2026-10-25 (resets 2026-11-15).
  Was listed as 600 on 2026-10-21; measure, do not trust this line.
  Was 54 on 2026-09-09. **Higgsfield: 350.57**, plan `starter` — the "0 credits, unusable"
  line below is stale; B-roll generation is affordable again, though note its CDN
  (`d8j0ntlcm91z4.cloudfront.net`) 403s on CONNECT, so generated plates cannot be
  downloaded here. The old figure:
  ⚠️ **A long-form render appears to cost ~45 credits and can fail with no error message,
  consuming them anyway** — see `paradocs-longform-2/PRODUCTION.md`. At this balance there is
  roughly **one** long-form attempt left. Shorts are cheap by comparison.
- **`create_video_agent` prompt cap is 10,000 characters**, which limits a single-call verbatim
  long-form to ~1,350 words (~8 min). See `LONGFORM-GUIDE.md`.
- **A ~1,350-word / ~8-minute landscape generate-mode render FAILED** on 2026-09-09 with
  `failure_code: null` and `failure_message: null`, minutes after two ~150-word portrait renders
  succeeded. Long scripts through this API path are **not proven**. Do not promise a long-form
  runtime without testing at a small size first.
- **HeyGen chat mode is currently unusable** — verified 2026-09-09. Sessions are accepted and
  appear in `list_video_agent_sessions`, but `get_video_agent_session` returns 404 for **every**
  session, new and old alike, so the blueprint-approval step cannot be reached. Credits are not
  the cause. **Fall back to `mode: generate`**, which returns a real `video_id` immediately and
  is trackable via `get_video`. Note `bulk_video_statuses` reports `not_found` for a freshly
  created video while `get_video` correctly reports `pending` — trust `get_video`.
  Generate mode skips blueprint approval, so **harden the prompt before firing**: state the
  caption requirement on its own line, ban typography over flat colour explicitly, and make the
  palette absolute.
- **What works on this channel's SHORTS**, measured 2026-10-25 (`vidiq_channel_videos`,
  format=short). Of 14 shorts since September, exactly one cleared 1,000 views: *Tesla
  Roadster: 0-60 Under 0.9s, Half the Range* — **27s, 2,960 views, breakout 23.4**.
  Everything else ran 3–521. The winner is the only title carrying **a named thing, one
  hard number, and the cost that number hides**, and it is also the shortest; the dead
  ones cluster at 38–58s behind vague category titles ("Compute Maxing" 10 views, "THE SI
  AGENT RACE" 3). Same shape as the long-form breakout DOTS VS GROK BOT. **Build shorts to
  that shape and keep them under ~40s.**
- vidIQ thumbnail scores penalise low saturation and reward vibrancy. That conflicts with
  this channel's editorial palette. **Do not chase the score** at the cost of the identity.

## The host

**Zul hosts The Meticulous Investor — the money channel — and only that channel.**
**He appears WITHOUT the beanie** (owner, 2026-10-25): full afro, glasses, white polo.
Pure black and white, so the one red accent stays the only colour in frame. Poses come
from `engine/zulsheet/poses/nb-*.png` via `engine/zulpose.py`, never redrawn.
Corrected 2026-10-25 by the channel owner. Read **`CHARACTER-ZUL.md`** before drawing him;
he is locked the same way the palette is, built by `engine/zul.py` and positioned by the
centre of his head, model sheet `engine/zulsheet/`.

**PARADOCS10X has no host and no stickman.** It is imagery-first: real footage as the base
layer, graphics over it, type on top, per `STYLE-GUIDE.md`. The stickman engine is for the
money channel. Reaching for it on a PARADOCS10X short produced a white-background slide
deck that was rejected — the tool was wrong for the channel, not just for the format.

## Build to the owner's playbook — `reference/build-playbook/`

The owner supplied his own build playbook on 2026-10-27, from two finished PX
Shorts. **It is the standard; match it.** It is stricter than anything this
repo had, and reading it immediately found two defects in a cut that had just
passed my own gate: captions sitting below the y1535 safe line (under the
Shorts UI) and 12 words on a frame against its ceiling of 8.

What to copy, not just admire:

- **One document set per video**, same filenames every time: `package.md`
  (context, files, upload settings, credits), `script.md`, `numbers.md` (every
  on-screen figure with its source, plus a "Not used" list), `TOOLS_USED.md`
  (every tool, its credits, and what was deliberately skipped at 0),
  `QA-GATE.md`, `build-state.md`, `paste-in.md` (**all** public text, nothing
  internal).
- **A numbered gate table with Result AND Evidence**, every row citing the
  artefact that proves it. "PASS" with no evidence column is not a gate.
- **Script gates before VO.** A SAY-LIST and a pronunciation check run *before*
  spending narration credits, not after.
- **A separate editorial pass that can HOLD**, with numbered fixes that are
  re-verified individually, and advisories kept distinct from holds.
- **The QA report must be newer than the master.** A stale report is no report.
- **Credits logged with the cap and the unspent balance**, per build.
- **Hard stops and staleness dates** written down where a claim goes off.
- **Nothing is posted by the builder.** A human posts.

## Clips must act out the line — `clip-scout` + `engine/screenrec.js`

Owner, 2026-11-29: "Do better clips man. This is weak." The cut had a coin jar, a
calculator and fanned cash. Those shots say "money" and nothing else. **Use the
`clip-scout` agent (`.claude/agents/clip-scout.md`) for every video**: it scores each
clip Literal/Specific/Motion/Clean, ships at 9/12, and bans the stock clichés.

Its first tier is **`engine/screenrec.js`**: it screen-records the real source page,
pushes in, and sweeps an amber marker across the exact figure. It **refuses to record a
page that does not visibly contain the figure**, strips logos and images, and logs
provenance. It needs the open internet, so run it on the owner's Mac. In the cloud container
irs.gov, vanguard.com, wikipedia.org, google.com and news hosts are all refused.

**Network, re-measured 2026-11-29 on the Default environment:** `elevenlabsusercontent.com`
(where the ElevenLabs bridge now serves files) was **added by the owner on 2026-11-29**, so
ElevenLabs downloads work in every session now. Still refused: `ftcdn.net` (Adobe Stock previews) and `at.adobe.com` (Adobe uploads) are all refused;
S3 (Adobe Stock licensed masters), PyPI and npm work. Deliver every finished video **into the chat** with `SendUserFile` once it passes
the gate. The owner said that sending him to a third-party site to fetch it is counter-productive.
**And add it to the Upload Shelf**, the owner's video library in the Claude app:
https://claude.ai/artifact/NehK1Nwf9HyMrzaidSg6qm (source in `library/`). Make a viewing copy
of 15 MB or less in `library/videos/<slug>.mp4` (gitignored, since it contains licensed stock)
and a 540×960 poster in `library/thumbs/<slug>.jpg`, add the row to `VIDEOS` in `library/build.py`,
run it, and republish `library/index.html` with those two files. Files already on the page persist.

**When stuck on the Default network anyway, finish server-side (verified 2026-11-29,
`tmi-limits-2027/build-state.md`):** render the picture locally and gate it, then PUT it to
the **S3 URL from HeyGen `create_asset_upload`** (S3 is reachable), have ElevenLabs
`creative_attach_reference_file` fetch the HeyGen asset URL, and mix in
`creative_execute_sandbox` with `-c:v copy`. Run the qc.py audio measurements there and check that
the video-stream MD5 matches the gated render. The master stays on the ElevenLabs flow for the
owner to download. Keep each sandbox call short (under 50s): the MCP client times out at 60s
even when the run succeeds, so measure in a separate call.

## PARADOCS10X is a DOCUMENTARY channel — "para-docs, as in documentary" (owner, 2026-11-30)

The name is the brief. Every PX video, short or long, is a documentary: a true story
told in time, not an explainer read over graphics. That is why the reference held the
owner "in awe": it was a mission story with a clock running. The grammar
(`ENGAGEMENT.md` §Documentary):

- **Cold open in the moment of crisis**, then go back: "To understand how we got here..."
- **Datelines** on footage (`PLACE · DATE`, `mtag`): the viewer always knows where and
  when they are. Real time markers make it a story, not a lecture.
- **A clock or a count the story runs against**: a deadline, a countdown, a running total.
- **Receipts**: the real artefacts, such as the filing, the post, the chart, or the product
  page, screen-recorded (`engine/screenrec.js`) and pushed in on the exact line.
- **Turn, consequence, meaning**: the reveal, what it cost, and what it says about where this
  is going. The close is the bigger picture (awe), plus the debate question.
- **Narrator, not presenter**: measured and certain, never hype. Score under every second.
- Faceless still holds: no presenter or avatar. Real people appear only as they appear in
  real archival footage, never as a host.

## PARADOCS10X format — the playbook's, made better (owner, 2026-11-29)

"Clone the same style for paradocs10x that the grok bot team did (same VO, cadence and overall
flow) BUT make it 10x better optimizing it for clicks SEO and retention." So, for PX:
- **Voice: ElevenLabs `eleven_v3`, voice `AyRP76uqZQgTZhqjfr3D`** ("Sheldon Calm Voice (2025)",
  the playbook's PX voice). It replaces Alex Wright *for PX only*. No timestamps come back, so get
  word timings from ElevenLabs Scribe (`creative_transcribe_audio`, 0 credits) on the final take.
- **Flow:** open loop by ~2s, receipts (figures on cards with the source named), an interrupt
  near 1/3, a spoken re-hook near 60% ("So why...?"), a two-sided close, a spoken debate question
  that is also the description's last line and the pinned comment's opener. SEO tag list in paste-in.
- **Runtime:** theirs ran 60s; the channel-data rule is <40s. The owner's instruction wins for
  PX, recorded as `WAIVE V11:` in that video's PRODUCTION.md. Re-measure against retention.
- No financial disclaimer unless a ticker or valuation appears; sourcing strip on the frame.
  Keep the strip short enough to stay on one line (`OPENAI HELP CENTER · SOURCES BELOW`).

## Engagement is measured, not copied — read `ENGAGEMENT.md`

Owner, 2026-11-30: "I don't want you to copy that video as the style bible. Just learn to
make videos like that with visual effects that keep the viewer engaged." The reference he
was "in awe" of cuts LESS than our shorts. What it had and ours lacked was **a score under
every second** and **numbers that happen** (tick, travel, count, drain). For every video:
`score.json` (opt-in score + picture-driven sound effects via `engine/score.py`), at least one live
mechanism (`count`, `chop`, `spell`, or a new one for the story), and a ground that is the
subject's own world (`engine/glyphfield.py` for AI; never the reference's starfield). Gates
E1 to E3 measure it.

## Thumbnails — `engine/thumbs.py`, A/B for every video

Owner: "Get better at Thumbnails" / "a thumbnail that opens the door". The engine builds an A/B
pair from `<dir>/thumbs.json` to written rules (one idea, at most 4 words plus a number, lead
>= 200px, an open loop, the picture as subject, white setup / amber answer / red struck) and
**measures** them: rendered line width against the 936px column (caught "STRAW|BERRY" and
"$215,900" running off the edge), the word count, and the Shorts-UI zone. Both variants go on the
Upload Shelf for the owner to pick.

## Waivers are read by the gate

`engine/qc.py` reads `WAIVE <gate>: <reason>` lines from the video's PRODUCTION.md and reports
that gate as WAIVED with the reason. Compliance (C1-C3) and the fake-quotation gate (V10) cannot
be waived.

## Every render is gated — do not hand-check instead

**Build with `engine/build.sh <dir> <out.mp4>`, never `reel.js` directly.** It
renders and then runs `engine/qc.py`, and a blocking finding is a non-zero exit.

This exists because on 2026-10-27 a review found **nine blocking defects** in a
cut that had already been through four render passes and my own eyes every
time. Among them: a bar chart whose amber bar *shrank* from 482px to 341px
while the value it represented grew from 0.17 to 0.24, and a first frame — the
thumbnail the whole feed sees — that was an 82%-white blank. Looking at contact
sheets does not catch these. Measuring does.

`qc.py` checks only defect classes that have actually shipped, and each check
cites the one it came from, so nobody deletes a check without knowing what it
caught:

- frame 0 usable (it is the feed thumbnail), and no blown or black frame anywhere
- bar graphics on one explicit scale, and labelled
- a quote spanning beats reveals once across the group, not per beat
- nothing set as a sourced quotation — primary sources are DNS-blocked here, so
  a verbatim quote cannot be verified and must not be implied
- no single plate carrying more than ~22% of the runtime (the b-roll rule)
- no `flash` on beat 0, and `heroInstant` on it
- type not touching the frame gutter
- no frozen beat, and never a frozen closing beat
- integrated loudness within 1 LU of −14, **true peak ≤ −1 dBTP**, dead air
  measured, and no digital-zero gaps at −70 dB
- exact frame count against the beat sheet; `freezedetect`
- **max 8 words on a frame**, captions ≤ 3 words
- **nothing below y=1535** — the Shorts UI covers the bottom of the frame — and
  nothing against the side gutters
- every beat cut within 0.3s of a word onset; no beat longer than 4.7s
- a number on screen inside the first 2 seconds

**To waive a finding, write which and why in that video's `PRODUCTION.md`.**
Silently ignoring one puts the repo back where it was.

`engine/bed.sh <in.wav> <out.wav>` lays a room-tone bed. QC measured 6.26s of
digital silence on a 38s short — 16% of it, every gap at a sentence boundary,
which is where people swipe. The bed is filtered noise about 30 dB down, not
music; a real music bed is a separate decision.

## Repo layout

One directory per video: `SCRIPT.md` (VO, fact table, shot list, packaging) and
`PRODUCTION.md` (session IDs, settings, verification checklist, constraints hit).

Shorts: `px-nvidia-11days` (**first PARADOCS documentary**: timeline spine, tape ground, PX finance card), `moat-short`, `pdt-short`, `paradocs-short-1`, `paradocs-short-3` ("The $30,000
Wafer"), `paradocs-short-4` ("Moore's Law Was Never About Speed"), `paradocs-short-5`
("82% / 25%" — Agents' Last Exam; **first portrait short built on the local engine**, with
burned-in captions, sentence-aligned cuts and a measured layout guard).
Long-form: `paradocs-longform-1` (the 11m07s Cybercab video — format precedent, with its
defects listed), `paradocs-longform-2` (Apple/2nm; **scripted, fact-checked against confirmed
post-keynote reporting, thumbnails built — but the API render FAILED**. Build it in the HeyGen
app: see **`HEYGEN-APP-BUILD.md`** and paste `app-prompt.txt`. `EDIT-SHEET.md` covers CapCut
assembly if event clips are cut in).

**Lesson recorded:** the API's `generate` mode cannot reach blueprint approval, so constraints
get one shot and a failure costs ~45 credits with no error message. For long-form, prefer the
HeyGen app — the blueprint step lets you approve before it spends, and captions are a toggle
there rather than a defect on every render.
