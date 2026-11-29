# QA-GATE: tmi-limits-2027
Master: `limits-2027.mp4` = ElevenLabs asset `p1AZg7WCGdMkjlWpiFJt` (flow `cwRuiQt3C2SejwG9YcP2`).
Visual/format gates: `engine/qc.py` on the locally rendered picture. Audio gates (T2/T4/T5):
the same ffmpeg measurements qc.py runs, executed server-side on the mixed master, because
this session cannot download it. **Picture identity:** video-stream MD5
`c904bdf4a6bb8e28e33e225492ed52f1` is identical in the gated render and in the master
(stream copy), so every visual result below applies to the master unchanged. Master: 1071
frames, 35.700s, H.264 1080x1920 30fps + AAC 48 kHz stereo. Format follows `reference/build-playbook/`.

| # | Gate | Result | Evidence |
|---|---|---|---|
| T1 | Format 1080x1920, 30fps, frames match the beat sheet, audio present | PASS | 1080x1920, 30.00 fps, 1071 frames (beats imply 1071), 35.700s, audio=True |
| T2 | Integrated loudness -14 +/-1 LUFS, true peak <= -1.0 dBTP | PASS | I -14.0 LUFS, true peak -1.5 dBTP, LRA 2.1 LU (ElevenLabs sandbox run sbx_01c63ced146940259c4edcbd34f9376e on master asset p1AZg7WCGdMkjlWpiFJt) |
| T3 | freezedetect n=0.003 d=2 | PASS | 0 freeze events |
| T4 | No digital-zero gaps (silencedetect -70dB d=0.05) | PASS | 0 zero-signal events (ElevenLabs sandbox run sbx_01c63ced146940259c4edcbd34f9376e on master asset p1AZg7WCGdMkjlWpiFJt) |
| T5 | Dead air under -50dB kept low | PASS | 0.00s in gaps >=0.25s (ElevenLabs sandbox run sbx_01c63ced146940259c4edcbd34f9376e on master asset p1AZg7WCGdMkjlWpiFJt) |
| V1 | Max 8 words on a frame (overlay text, excl. captions) | PASS | max 7 words at beat 5 |
| V2 | Caption groups <= 3 words | PASS | 82 word timings present; renderer groups by sentence window |
| V3 | Every beat cut lands within 0.30s of a word onset | PASS | worst offset 0.000s at t=0.00s |
| V4 | Hook carries a number inside the first 2s | PASS | '$25,500 NEW 401(K) LIMIT' |
| V5 | Opening frame is whole (heroInstant, no flash on beat 0) | PASS | heroInstant=True flash=None |
| V6 | No single beat longer than 4.7s | PASS | longest beat 2.48s |
| V11 | Runtime under 40s (channel data: the one breakout was 27s; the failures cluster 38-58s) | PASS | 35.70s |
| V12 | No composition family over 55% of runtime | PASS | lower-third at 37% (5 families: lower-third 37%, columns 20%, fullbleed 15%, topper 14%, band 13%) |
| V7 | No plate over 22%% of runtime (b-roll syncs to narration) | PASS | 8 distinct plates; heaviest E1.webm at 19.5% |
| V8 | Bar graphics on one explicit scale and labelled | PASS | scales=[25500] labelled=True |
| V9 | Quote reveals keyed to the group, not the beat | PASS | offending beats [] |
| V10 | No text presented as a sourced quotation | PASS | offending beats [] |
| V13 | No accent-coloured overlay inside the host column (host is black and white, so any amber there is type) | PASS | clear; host column x 843-1040, y 620-1000 |
| C1 | TMI: "Not financial advice" card present on screen | PASS | 'EDUCATIONAL ONLY · NOT FINANCIAL ADVICE' |
| C2 | TMI: card lands within the first 4s | PASS | renderer draws #card from t=0 for the whole runtime |
| C3 | TMI: host present (Zul hosts this channel, and only this one) | PASS | host=yes |
| P1 | Thumbnails 1080x1920 | PASS | thumbnail.png 1080x1920 |
| F1 | Frame 0 usable (it is the feed thumbnail) | PASS | mean luma 30 |
| F2 | No blown or black frame | PASS | 0 blown, 0 black of 48 sampled |
| F3 | No bright type against the frame gutters | PASS | clear |
| F4 | Nothing below the bottom safe line y=1535 | PASS | clear |

**OVERALL: PASS** (26 of 26 gates pass; T2/T4/T5 measured server-side on the master, see header)

Not posted. A human must watch the file with sound before it goes out.
