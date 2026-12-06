# TikTok / YouTube Short: mud race crash edit (30.4s, 1080x1920, game audio)

Source: "Mud racing gta 6 .mp4" from the latetovice Google Drive (61s, 1920x1080 60fps). Not committed (60 MB).
Thumbnail: `thumbnail.jpg` (from `thumbnail.html` over `thumb-bg.jpg`, source frame at 17.0s). `late-to-vice-mud-racing-cover-frame.mp4` is the same edit with the thumbnail as frame 1, so it can be picked in any cover-frame picker.
Rebuild: `python3 cut.py <source.mp4> base.mp4` then `node render.js base.mp4 <frames-dir> late-to-vice-mud-racing.mp4`.
`cut.py` holds the segment list (source times, speed, zoom); `overlay.html` holds the captions and their timings.

## Structure (retention notes)

| Edit time | Source | What happens | Why |
|---|---|---|---|
| 0–3.05s | 15.5–17.45 (flip at 0.5x, zoomed) | Cold open on crash 1: "I was in 5th..." | Payoff first, question in the first second |
| 3.05–6.25s | 0–3.2 | "30 seconds earlier", countdown and GO! | Rewind sets up the story |
| 6.25–9.85s | 6.0–9.6 | "Climbing the pack", P8 → P5 | Stakes: you're doing well |
| 9.85–15.55s | 13.6–19.3 | "Watch the truck...", BOOM, "5th → 11th in one second" | Viewers rewatch to see the truck |
| 15.55–22.05s | 24–37 at 2x | "Fought back...", P13 → P9 | Loading screen and map menu cut; speed keeps pace |
| 22.05–28.75s | 37.5–42.6 (crash at 0.5x) | "Clean line. Easy podium." → "...or not" → "9th → 13th AGAIN" | Set-up, then the punchline |
| 28.75–30.4s | 42.6–44.2 | "Rate the crash 1 to 10" + sticker | Comment prompt; loops back into the crash |

Audio is the original game audio, loudness-normalised to -14 LUFS (TikTok/Shorts level). Slow-mo sections are time-stretched.
If you add a trending sound, add it inside the TikTok app at low volume under the game audio, so the licence is handled there.

## TikTok caption

I was in 5th... 💀 GTA 6 mud race went from podium to clown show twice. Rate the crash 1-10 👇 #GTA6 #GTAVI #GTA6Funny #GTA6Fails #LateToVice

## YouTube Shorts

**Title:** I Was in 5th Place... GTA 6 Mud Race Crash 💀 #shorts
**Description:** Two crashes, one race, zero podium. Rate the crash 1-10 in the comments. #GTA6 #GTAVI #shorts

**Pinned comment idea:** "The truck saw me. Don't let anyone tell you otherwise."
