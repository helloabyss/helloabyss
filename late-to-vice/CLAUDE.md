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

## Before you post
- [ ] Watched it once with sound
- [ ] Cover set on both apps
- [ ] Facts flagged "check" in the guide confirmed in your game (guide videos only)
````

## House style for videos

- Brand: night `#150a2e`, pink `#ff3fbf`, sun `#ffb347`, cyan `#1fd6ff`; Poppins 900 italic + JetBrains Mono.
- Default sticker: `assets/sticker-e.png` (see `assets/README.md`).
- **Mud-race look, no purple banner** (owner, Dec 2026; replaces the earlier "explainer" look). Gameplay fills
  the frame: a 4:5 crop at y 285-1635 over a blurred, bright copy of itself, captions on the footage with a night
  stroke, the sticker top right, a progress bar and an end card. No purple header banner, purple background or
  framed panels. Reference: `tiktok-mud-racing/`. `tools/clipkit.py` builds it by default (`"layout": "full"` in
  `spec.json`; the old explainer layout only if the owner asks). `tools/make_thumb.py` builds a full-image cover
  with light neutral shading.
- **Smaller captions** (owner, Dec 2026): caption text 68px, "huge" hooks 104px, kicker 28px, sub-line 36px
  (set in `tools/clip_template_full.html`). Don't go back up to the old 92/150px.
- **Nothing too dark** (owner, Dec 2026). Grade gameplay up (`clipkit.DEFAULT_GRADE`, gamma ~1.55 for
  night footage) and keep the blurred fill bright.
- Keep text out of TikTok's UI: padding 200px top / 150px right / 330px bottom.
- Hook in the first second, a comment prompt at the end, and an end that loops back into the start.
- Guide videos: no story spoilers; mark disputed facts "check"; there is no Chapter 6 (five chapters, then post-game).
- Gameplay clips: the owner drops them in the latetovice Google Drive with "Anyone with the link"
  sharing; download them with curl from drive.usercontent.google.com (the connector caps at 10 MB).
  Remind the owner to set the file back to Restricted afterwards.
