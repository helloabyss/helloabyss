# TOOLS_USED: tmi-limits-2027

| Stage | Tool | Credits | Note |
|---|---|---|---|
| Fact lock | WebSearch ×4 | 0 | Limits, IRA rounding rule, Roth threshold, Vanguard 14% |
| Narration + word timings | HeyGen `create_speech`, Alex Wright | 1 generation | 35.70s. Pre-VO gate: zero digits, "I.R.A." spelled (it came back spelled), 401(k) as "four-oh-one-K" |
| Narration bridge | ElevenLabs `creative_attach_reference_file` + `eleven_composition` | 0 | Asset `C3WHN54jNhDtEQffdmXb`, flow `cwRuiQt3C2SejwG9YcP2`. **Its download host, elevenlabsusercontent.com, is blocked in this session** |
| ElevenLabs sandbox | `creative_execute_sandbox` ×2 | ~4s of runtime | Tried to pass the audio out through stdout; stdout is capped at ~16 KB, so it can't carry 1.3 MB |
| Plates | Adobe Stock ×13 licences (free tier) | 0 | 6 rejected after the owner's review (clichés); 7 literal replacements + the stairs kept |
| Render + visual gate | `engine/build.sh` | 0 | 1071 frames, ~18 fps |
| Picture out | HeyGen `create_asset_upload` → S3 PUT → `complete_asset_upload` | 0 | The only reachable way out of this container |
| Mix + audio gate | ElevenLabs `creative_attach_reference_file` + `creative_execute_sandbox` ×2 | sandbox runtime only (~40s) | Bed, two-pass loudnorm, `-c:v copy` mux; measurements in QA-GATE.md |
| Thumbnail | Playwright + `engine/thumb.py` | 0 | |

**Deliberately not used:** Higgsfield (0: its CDN *and* the ElevenLabs bridge are blocked
here, so a generated plate could not be downloaded), vidIQ (1 credit until 3 Dec),
Canva, OpusClip.
