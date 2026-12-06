"""Cut the raw mud-race clip into a vertical 1080x1920 base edit (no captions).
Usage: python3 cut.py <source.mp4> <base.mp4>
Segments: (source start, source end, speed, zoom). Times are in the source clip.
"""
import subprocess, sys

SEGMENTS = [
    (15.50, 16.35, 1.0, 1.10),  # A  hook: lead-in to crash 1
    (16.35, 17.45, 0.5, 1.25),  # B  hook: the flip, slow-mo
    (0.00,  3.20,  1.0, 1.00),  # C  rewind: countdown, GO!
    (6.00,  9.60,  1.0, 1.00),  # D  climbing the pack
    (13.60, 16.10, 1.0, 1.00),  # E1 run-up, truck alongside
    (16.10, 17.80, 1.0, 1.20),  # E2 impact, zoom punch
    (17.80, 19.30, 1.0, 1.10),  # F  on the ground (5th -> 11th)
    (24.00, 37.00, 2.0, 1.00),  # G  fight back, 2x (loading screen and map cut)
    (37.50, 39.20, 1.0, 1.00),  # H  clean line... 
    (39.20, 40.80, 0.5, 1.25),  # I  crash 2, slow-mo
    (40.80, 42.60, 1.0, 1.10),  # J  on the ground (9th -> 13th)
    (42.60, 44.20, 1.0, 1.00),  # K  under the end card
]

def main(src, out):
    parts, labels = [], []
    for i, (a, b, sp, z) in enumerate(SEGMENTS):
        parts.append(f"[0:v]trim={a}:{b},setpts=(PTS-STARTPTS)/{sp},crop=iw/{z}:ih/{z},scale=1920:1080,fps=30,setsar=1[v{i}]")
        parts.append(f"[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,atempo={sp}[a{i}]")
        labels.append(f"[v{i}][a{i}]")
    parts.append("".join(labels) + f"concat=n={len(SEGMENTS)}:v=1:a=1[cv][ca]")
    # Vertical: blurred full frame behind, centre 4:5 crop (keeps the rider) scaled to 1080x1350.
    parts.append("[cv]split[bgs][fgs]")
    parts.append("[bgs]scale=-2:1920,crop=1080:1920,boxblur=24:2,eq=brightness=-0.18:saturation=0.8[bg]")
    parts.append("[fgs]crop=864:1080,scale=1080:1350[fg]")
    parts.append("[bg][fg]overlay=0:285[vout]")
    parts.append("[ca]loudnorm=I=-14:TP=-1.5:LRA=11[aout]")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-filter_complex", ";".join(parts),
                    "-map", "[vout]", "-map", "[aout]", "-c:v", "libx264", "-crf", "17", "-preset", "medium",
                    "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", out], check=True)
    total = sum((b - a) / sp for a, b, sp, _ in SEGMENTS)
    print(f"wrote {out}  ~{total:.2f}s")

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
