# Stash bag money glitch: script and sources

**Source of the method:** Paul Yorke (@oimatrixioYT on X), screenshot supplied by the owner. The owner
confirmed "it still works" on 8 Dec 2026. Our own footage shows it: bag narcotics $600 → $1,200 after one
drop/turn/pick-up loop; the HUD bag total reads $150 → $1,350 (0:18 in the raw clip) and $150 → $2,550 (0:41).

## Steps (as shown)
1. Grab a stash bag and crouch.
2. Hold L1 (PS5) / LB (Xbox) to open the weapon wheel.
3. Go to Items and select the stash bag.
4. Drop it.
5. Don't touch the left stick; turn the camera with the right stick.
6. Pick the bag back up. Repeat.

## Voiceover (ElevenLabs eleven_v4, Liam, 37.4s, 581 credits)
Watch this stash bag double its value. Here's the glitch, step by step. Grab a stash bag, and crouch. Hold
L1, or LB on Xbox, to open the weapon wheel. Go to Items, and select the bag. Six hundred dollars in
narcotics. Drop it. Now the key part: don't touch the left stick. Use the right stick to turn the camera,
then pick the bag back up. Open it again. Twelve hundred. Drop, turn, pick up, repeat. It works on the
latest update, but glitches get patched, so use it while you can. Credit to Paul Yorke for finding it.
What's the biggest stack you've hit? Tell me in the comments.

## Build
`python3 cut.py <raw.mp4> <bg.png> vo.mp3 <base.mp4>` via `node render.js <raw.mp4> <work-dir>`.
Segment map and output timings are in `cut.py`; annotations are in `overlay.html`.
The raw clip is not committed (Drive: "Money bag glitch .mp4").
