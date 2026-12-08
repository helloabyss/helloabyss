"""Base layer for "Glitch File 001: patched". Footage for the first 8.2s (the old glitch,
graded up), then the last frame is held under the opaque money board drawn by overlay.html.
Usage: python3 cut.py <glitch-source.mp4> <bg.png> vo.mp3 <base.mp4>
"""
import subprocess, sys

SEGMENTS = [
    (39.00, 41.70, 1.0),  # 0.00 HUD jumps to $2,550 -> PATCHED stamp
    (4.00,  9.50,  1.0),  # 2.70 wheel, $600, drop (under the update card)
]
DUR = 41.6
FOOT = sum((b - a) / s for a, b, s in SEGMENTS)
OFFX, CW = 386, 1534
GRADE = "eq=gamma=1.28:brightness=0.03:contrast=1.07:saturation=1.2"


def main(src, bg, vo, out):
    p, lab = [], []
    for i, (a, b, s) in enumerate(SEGMENTS):
        p.append(f"[0:v]trim={a}:{b},setpts=(PTS-STARTPTS)/{s},fps=30,crop={CW}:1080:{OFFX}:0,scale=1080:760,{GRADE},setsar=1[v{i}]")
        p.append(f"[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS[a{i}]")
        lab.append(f"[v{i}][a{i}]")
    p.append("".join(lab) + f"concat=n={len(SEGMENTS)}:v=1:a=1[cv0][ca]")
    p.append(f"[cv0]tpad=stop_mode=clone:stop_duration={DUR - FOOT + 1:.2f}[cv]")
    p.append(f"[1:v]loop=-1:1,fps=30,trim=0:{DUR},setpts=PTS-STARTPTS[bgv]")
    p.append("[bgv][cv]overlay=0:560:shortest=1,format=yuv420p[vout]")
    p.append(f"[ca]volume=14dB,highpass=f=80,apad=whole_dur={DUR}[bed]")
    p.append("[2:a]aresample=48000[voa]")
    p.append("[bed][voa]amix=inputs=2:duration=longest:weights='0.35 1':normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[aout]")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-i", bg, "-i", vo, "-filter_complex", ";".join(p),
                    "-map", "[vout]", "-map", "[aout]", "-t", str(DUR), "-c:v", "libx264", "-crf", "17", "-preset", "medium",
                    "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", out], check=True)
    print(f"wrote {out} {DUR}s")


if __name__ == "__main__":
    main(*sys.argv[1:5])
