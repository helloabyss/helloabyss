"""Cut the raw money-glitch clip into the gameplay layer for the Vox-style explainer.
Usage: python3 cut.py <source.mp4> <bg.png> <vo.mp3> <base.mp4>

The 16:9 game feed is cropped to 1534x1080 (x offset 386, keeps the weapon wheel,
the capacity panel and the money HUD) and scaled to 1080x760, placed at y=560 on the
1080x1920 background. Game audio sits low under the voiceover.
Segments: (source start, source end, speed). Output times line up with vo.mp3 word timings.
"""
import subprocess, sys

SEGMENTS = [
    (39.00, 41.70, 1.0),    # 0.00  hook: pick-up, HUD $150 -> $2,550
    (46.00, 48.10, 1.0),    # 2.70  "here's the glitch": walking with the bag
    (41.60, 43.65, 1.0),    # 4.80  step 1: bag on, crouched
    (0.00,  3.90,  1.0),    # 6.85  step 2: weapon wheel, tab to Items
    (4.00,  8.55,  1.0),    # 10.75 step 3: stash bag selected, capacity $600
    (8.60, 10.70,  1.0),    # 15.30 step 4: drop
    (12.70, 16.40, 1.0),    # 17.40 step 5: camera turn, bag on the ground
    (16.40, 18.80, 1.3333), # 21.20 step 6: pick up, HUD $150 -> $1,350
    (29.00, 31.50, 1.0),    # 23.00 open again: capacity $1,200
    (33.00, 41.19, 2.73),   # 25.50 repeat at 2.7x, HUD -> $2,550
    (44.00, 48.30, 1.0),    # 28.50 patch note
    (48.40, 54.20, 1.0),    # 32.80 credit + comment prompt
]
OFFX, CW = 386, 1534
# Brighter grade (owner: "they seem too dark"): lift mids, a touch of contrast and colour.
GRADE = "eq=gamma=1.28:brightness=0.03:contrast=1.07:saturation=1.2"
DUR = sum((b - a) / s for a, b, s in SEGMENTS)


def main(src, bg, vo, out):
    parts, labels = [], []
    for i, (a, b, sp) in enumerate(SEGMENTS):
        parts.append(f"[0:v]trim={a}:{b},setpts=(PTS-STARTPTS)/{sp},fps=30,crop={CW}:1080:{OFFX}:0,scale=1080:760,{GRADE},setsar=1[v{i}]")
        parts.append(f"[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,atempo={sp}[a{i}]")
        labels.append(f"[v{i}][a{i}]")
    parts.append("".join(labels) + f"concat=n={len(SEGMENTS)}:v=1:a=1[cv][ca]")
    parts.append(f"[1:v]loop=-1:1,fps=30,trim=0:{DUR:.3f},setpts=PTS-STARTPTS[bgv]")
    parts.append("[bgv][cv]overlay=0:560:shortest=1,format=yuv420p[vout]")
    # Game bed: lift the very quiet source, keep it well under the VO.
    parts.append("[ca]volume=14dB,highpass=f=80[bed]")
    parts.append("[2:a]aresample=48000,volume=0dB[voa]")
    parts.append("[bed][voa]amix=inputs=2:duration=first:weights='0.35 1':normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[aout]")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-i", bg, "-i", vo,
                    "-filter_complex", ";".join(parts), "-map", "[vout]", "-map", "[aout]",
                    "-c:v", "libx264", "-crf", "17", "-preset", "medium", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", f"{DUR:.3f}", out], check=True)
    print(f"wrote {out}  ~{DUR:.2f}s")


if __name__ == "__main__":
    main(*sys.argv[1:5])
