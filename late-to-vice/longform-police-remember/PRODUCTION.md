# Production: police-recognition explainer

- **VO:** ElevenLabs, voice Liam `TX3LPaxmHKxFdv7VOQHJ`, model eleven_v4, one take, 2,824 characters, 164.6s.
  Flow `QJUZPm7ILkSh1B2YoOPX`. File: `police-vo.mp3`. Text: `vo.txt` (one paragraph per shot block).
  Liam reads fast, so the video is 2:45, not the ~7 min the script estimated.
- **Edit:** `python3 build_explainer.py <vod segments dir> police-vo.mp3 <work> <out.mp4>`.
  Paragraph timings come from each paragraph's share of the text, snapped to the nearest pause in the VO.
  Shots are stream seconds from VOD 2967434555; missing 10s segments are fetched from Twitch's CDN.
  Part titles: black band at 62%, white JetBrains Mono, pink rule (no purple banner).
- **Grade:** NIGHT gamma 1.55, MID 1.35, DAY 1.12 (owner: nothing too dark).
- **Checked:** a frame from every paragraph matched its line (one wrong garage-menu shot fixed); loudness -16.9 LUFS.
- **Not checked:** the audio by ear (no playback here); whether radio music bleeds through the ducked game audio.
- **Drive upload refused:** the Drive connector caps uploads at ~7 MB, so the MP4 was sent in chat instead.
