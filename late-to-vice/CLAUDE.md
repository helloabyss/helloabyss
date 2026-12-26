# Late to Vice — GTA 6 channel (TikTok @LateToVice + YouTube Shorts)

The finance rules in the repo-root CLAUDE.md apply to the finance channel only. This folder is the
owner's GTA 6 gaming channel.

## Every video ships as a posting package (standing rule from the owner)

The owner posts by hand. Their part is: upload the video, set the cover, paste the text. So every
video is delivered as a **package**, never a bare MP4. The owner's other bot team uses the same
format, so keep it exactly like this.

A package is one folder (`<video-folder>/`) containing:

| File | What it is |
|---|---|
| `late-to-vice-<slug>.mp4` | The final video, 1080×1920, under 60s |
| `late-to-vice-<slug>-cover-frame.mp4` | Same video with the thumbnail as frame 1, for apps that only allow picking a cover frame |
| `thumbnail.jpg` | Designed cover, 1080×1920; text inside the 3:4 centre band (y 240–1680) |
| `POST.md` | The paste-ins, in the template below |

When delivering: send the MP4, `thumbnail.jpg` and `POST.md` with SendUserFile, **and put the
paste-ins in the chat reply as copy-ready code blocks** (TikTok caption, YouTube title, YouTube
description, YouTube tags, pinned comment). The chat copy is what the owner pastes from.

**No exceptions (owner, Dec 2026):** this applies to *every* Short sent, including a fix, a re-render or a
re-send of one already delivered. The reply always carries the full set for **both** apps, each in its own
code block, under the headings **TikTok** (caption, pinned comment) and **YouTube Shorts** (title,
description, tags, pinned comment). Never only the lines that changed, never "see POST.md". Before sending
the reply, count them: 6 code blocks per Short.

### POST.md template

````markdown
# Posting package: <video name>

**Files:** `late-to-vice-<slug>.mp4` · `late-to-vice-<slug>-cover-frame.mp4` · `thumbnail.jpg`
**Length:** <n>s · 1080×1920 · <audio note>

## TikTok
**Caption** (paste as-is):
```
<caption with hashtags, under 2,200 chars; hook in the first line>
```
**Cover:** Edit cover → Upload `thumbnail.jpg` (or post the `-cover-frame` MP4 and pick frame 1)
**Pinned comment:**
```
<comment>
```

## YouTube Shorts
**Title** (under 100 chars):
```
<title> #shorts
```
**Description:**
```
<2–4 lines + hashtags>
```
**Tags:**
```
<comma-separated>
```
**Thumbnail:** Edit thumbnail → `thumbnail.jpg` (or post the `-cover-frame` MP4)
**Pinned comment:**
```
<comment>
```

## Claims to check
| Time | Claim | Frame shows |
|---|---|---|
| <0:00> | <who/what/how much> | <what you saw> |

## Before you post
- [ ] **I watched the whole video with sound and every row in Claims to check is right**
- [ ] Watched it once with sound
- [ ] Cover set on both apps
- [ ] Facts flagged "check" in the guide confirmed in your game (guide videos only)
````

## Quality check before posting (standing rule from the owner, Dec 2026)

Added after the bike Short went out saying "Lucia trusted Jason" when Lucia was driving, and a viewer
called it out. Two halves: Claude checks the claims, the owner watches the video. Both are required.

**Claude, before delivering any package:**
- Every caption, title, thumbnail line and POST.md text that says **who** does something, **what** happens
  or **how much** something costs is a *claim*. Check each one against a frame of the footage at that
  moment (extract it and look). Never write who is driving, shooting, falling etc. from memory or a guess.
- List every claim in a **Claims to check** table in POST.md: timestamp · claim · what the frame shows.
  A claim that a frame can't settle is marked **check** and named in the chat reply.
- Deliver the package as **"ready for your watch-through"**, never "ready to post".

**The owner, before posting (Claude asks for this every time and does not skip it):**
- Watch the whole video once, with sound, on a phone, start to finish.
- Tick each row of **Claims to check** while watching.
- Reply **"watched"** (or list what's wrong). Until that reply, Claude treats the package as unapproved:
  it isn't counted as done and it isn't in the "posted" list.

The `## Before you post` section of every POST.md starts with this box, in bold, above the others:
`- [ ] **I watched the whole video with sound and every row in Claims to check is right**`

## Titles are written for search (standing rule from the owner, Dec 2026)

Before writing any YouTube title, run `python3 tools/yt_suggest.py "gta 6 <topic>"` (add `-x` for more) and
build the title from what people actually type into YouTube search.

- **Exact search phrase first.** Start with the autocomplete phrase that matches the video, word for word
  ("GTA 6 Impounded Vehicle", "GTA 6 Cops Explained", "GTA 6 Jewelry Store Robbery"), then the hook after a
  colon or dash. Never lead with the hook.
- **Keep the phrase inside the first ~45 characters** so it survives truncation on phones; whole title under 70
  for long-form where possible (100 max), Shorts title + ` #shorts` under 100.
- **One main phrase per title**, plus one secondary phrase if it fits naturally. No keyword lists in the title.
- **Use searchers' words, not ours:** "no commentary", "free roam", "explained", "how to", "funny fails",
  "no spoilers", "chapter N". Skip in-jokes nobody searches ("One night of crime").
- **Repeat the main phrase** in the first line of the description and as the first tag; add 2–4 more
  autocomplete phrases to the tags.
- Still honest and no clickbait: the title must describe what is actually in the video.
- Record the phrases used under the title in `POST.md` ("Search phrases:") so they can be checked later
  against YouTube Studio's search traffic.

## Thumbnails are the door (standing rule from the owner, Dec 2026)

No default circle. Pick a style per video, for Shorts and long-form alike, and build it with
`python3 tools/thumbkit.py <folder>` from `<folder>/thumb.json` (`"size": "long"` gives 1280×720):

| Style | Use it when | Example |
|---|---|---|
| `pop` | One character moment: the cut-out character stands in front of one giant word | jewel-twice "TWICE" |
| `split` | Before → after, plan A → plan B | cop-car truck / cop car |
| `case` | Evidence, rules, explainers: pinned photos + a rubber stamp | impounded, police explainer |
| `receipt` | Money, totals, payouts: an itemised receipt | supercut night total |
| `spotlight` | The point is a small detail to find. The only style with the ring (`make_thumb.py`) | hidden item, Easter egg |
| `hero` | Default for long-form and car/money Shorts: giant 1–3 word hook, real frames as framed photo cards (or a clean cut-out), big price tags | car-mods "DON'T OVERPAY", lucia-car "WHICH ONE?" |

- **Thumbnail ≠ title.** The cover adds the hook; it doesn't repeat the title. Max ~4 big words.
- **Real frames, sharp and clean.** Give `img` as `{"video": ..., "t": ..., "grade": "night|mid|day"}`: thumbkit takes
  the sharpest frame within ±0.6s, scales it with Lanczos + denoise + sharpen (no browser upscaling), and cuts characters
  out with a white sticker outline, **including what they hold** (guns, bags). Check the cut-out: no stray hands or
  HUD text, the held object in front of the word.
- **Thumbnail text is a hook, 1–4 words, huge** (owner, Dec 2026: "we need better thumbnails & thumbnail titles"). A question or a
  tension, never a label: "DON'T OVERPAY", "WHICH ONE?", "$100 FOR WHAT?", "SKIP THESE?". Numbers go on big tilted price tags.
- **Long-form gets 3 thumbnails** (`"variants"` in thumb.json → `thumbnail.jpg`, `thumbnail-b.jpg`, `thumbnail-c.jpg`) for YouTube
  Studio's Test & Compare. Each variant tries a different hook, not just a different colour.
- **No cut-outs of vehicles behind game menus** (owner: "the cutouts are not working, it's cutting off the cars"). Cars almost always sit
  under the HUD/menu panels, so use them whole as `"kind": "photo"` cards. Only cut out people or cars in a clean shot with nothing
  over them, and look at the result: a cut-out that loses any part of the car is rejected.
- **Readable at phone size.** Shrink it to ~120px wide and look: the big word must still read.
- **Honest.** Every number, stamp and name on the cover is a claim: frame-check it and list it in Claims to check.


## How to cut a Short (owner, Dec 2026: "the hook, the allure")

The bike-fail Short is the model. Tip Shorts that opened on a dealer or a menu were too slow.

1. **Frame 1 is the most dramatic moment** (crash, explosion, WASTED, cop car flip). Cold open, no
   setup. Rewind after it ("20 seconds earlier…") if the story needs a start.
2. **Something changes every 1.5-2 s.** No shot over 3 s unless it is the payoff. Cut out walking,
   driving with nothing happening, loading and menu browsing. Speed up the in-between parts (1.5-2x).
3. **Menus at most 1.5 s each**, and only when a number in them is the point.
4. **One question carries the whole video** ("will he make it?", "rate her driving"), set up in the
   first 2 s and answered in the last 3 s. The payoff is never in the middle.
5. **Captions are short (2-5 words), never on the game's own text or HUD.** Move them or skip them.
6. **End on the payoff and cut hard.** Use a short end card that asks a question, and make the last
   frame loop back toward the first.
7. **Fun before tips.** Chaos and character moments (Jason and Lucia, fails, close calls) first; a tip
   only goes in as the twist inside a funny clip.
8. **Check before delivering:** contact sheet of the first 3 s (does frame 1 grab?) and one frame
   every 2 s (does something change each time?).


## Long-form length (owner, Dec 2026: "Wish the video was longer")

Narrated long-form tutorials run **8–12 minutes** (8+ unlocks mid-roll ads). Plan the script at
~1,300–1,800 words (Liam reads ~150 wpm), not ~550. Get the extra length from value, not padding:
a worked example per section (buy it, mod it, then use it in a fight or chase), a "mistakes I made"
segment taken from the stream, and a tested result for every claim. If the footage can't carry 8
minutes, say so before scripting and suggest what to record.

## House style for videos

- Brand: night `#150a2e`, pink `#ff3fbf`, sun `#ffb347`, cyan `#1fd6ff`; Poppins 900 italic + JetBrains Mono.
- Default sticker: `assets/sticker-e.png` (see `assets/README.md`).
- **Mud-race look, no purple banner** (owner, Dec 2026; replaces the earlier "explainer" look). Gameplay fills
  the frame: a 4:5 crop at y 285-1635 over a blurred, bright copy of itself, captions on the footage with a night
  stroke, the sticker top right, a progress bar and an end card. No purple header banner, purple background or
  framed panels. Reference: `tiktok-mud-racing/`. `tools/clipkit.py` builds it by default (`"layout": "full"` in
  `spec.json`; the old explainer layout only if the owner asks). `tools/thumbkit.py` builds covers (see Thumbnails above); `tools/make_thumb.py` is the old ring cover.
- **Smaller captions** (owner, Dec 2026): caption text 54px, "huge" hooks 78px, kicker 24px, sub-line 30px (cut again after "Captions are too big")
  (set in `tools/clip_template_full.html`). Don't go back up to the old 92/150px.
- **Nothing too dark** (owner, Dec 2026). Grade gameplay up (`clipkit.DEFAULT_GRADE`, gamma ~1.55 for
  night footage) and keep the blurred fill bright.
- Keep text out of TikTok's UI: padding 200px top / 150px right / 330px bottom.
- Hook in the first second, a comment prompt at the end, and an end that loops back into the start.
- Guide videos: no story spoilers; mark disputed facts "check"; there is no Chapter 6 (five chapters, then post-game).
- Gameplay clips: the owner drops them in the latetovice Google Drive with "Anyone with the link"
  sharing; download them with curl from drive.usercontent.google.com (the connector caps at 10 MB).
  Remind the owner to set the file back to Restricted afterwards.
