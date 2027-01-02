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


**A fix that adds something is advertised** (owner, 31 Dec: "you could have updated the thumbnail to indicate the change … and the title"): when a re-cut adds what viewers asked for (a location, a missing step), the cover gets a visible tag for it (e.g. a "+ ROOF LOCATION" inset with a real frame) and the title gets the searched phrase for it ("… Location"), not just the video.

## Socials in every description (owner, 30 Dec 2026)

Every YouTube description (Shorts and long-form) and every TikTok caption ends with the owner's handles:
```
🎮 Live on Twitch: https://www.twitch.tv/vicetroybillion
📱 TikTok: https://www.tiktok.com/@latetovice
```
Always full `https://` links: YouTube only makes those clickable. TikTok captions don't make links clickable,
so on TikTok write "Twitch: vicetroybillion" (the viewer is already on TikTok). Put it in POST.md and in the chat
paste-ins, every time.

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


**"How to" + a killer thumbnail is the formula (owner, 30 Dec 2026).** Every tutorial long-form and how-to Short
title starts with the searched phrase in "GTA 6 How to …" form (e.g. "GTA 6 How to Break Into the Police Station
Undetected"), checked against `tools/yt_suggest.py`. The title answers the search; the thumbnail sells the click.
Never ship one without the other: no how-to title on a weak cover, no killer cover on a title nobody searches.

## Thumbnails are the door (standing rule from the owner, Dec 2026)

**The look: "hero poster", for Shorts and long-form alike** (owner, Dec 2026, pointing at the Shorts shelf of
youtube.com/@linkedinfelon: "hero thumbnails, no words, no goofiness … but better, with our branding"). Every cover is a
movie-poster still, and the whole shelf should read as one premium set:

- **One hero, one subject.** Jason or Lucia standing full-length next to *the thing the video is about* (the car, the
  gun, the loot), centred, shot from a little below. The subject is the star; nothing else competes.
- **Golden hour, Vice City colour.** Warm sunset sky, rich saturation, clean light on the subject. Our palette carries it:
  sun `#ffb347` in the sky, pink `#ff3fbf` and cyan `#1fd6ff` as rim light / neon reflections, night `#150a2e` in the shadows.
  Never dark, never muddy.
- **Title style #3** (owner picked it from 8 options, Dec 2026, after rejecting gradients): Archivo Black caps in solid
  pink `#ff3fbf` with a hard sky-blue `#1fd6ff` drop and a dark halo, a subtitle in Oswald 700 sky blue. Bottom corner,
  above the LATE TO VICE wordmark, on the side away from the hero (`tools/thumbkit.py` `"title": "LINE|LINE"`,
  `"subtitle"`, `"title_side": "left"|"right"`). 2–4 words, never over a face or the subject; stack onto more lines rather
  than run into them. No gradients on type. The title must match the video.
- **Title font: Pricedown Black, on every cover going forward** (owner, Dec 2026: "make the font match the GTA 6 font", then "use that font going forward"). **Always ALL CAPS** (owner questioned the L: Pricedown's lowercase "l" has a foot and reads as a stray capital, "JeweLer"). Thick near-black outline and a hard drop shadow are the default (pink title with a black drop; flipped: sky-blue title with a pink drop). Rockstar's own GTA VI lettering
  is proprietary; Pricedown (Typodermic, Ray Larabie) is the free GTA-style font, now the default in `tools/thumbkit.py`
  (`"title_font": "archivo"` brings back style #3's Archivo Black). Same colours, dark outline. The font file lives at
  `/root/.thumbkit/fonts/PricedownBl-Regular.ttf`, **outside the public repo**: never commit it. A new session needs it
  copied back there (it is in public web-font kits on GitHub, e.g. `J33sus/GTA-SA-Menu` `fonts/Pricedown/`).
- **Heist and place videos: the title is the location** (owner, Dec 2026), e.g. "VICTORIA LEE JEWELER",
  "GIBSON BROTHERS BANK", and the picture shows that place clearly: the storefront with its own sign, the building
  in daylight. Never a dark interior where you can't tell where you are. Brighten night frames hard.
- **Shorts covers:** pick the single clearest frame of the payoff moment (the blast, the police car and getaway car,
  both locations stacked top and bottom). If the moment is wide, keep it whole in a band across the middle over a
  blurred copy of itself and put the title on the blur, never on a face. Flipped title colours (`"title_flip": true`:
  sky-blue title, pink shadow and subtitle) when the picture is red or pink. Remove stray game markers and HUD.
  **No sun rays, ever** (owner, Dec 2026); they are off in `tools/posterfx.py`.
- **No words, or one elegant name.** (Superseded for titles by title style #3 above; still no extra clutter.) Default is no text at all. If the subject needs naming, one small premium title set
  into the sky like a logo (thin wide-tracked caps, e.g. "LUCIA'S GROWLER", "ADB M350"), never a shouty hook.
- **No goofiness:** no arrows, circles, emojis, stickers, price tags, rubber stamps, receipts or tilted cards. (The old
  `pop/split/case/receipt/spotlight` styles and the 1–4 word hooks are retired for new videos.)
- **Branding:** a small "LATE TO VICE" wordmark (Poppins 900 italic, white, pink underline) in one fixed corner, the same
  spot on every cover, so the shelf is recognisably ours. That is the only brand mark: no VI sticker on covers.
- **Source shots come from the game's photo mode, not menus.** Menus, HUD and stat panels never appear on a cover. Ask the
  owner to grab 2–3 photo-mode shots per video (golden hour, character beside the subject, HUD off). Until then, use the
  cleanest gameplay frame with no HUD, graded warm, and say in the chat reply that a photo-mode shot would make it better.
- **Photo-mode library: `assets/photo-mode/`** (owner, Dec 2026: "these can be used for future thumbnails"). Check it
  first for every new cover; name new shots `<who>-<where>-<subject>.jpg`. Build with `tools/posterfx.py` (`"mode":"frame"`,
  regions in the photo's own pixels, 2576×1449 for console captures) then `tools/thumbkit.py` (`"plain": true`) for label and
  wordmark. Keep the label clear of faces: put the hero in the left or right third.
- **Real game footage only, honest.** Regrade, relight and sharpen freely, but no AI-invented cars, people or places, and
  the subject on the cover must be in the video. A named title is a claim: frame-check it.
- **Guide videos (tutorials, how-tos, explainers): same colours, cleaner and more deliberate** (owner, Dec 2026).
  The same hero-poster look, plus one deliberate label saying what the guide covers, e.g. "WEAPONS GUIDE",
  "CAR MODS GUIDE", in the same thin wide-tracked caps, centred in the sky above the subject. Use a strict layout:
  subject centred on the vertical axis, label and wordmark on fixed positions shared by every guide, generous empty
  sky, one light source. Nothing extra: no numbers, menus or second subject. A viewer should see "a guide to X" in one glance.
- **Long-form gets 3 variants** for Test & Compare: different shot or character, same look.
- **Phone check:** at ~120px wide the subject must still read as one clear shape on a sunset.
- Build with `python3 tools/thumbkit.py <folder>` (`"style": "hero"`, `"size": "long"` for 1280×720); cut-outs only of
  people or vehicles in a clean shot, and a cut-out that loses any part of the subject is rejected.



## No colour grading, clean graphics (owner, 29 Dec 2026)

"No color grading. Want graphics to look clean." Footage goes out **as the game renders it**:
no autograde, no brightening, no saturation, no haze or tint (spec `"nograde": true`, clipkit
`"grade": "null"`). Light sharpening to undo the vertical-crop softness is allowed. Graphics are
**clean**: flat captions, the end card and buttons, the logo drop; no glows, light leaks, sun
rays, lens flares or gradients on new work. Covers: real frames, cropped and zoomed, no posterfx
colour effects and no brightness lift: choose a better-lit frame instead. **Exception (owner, 2 Jan 2027: "Adjust brightness",
"Side view too dark"):** the owner's photo-mode shots may get a clean gamma lift (no tint, no colour shift) when a cover is too dark,
and every cover round offers several numbered iterations to pick from (owner: "Generate multiple iterations").

## Grab them in the first 15 seconds, then make it shareable (owner, 29 Dec 2026: "thousands of views and nine shares is bad. Fix this")

Views without shares means people watch and scroll on. Every Short and long-form is now built
to be **sent to a friend**, not just watched.

**The first 15 seconds (all videos):**
- **0–1s:** the most dramatic or funniest frame, already moving. No logo-first, no setup, no
  "hey guys". The logo drop plays *over* the action, never before it.
- **1–3s:** one spoken hook line with stakes or a question ("I stole a car from the cops. It
  lasted ninety seconds."). Caption it big.
- **By 15s:** the first payoff lands (a crash, a number, a reveal) *and* a bigger one is promised
  ("…and Randy's reply is the best part").
- Long-form: the first 15s is a cold open of the best moment, then the title beat.

**Share triggers (every Short has at least one, named in POST.md):**
1. **"Send this to the friend who…"**: relatable fails ("…drives like this", "…always says
   'trust me, I've got a plan'"). Spoken in the CTA and in the caption.
2. **Funny first, useful second.** The fail, the deadpan text from Randy, Jason's reaction.
   A tip people *save*; a laugh people *send*.
3. **"Nobody tells you this":** a secret only our footage shows, phrased so sharing it makes
   the sharer look smart.
4. **Debate:** a this-or-that people argue about in comments and tag friends into (Jason vs Lucia,
   "would you risk it?").
5. **Loop:** the last frame cuts back into the first, so it replays and the replay counts.

**Scan every VOD for shareable moments (owner, 29 Dec 2026).** Before pitching from a stream,
log every moment someone would *send to a friend*, not just the useful ones, in the VOD's
SLATE file under a "Shareable moments" table (timestamp, what happens, which share trigger,
Short idea). Look for:
- **Funny:** fails, crashes, bad timing, ragdolls, NPC reactions, Jason/Lucia/Randy lines and
  texts, deadpan game messages ("Engine destroyed"), anything you laughed at.
- **Unbelievable:** near-misses, lucky escapes, physics chaos, "how did that work?".
- **Interesting:** hidden details, things guides get wrong, surprising prices or payouts.
- **Relatable:** "we've all done this" mistakes, overconfidence before a disaster.
Rank them; the top 3 become Shorts before any guide Short from the same VOD.

**Length and pace:** Shorts 15–30s by default (35s max). A new beat, cut or caption change at least
every 2–3s. If a beat doesn't make you laugh, gasp or learn something, cut it.

**CTA for Shorts:** swap "subscribe for more" for the share line when the Short is funny:
"Send this to the friend who'd do the same thing. And subscribe, I do this every week."


## Be different: no lazy cuts, no lazy covers (owner, 29 Dec 2026: "It's lazy. Zoom in, get angles … it blends with every other video out there")

**Shorts edit:**
- **Every shot moves.** A push-in, pull-out or punch-in on every gameplay shot (`scale=…:eval=frame` + fixed
  `crop`, never `zoompan` at 4K: far too slow). Centre the zoom on the subject so it survives the 4:5 crop.
- **Slow-mo the money moment** (0.5x): the carjack, the crash, the blast. Use it twice: as the 1-second cold
  open, then again in the story.
- **Zoom into game text** so it reads on a phone (Randy's "Bucked You $10,100", stars, prompts).
- **Callbacks to our own fails:** a series video cuts back to the canal, the wall, the cop from earlier
  attempts ("No canal." over last time's canal). Our footage history is the thing nobody else has.
- **No filler shots:** a random road shot under a line is a failure. Every line gets the shot that proves it.


**Cover style that works for SHORTS: "the message over the moment"** (owner picked it, 29 Dec 2026, after rejecting
three title covers). **Shorts only:** long-form covers keep the GTA-font (Pricedown) title, white with a hard
**black** drop shadow and a dark outline, sky-blue Oswald subtitle, over a clean zoomed action frame
(owner, 30 Dec: "This is a long", "What happened to our theme of the GTA font as title", "Black shadow on the font"). A real line from the game (Randy, Jason, Lucia, a game notification), set in a
notification-style card with the speaker's in-game avatar, over the full-bleed zoomed frame it contradicts
(Randy: "Perfect. This is great condition." over the carjack). Irony at shelf size, no poster title.
Build with `node tools/msgcover.js plate.png avatar.png "Randy" "Perfect.<br>This is great condition." out.jpg`.
**White title, green accent** (owner, 2 Jan 2027: "make a last breath thumb title with white instead … add a hint of green behind it like the money glitch title, that was a cool touch"): white Pricedown title with a yellow-green `#c8ff3c` copy peeking out behind it, up and to the left, like the cyan/pink offsets on the money glitch "GLITCH". `node tools/covertitle.js in out "LINE|LINE" top "" size 1 "#ffffff" "#c8ff3c"`. Default for new covers.
**Every cover has a title** (owner, 31 Dec: "you keep leaving the title off the thumbnail"): the message card *plus* a
Pricedown title (white, black outline and drop, sky-blue Oswald subtitle) with `node tools/covertitle.js in.jpg out.jpg
"LINE|LINE" <top_px> "<subtitle>" <size> [1 = add logo + wordmark] [title colour, e.g. "#ffb347" Vice yellow]`. Never over a face or the subject; never on the wordmark.
The line must really be said in the video; note in Claims when a subtitle line is set as a card.

**Covers (Shorts):**
- **Full-bleed, zoomed action frame**, upscaled (FSRCNN) and sharpened: the frame where something is
  happening (a person mid-move, the crash, the reveal). The "wide frame in a band over its own blur" layout is
  retired as the default: it reads as lazy.
- **Strip every HUD element** from the crop: compass, distance markers, waypoint icons, subtitles, minimap.
- **Offer 3 options** with different ideas (action / before-and-after split / hero shot) and let the owner pick.


## Editing is the priority (owner, 31 Dec 2026: "the edit is shaky" … "zooming in, jump cuts, all the video editing stuff" … "add little sound effects" … "make editing top priority")

Think like a DaVinci Resolve / CapCut short-form editor, not a stream clipper. Every Short and long-form uses this toolkit:
- **Jump cuts:** cut the same moment into 2-3 pieces, each reframed (crop moved) or punched in at most 1.1x, on the big beat.
  Static punches never wobble. Use them on crashes, reveals, reactions, payouts.
- **Original quality, never choppy or pixelated** (owner, 31 Dec: "I would rather have no video than a choppy pixelated one").
  Shorts footage is shown **pixel for pixel**: a 1080x1080 crop of the 1080p stream (`tools/shortzoom.py`, clipkit
  `"precropped": true`), one pass from the VOD, no upscaling. Footage punch-ins max 1.1x; jump cuts reframe (move the crop)
  instead of zooming. Only game text/HUD may be enlarged. **No slow-mo on footage** (30 fps stretched is choppy and frame
  interpolation smears): use a crisp freeze-frame for emphasis. Before delivering, compare one output frame with the raw
  stream frame side by side; if the output is softer, don't send it.
- **Smooth push-ins only on a 3x-upscaled canvas** (`zoompan` after `scale=3x`; see `tiktok-tempesta/make_spec.py` `zoom()`).
  Plain `zoompan` snaps to whole pixels and shakes: never use it without the upscale. No `scale=…:eval=frame` + `crop` (frame size
  changes mid-stream and the crop drifts).
- **Freeze-frames, not slow-mo:** freeze the hit or a game message ("Engine destroyed") for a beat, then normal speed.
- **Impact flash** (2-4 white frames) and a **short deliberate shake** (under 0.25 s) on hits. Never shake anything else.
- **Sound design on every cut:** `tools/addsfx.py` with `assets/sfx/` (whoosh on jump cuts and scene changes, impact on hits,
  ding when a game message or money card appears, boom on WASTED/BUSTED, riser 1 s before a crash). SFX go on *after* the VO is
  placed so they aren't ducked; keep them under the voice (whoosh ~0.35, impact ~0.75, ding ~0.4, boom ~0.8).
- **Loop:** the last shot returns to the first image.
- **Quality:** intermediates CRF 12, finals CRF 17-18.
- **No lifting dark shots, no grading at all** (owner, 2 Jan 2027: "You are doing the ugly color grading again … STOP THIS").
  This replaces the earlier "if video is dark lighten it" rule: every shot, night footage included, goes out exactly as the
  game renders it. No gamma, brightness, saturation or tint on footage or on the blurred background. If a shot is too dark
  to read, pick a different shot instead of brightening it.
- **Exception, too-dark night footage** (owner, 2 Jan 2027: "It's too dark", after "Adjust brightness"): lift it with a
  black-safe curve, footage box only: `curves=all='0/0 0.08/0.13 0.25/0.42 0.6/0.8 1/1'`. Never a flat gamma or brightness
  lift (it greys the blacks into the haze the owner hated), never saturation or tint. See `raw-cant-shoot-mandy/`.

**Tutorials show the route, not just the action** (owner: "you missed a big step, which is where to go up on the roof").
Every how-to step that needs a place gets its own shot of *where*: the building from outside, the ladder or door, the map pin.
Before scripting a how-to, list each step as "where + what" and find a frame for both.

**Voice must be crisp** (owner: "my voice is not crisp and clear"). Mix with `tools/placevo2.py`: the game audio ducks under the
voice with a sidechain (not a flat 28% bed) and the voice is not pushed into a limiter. Keep VO lossless (WAV/PCM) after the
HeyGen download; EQ: highpass 90, light presence (+2 dB @ 4.2 kHz, +1.5 dB shelf @ 9 kHz), loudnorm -16.


## NPC conversations are the volume engine (owner, 2 Jan 2027: "double down on NPC conversations … for volume of shorts")

The Illuminati raw clip reached ~4,000 views early, the best start yet. NPC and Jason/Lucia dialogue clips are the
fastest Short to make (no narration, one hook, captions) and every stream is full of them, so they carry volume.
- **Transcribe every VOD in full** (`faster-whisper small.en` over the whole audio, VAD on) before pitching anything.
  List every line that is funny, unhinged, surprising or lore-ish (Cal, secret societies, conspiracies) in the VOD's
  slate. Target: **at least 5 NPC/dialogue raw clips per stream**, on top of the action clips.
- **Captions must be word for word.** Re-transcribe each chosen stretch at beam 5 with the voice band boosted
  (highpass 200, lowpass 5000, dynaudnorm), and where the game shows subtitles, **copy the game's subtitles**: they win
  over the transcript. Star swearing in captions; never clip a stretch with slurs, and never caption words we are not sure of.
- **Hook** names the surprise without spoiling the line ("GTA 6 NPCs have no filter", "Wait, GTA 6 has Illuminati lore?").
- End on the punchline; cover uses a clean frame of the speaker or the place, title = the line's key words.
- Build with `tools/rawclip.py` (`"subs"`), 7-20 s each. Post ~3 a day (see `POSTING-PLAN.md`).

**The owner's highlights are additions, not the whole list (owner, 2 Jan 2027: "you defaulted to the Mandy saga
ignoring all the gameplay ahead").** When the owner points at one moment in a stream, build it, but still scan the
whole VOD start to end (full transcript plus a frame sheet of every minute) and pitch everything else worth a video.
Report the full slate, with the owner's moment as one part of it.

## Shorter and sweeter (owner, 2 Jan 2027: "let's try to make the shorts shorter and sweeter, for future reference")

Shorts default to the tight cut: **raw clips 10–15 s, narrated Shorts 15–25 s** (hard max 30 s). One moment, the payoff, out.
Cut any line that isn't the setup or the punchline; speed through or drop everything between them. A longer version of the
same scene (e.g. a full conversation) is a *follow-up* post, never the first one.

## Raw clips: the second Shorts format (owner, 31 Dec 2026: "Yes make the raw clips")

From a 10M-view GTA 6 clipper (notes in `VIRAL-SHORTS.md`): **8–20 s, game audio only, one text hook on screen the
whole time, a hard cut on the payoff frame.** No narration, no end card, no spoken CTA (the subscribe ask goes in the
pinned comment), so one file serves both apps. Build: `python3 tools/rawclip.py <folder>/clip.json`; folders `raw-<name>/`.
- **Hook:** promises something without saying what ("Randy's going to love this car" over the drive that ends in a
  crash). It must be honest about what happens.
- **End on the payoff.** Not one second of walking over, looking around or reacting after it.
- **Cut the middle:** speed up (2x) or cut everything between setup and payoff.
- Same quality rules as every Short: pixel-for-pixel footage, no slow-mo, titled cover with no HUD in the crop.
- **Captions go below the footage, never on it** (owner, 2 Jan 2027: "put the caption lower so it doesn't clash with the
  original game caption … and try a nicer font"): Poppins 700, 46px, white with a 7px black stroke, in the band under the
  1080x1080 footage (top 1522px). The game's own subtitles stay visible in the footage; ours never cover them. The hook on top is
  the GTA font (Pricedown, all caps, 58px, white, black stroke and hard drop; owner: "top caption smaller, GTA font"). The LATE TO
  VICE wordmark sits above the hook (top 192px).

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


## Long-form motion (owner, Dec 2026: "be creative in longs with zoom in effect … make videos interesting")

Never let a long-form shot sit dead still. Every gameplay shot gets a slow push-in or pull-out (~8% over the shot,
alternating), key beats get a **punch-in** (fast 1.0→1.18 zoom: crashes, stars appearing, a refusal message, WASTED),
and HUD icons, prompts and game text get a zoomed crop so they read on a phone. Map cards are held stills with a slow push.
Built into the long-form `build.py` (`P(t, len)` = punch-in, `S(...)` = push, crops for HUD/text). Check a frame
sheet before delivering: no shot should look like a static stream capture.


## Narration voice (owner, Dec 2026: "Keep original Liam")

Every narrated video uses ElevenLabs **Liam** (`TX3LPaxmHKxFdv7VOQHJ`, model `eleven_v4`), one take. No cloning (it is a
real voice actor's licensed voice) and no switching to the free Kokoro voices. To keep the credit cost down: get the script
right before voicing, voice it once, and fix mistakes by re-voicing only the paragraph that changed.



## Two versions of every Short: TikTok and YouTube (owner, 30 Dec 2026: "TikTokers don't subscribe lol")

Every Short ships twice:
- **YouTube version** (`<name>.mp4`): LIKE + SUBSCRIBE buttons, narrator says "subscribe".
- **TikTok version** (`<name>-tiktok.mp4`): LIKE + FOLLOW buttons, narrator says "follow" (e.g. "Follow for part two").
  Render with `CLIP_PLATFORM=tiktok python3 tools/clipkit.py ...`; put a TikTok end card in `end.h_tiktok` if the
  wording differs. Re-voice only the CTA line in the owner's clone and splice it in at the same spot; the rest of the take stays.
- Each version gets its own `-cover-frame` MP4. POST.md says which file goes where.

## GTA VI logo, end-of-video buttons and retention (owner, Dec 2026)

- **Logo intro on every video: it drops down** (owner, Dec 2026: "animate it dropping down in intros"): the GTA VI logo
  falls in from above the frame, lands with a bounce and a small squash at 0.45 s, holds, and fades out by 1.9 s (built into
  `tools/clip_template_full.html` for Shorts; long-form builds need the same intro added). It must be **sharp and crisp**
  (owner): use the owner's own PNG cut out at its real size, `/root/.thumbkit/gta6-logo.png` (190×144), and only ever
  **shrink** it (owner: "all you have to do is shrink it to fit the covers"). No redraws, no enlarging: 190px wide in
  the Shorts intro and on tall covers, 150px on long covers. Like the Pricedown font it lives **outside the
  public repo**: it is Rockstar's trademark. A new session needs it rebuilt from the owner's image.
- **Logo on every new cover:** `tools/thumbkit.py` puts it top-right (opposite the bottom-left LATE TO VICE wordmark);
  `"logo_side": "left"` moves it, `"logo": false` turns it off. It must never touch a title, a face or the subject. The
  old-style covers that already carry the "VI" sticker were left alone.
- **End CTA:** the end card shows "Helped? Tap these 👇" with LIKE and SUBSCRIBE buttons that get tapped and light up;
  the labels always stay LIKE and SUBSCRIBE (owner: "it's not supposed to be liked"). Shorts need `end_len` ≥ 3 s so both taps land.
- **Retention scripting:** every script opens with the payoff promise in the first 5 s ("stay to the end for X") and
  then delivers that exact X in the last 15 s. Only promise what is really at the end: no fake teases. Put an open
  loop at each section break ("but that's not the worst part…") and re-hook every ~60 s in long-form.



## The owner's voice clone (owner consent, 29 Dec 2026)

The owner gave permission to clone **their own voice** for one purpose only: narration for
**Late to Vice videos** (Shorts, long-form, trailers and their CTAs). Not for anything else:
no other channels, ads, calls, messages, demos or third parties, and never to make the owner
say something they would not say on the channel.

- Source: the owner's own recording (29 Dec, the "Late to Vice script" read). Keep the raw
  recording and every clone sample **out of the public repo** (`voice-test/my-clone-*` is
  gitignored); scratchpad only.
- HeyGen clone: "Late to Vice narrator", voice_id `4b1a58b6342f49999b40b664035668f3`
  (about 1 HeyGen credit per generation so far).
**Delivery map (owner, 29 Dec: "exciting parts excited, then back to regular, like Liam starts").**
Voice each beat as its own HeyGen call with the owner's clone, then join and finish:
- **Hook** (first line + the "stay to the end" promise): `[excited]`, speed 1.08.
- **Explaining / story beats:** no tag, `expressivenessBoost` 0.8, normal speed.
- **Punchlines and payoffs:** `[trying not to laugh]` or `[excited]`, speed 1.05.
- **CTA:** `[warm]` "If this helped, hit like, and subscribe for more."
- Join: trim each piece's edge silence, cap inner pauses at 0.3s, 0.4s between beats, then the
  "sharp" chain (highpass 80, -2.5dB at 300Hz, +2.5dB at 3.5kHz, +2dB shelf at 9kHz, de-ess,
  3:1 compression, loudnorm -16 LUFS). Reference sample: `voice-test/my-clone-4-excited-then-regular.mp3`.
- Liam (ElevenLabs) remains available but is no longer the default once the owner approves
  the clone's sound.


## Narrator persona: the stoic commentator (owner, 29 Dec 2026)

"I want to sound like a stoic commentator that occasionally gets excited and loves dark humor."

**Writing:**
- Default register is **calm, dry, unbothered**: short declarative sentences, reporting chaos like
  a nature documentary or a coroner's report. Understatement over hype ("The car is now a boat.").
- **Dark humor**, aimed at the game's chaos and the narrator's own bad decisions: wrecked cars,
  doomed plans, NPC misfortune, the inevitability of WASTED. Never at real people, real tragedies,
  real groups, or anything that mocks real violence victims. Punch at the situation, not people.
- **Excitement is rare and earned**: one or two bursts per Short, on the genuinely big moment
  (the steal, the near-escape, the payout). The contrast is the joke and the hook.
- Keep the share line in the same voice ("Send this to the friend who'd make the same decision.").

**Delivery (replaces the earlier excited-hook map):**
- **Default lines:** `[deadpan, dry humor]` or `[calm]`, normal speed (0.95–1.0). No speed-ups.
- **Dark punchlines:** `[deadpan, dry humor]` or `[sarcastic]`, with a beat of silence before them.
- **Bursts:** `[excited]` or `[barely containing excitement]` on one short line, then straight back
  to calm on the next.
- **CTA:** `[calm]` or `[deadpan, dry humor]`, never warm or salesy.
- Clarity first: normal speed, light EQ only (no de-esser), don't trim word edges.


## Narration: one natural take, checked word by word (owner, 29 Dec 2026: "seems unnatural" … "perfect the narration or I will scrap it")

The owner picked **the natural one-take** voice for Shorts and long-form. This replaces the
line-by-line delivery map and the per-line tags in the persona section.

- **One HeyGen call per Short** (per section in long-form), owner's clone
  `4b1a58b6342f49999b40b664035668f3`, `expressivenessBoost` 0.8, normal speed, **no style tags**.
  Never voice line by line and stitch: every line restarts at the same pitch and it sounds robotic.
- **Write it the way the owner talks to a friend:** full sentences with commas, not caption
  fragments. Keep the stoic, dry, dark-humour persona in the words, not in tags.
- **Keep the take whole:** no trimming of word edges, no pause squeezing, no speed change.
  Light EQ only (highpass 80, -1.5dB @280Hz, +1.5dB @3kHz, loudnorm -16). Cut the pictures to
  the voice, never the voice to the pictures.
- **Every narration line is a claim:** frame-check it before voicing (who drove, parked or moving,
  stars or no stars, distances). Fix the script, then voice it.
- **Word-by-word check before cutting:** run `tools/voqa.py` (faster-whisper small.en) on the take; every
  word must transcribe as written, with no meaning-flipping mishearings ("can't" vs "can"). Re-voice
  anything that fails. Ask for approval of the voice in the chat reply.

## Shorts are narrated (owner, Dec 2026: "I thought the short would have been narrated")

Every Short gets Liam narration by default (ElevenLabs `TX3LPaxmHKxFdv7VOQHJ`, eleven_v4, one take), unless the
owner asks for a no-voice cut. Write it as the gamer talking, witty and short (about 2.5 words a second), with the
payoff promise in the first 5 s. Use the take's word timings to place each line on its shot, with the game sound
ducked to about 28% under the voice. Captions stay as on-screen keywords and don't need to match the voice word for word.
- **The narrator says the call to action** (owner, Dec 2026), on every Short and long video. The last line is
  "If this helped, hit like, and subscribe for more." Time it so "like" and "subscribe" land as the on-screen buttons
  get tapped: put the end card's `a` about 0.6 s before "like" is said.

## House style for videos

- Brand: night `#150a2e`, pink `#ff3fbf`, sun `#ffb347`, cyan `#1fd6ff`; Poppins 900 italic + JetBrains Mono.
- Default sticker: `assets/sticker-e.png` (see `assets/README.md`).
- **Mud-race look, no purple banner** (owner, Dec 2026; replaces the earlier "explainer" look). Gameplay fills
  the frame: a 4:5 crop at y 285-1635 over a blurred, bright copy of itself, captions on the footage with a night
  stroke, the sticker top right, a progress bar and an end card. No purple header banner, purple background or
  framed panels. Reference: `tiktok-mud-racing/`. `tools/clipkit.py` builds it by default (`"layout": "full"` in
  `spec.json`; the old explainer layout only if the owner asks). `tools/thumbkit.py` builds covers (hero-poster look, see Thumbnails above).
- **Smaller captions** (owner, Dec 2026): caption text 54px, "huge" hooks 78px, kicker 24px, sub-line 30px (cut again after "Captions are too big")
  (set in `tools/clip_template_full.html`). Don't go back up to the old 92/150px.
- **No grading** (owner, 2 Jan 2027: "STOP THIS"). The old "nothing too dark / grade gameplay up / autograde per shot"
  notes are retired: footage goes out exactly as the game renders it, day or night. `tools/autograde.py` is not used.
- Keep text out of TikTok's UI: padding 200px top / 150px right / 330px bottom.
- Hook in the first second, a comment prompt at the end, and an end that loops back into the start.
- Guide videos: no story spoilers; mark disputed facts "check"; there is no Chapter 6 (five chapters, then post-game).
- Gameplay clips: the owner drops them in the latetovice Google Drive with "Anyone with the link"
  sharing; download them with curl from drive.usercontent.google.com (the connector caps at 10 MB).
  Remind the owner to set the file back to Restricted afterwards.
