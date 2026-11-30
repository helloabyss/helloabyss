# What keeps a viewer watching: principles, measured

Owner, 2026-11-30, after the mission-look re-cut:

> "You are missing the point. I didn't tell them how to make that video, they learned
> over time what I don't want. I don't want you to copy that video as the style bible.
> Just learn to make videos like that with visual effects that keep the viewer engaged."
> "I was in awe watching that video. It kept me engaged. Do better."

So the reference (`reference/GROK-PX-LONGFORM-TEARDOWN.md`) is **evidence of what
works, not a look to wear**. Its starfield, navy and gold were right for *its* story
(a spacecraft). Copying them onto a story about tokens was the mistake. What
transfers is the mechanics, and those are measured by `engine/engagement.py` and
gated in `engine/qc.py` (E1 to E3).

## What the measurement showed (2026-11-30)

| | cuts/min | median shot | dead seconds | longest still | quietest 10% of audio |
|---|---|---|---|---|---|
| Reference long-form (519s) | **9.9** | 4.4s | 32% | 26.8s | **-27 dB** |
| px-tokens v1 | 22.1 | 2.1s | 2% | 2.6s | -43 dB |
| TMI shorts (3) | 14.5–23.5 | 1.8–2.7s | 0–3% | 3.0–6.6s | -54 to -55 dB |
| **px-tokens v2** | 14.3 | 2.75s | **0%** | 5.5s | **-31.7 dB** |

The reference cuts **less** than we do and moves less. Faster cutting was never the
lever we were missing. These were:

1. **Sound under every second.** It sits about 20 dB louder in its quietest moments,
   because a score never stops. We had digital quiet or room tone between lines,
   which is exactly where a thumb swipes. Now `engine/score.py` lays a score, ducks it
   under the voice, and **drops it out** under the one reveal that matters, because
   silence is the loudest thing in a scored video.
2. **Numbers are events, not labels.** A clock ticks, a signal travels, a battery
   drains, a count runs up. The viewer watches a number *happen*. In the engine:
   `count` (a stat runs up to its value over 0.9s, ticking), `chop` (the word is sliced
   into tokens and its letters go dark), and `spell` (the fix performed, the R's lit
   and counted live).
3. **Show the mechanism, in the subject's own world.** The ground is what the story is
   about. For a story about how a model reads, that is text already cut into tokens
   (`engine/glyphfield.py`), made here and not borrowed.
4. **Sound is tied to picture.** Every effect fires from an on-screen event in
   `beats.json` (a scene change, a ✕, a ✓, a counted letter), so it lands on the frame
   and can't drift. Use it sparingly: a whoosh on every graphic swap reads as a preset.
   A whoosh goes only on a change of scene, with at least 0.9s between cues.
5. **Story with stakes.** The reference's arc runs countdown, crisis, fail, fail,
   then the fix works. Write the line so there is something to *lose*, and pay it off
   on screen.

## Gates (qc.py)

- **E1** quietest 10% of audio >= -38 dB
- **E2** dead seconds <= 10%
- **E3** nothing happens for longer than 6s

## Sound library

`engine/audio/manifest.json` lists the score and sound effects by HeyGen library id.
The files themselves are gitignored. ⚠️ **Licence not verified for use outside HeyGen
renders.** The music is HeyGen "Astral Generated" (AI-generated), so a Content ID claim
is unlikely but not ruled out. Check HeyGen's terms before monetised upload. If in doubt,
swap in a cleared track via `score.json`.
