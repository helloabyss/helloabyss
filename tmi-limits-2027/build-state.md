# build-state — tmi-limits-2027

**State: picture locked and gated (all visual gates PASS). NOT SHIPPABLE yet.**
The narration exists but is not in the master. Audio gates T2/T4/T5 are unmet.

## Why
This cloud session runs on the **Default** environment, whose network allows no hosts.
The narration lives on `elevenlabsusercontent.com` (and HeyGen's CDN), both refused here.
The same session also cannot push the picture out: Adobe's upload host and every other
relay tried are refused. The owner's saved **helloabyss** environment allows
`elevenlabsusercontent.com`, but a running session cannot switch environments.

## Finish, in a session on the `helloabyss` environment (or on the owner's Mac)
1. Get the narration. It is ElevenLabs asset `C3WHN54jNhDtEQffdmXb`:
   `creative_get_available_assets` with that id → curl its `preview_url` to `vo-raw.mp3`.
   (Do not regenerate it. That costs a HeyGen generation, and the word timings in
   `words.json` belong to this take.)
2. `ffmpeg -i vo-raw.mp3 -ar 48000 -ac 2 vo.wav && engine/bed.sh vo.wav vo-bed.wav`
3. Re-license the plates if the container is fresh (IDs in CLIPS.md, grades in
   `../engine/getwarm.sh`; E1 has its own filter in TOOLS/CLIPS), or keep these.
4. `engine/build.sh tmi-limits-2027 $PWD/tmi-limits-2027/limits-2027.mp4`. It must exit 0.
5. On the Mac only: run the tier-1 screen recordings in `clips.spec.json` and swap them
   in for E1 and O1, the two under-served lines.

## Verification checklist (a human watches it before upload)
- [ ] The snap lands on "catch" (22.5–23.8s)
- [ ] The 401(k) vs IRA bar reads at a glance: the long bar is $25,500
- [ ] No face in any frame; Zul's text column stays clear
- [ ] "Educational only · Not financial advice" card visible from frame 0
- [ ] DISCLAIMER.md text is at the bottom of the description (paste-in.md has it)
