"""Build the no-commentary Chapter 3 supercut from the Twitch VOD's 10s segments.
Usage: python3 build_long.py <vod-segment-dir v/> <work-dir> <out.mp4>
Sections are lists of 10s segment indices (segment N = stream time N*10.01s). Drives, menus and gore removed."""
import os, subprocess, sys
NIGHT = "eq=gamma=1.55:brightness=0.04:contrast=1.1:saturation=1.22"
MID = "eq=gamma=1.35:brightness=0.02:contrast=1.08:saturation=1.2"
DAY = "eq=gamma=1.12:contrast=1.06:saturation=1.15"
R = lambda a, b: list(range(a, b))
SECTIONS = [  # (title, segments, grade)
    ("Moses's garage: repair and respray", R(129, 141), MID),
    ("Night robbery and escape", R(276, 319), NIGHT),
    ("Jewelry store, attempt 1", R(432, 456), MID),
    ("Bikers, a fight and a bad bike ride", R(468, 492) + R(496, 516), DAY),
    ("Jewelry store, attempt 2", R(524, 532) + R(535, 554), DAY),
    ("Sticky bombs at the bar", R(640, 670), DAY),
    ("Selling at the garage", R(786, 792), MID),
    ("The bank job and the big chase", [888] + R(897, 900) + R(901, 975) + R(998, 1008), NIGHT),
    ("Cashing the stash", R(1062, 1068), NIGHT),
    ("Street fight", R(1200, 1221), MID),
    ("Impounded", R(1272, 1278), DAY),
    ("Back to the safehouse", R(1290, 1308), DAY),
]
FONT = "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-ExtraBoldItalic.ttf"

def esc(t): return t.replace("'", "\u2019").replace(":", "\\:")

def main(vdir, work, out):
    os.makedirs(work, exist_ok=True); parts = []; t = 0.0; chapters = []
    for i, (title, segs, grade) in enumerate(SECTIONS):
        lst = os.path.join(work, f"s{i:02d}.txt")
        open(lst, "w").write("".join(f"file '{os.path.abspath(vdir)}/{n}.ts'\n" for n in segs))
        raw = os.path.join(work, f"s{i:02d}.ts"); dst = os.path.join(work, f"s{i:02d}.mp4")
        done = dst + ".done"
        if os.path.exists(done):  # resume: section already encoded
            dur = float(open(done).read()); parts.append(dst); chapters.append((t, title)); t += dur; continue
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", raw], check=True)
        dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", raw]))
        card = (f"drawbox=x=0:y=ih-190:w=iw:h=120:color=0x150a2e@0.72:t=fill:enable='lt(t,4)',"
                f"drawtext=fontfile={FONT}:text='{esc(title.upper())}':x=60:y=h-162:fontsize=52:fontcolor=white:enable='lt(t,4)',"
                f"drawbox=x=60:y=ih-96:w=180:h=6:color=0xff3fbf:t=fill:enable='lt(t,4)'")
        vf = f"fps=30,{grade},{card},fade=t=in:d=0.4,fade=t=out:st={dur - 0.4:.2f}:d=0.4"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-vf", vf,
                        "-af", f"afade=t=in:d=0.4,afade=t=out:st={dur - 0.4:.2f}:d=0.4,loudnorm=I=-16:TP=-1.5:LRA=11",
                        "-c:v", "libx264", "-crf", "21", "-preset", "veryfast", "-pix_fmt", "yuv420p",
                        "-c:a", "aac", "-b:a", "160k", "-ar", "48000", dst], check=True)
        os.remove(raw); parts.append(dst); open(done, "w").write(f"{dur}")
        chapters.append((t, title)); t += dur
        print(f"section {i} {title}: {dur:.0f}s", flush=True)
    lst = os.path.join(work, "all.txt"); open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", "-movflags", "+faststart", out], check=True)
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "chapters.txt"), "w") as f:
        for s, title in chapters: f.write(f"{int(s // 60)}:{int(s % 60):02d} {title}\n")
    print("wrote", out, f"{t / 60:.1f} min")

if __name__ == "__main__":
    main(*sys.argv[1:4])
