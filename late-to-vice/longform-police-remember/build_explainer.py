"""Cut the police-recognition explainer to the voiceover.
Usage: python3 build_explainer.py <vod-segment-dir v/> <vo.mp3> <work> <out.mp4>
The VO is split into its 18 paragraphs at the longest pauses; each paragraph gets the shots below
(stream seconds, from Twitch VOD 2967434555), filled in order, the last shot running on as long as needed."""
import os, re, subprocess, sys
NIGHT = "eq=gamma=1.55:brightness=0.04:contrast=1.1:saturation=1.22"
MID = "eq=gamma=1.35:brightness=0.02:contrast=1.08:saturation=1.2"
DAY = "eq=gamma=1.12:contrast=1.06:saturation=1.15"
MENU = "null"
# (part title shown on screen or None, [(stream_start, max_seconds, grade), ...])
PARAS = [
    (None, [(12722, 9, DAY)]),
    (None, [(9724, 4, NIGHT), (12730, 6, DAY), (9300, 30, NIGHT)]),
    ("Part 1: The game sees you", [(2890, 40, NIGHT)]),
    (None, [(8040, 8, MENU), (9330, 30, NIGHT)]),
    ("Part 2: Lose the cops or lose the loot", [(4338, 8, MID), (4504, 30, NIGHT)]),
    (None, [(4513, 4, NIGHT), (4542, 20, DAY)]),
    (None, [(5318, 5, DAY), (5447, 12, DAY), (5468, 5, DAY), (5489, 5, DAY), (5519, 20, DAY)]),
    ("Part 3: Your car is evidence", [(9290, 14, NIGHT), (9334, 8, NIGHT), (9342, 30, NIGHT)]),
    (None, [(9722, 6, NIGHT), (12722, 30, DAY)]),
    ("Part 4: How to clean a car", [(1335, 4, MID), (1390, 9, MID), (1373, 30, MID)]),
    (None, [(11160, 30, MENU)]),
    (None, [(1362, 30, MID)]),
    ("Part 5: Keep what you steal", [(10620, 30, NIGHT)]),
    (None, [(5504, 30, DAY)]),
    (None, [(12192, 6, DAY), (12900, 40, DAY)]),
    ("Recap", [(12000, 40, DAY)]),
    ("What we don't know (yet)", [(12960, 40, DAY)]),
    (None, [(13020, 30, DAY)]),
]
VOD = "https://d2nvs31859zcd8.cloudfront.net/bb26594573f77f53e42d_vicetroybillion_320377251799_1798088171"
FONT = "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-ExtraBoldItalic.ttf"

def run(*a): subprocess.run(list(a), check=True)
def dur(f): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]))

def split_points(vo, n, paras_text):
    """Paragraph starts: each paragraph's share of the characters, snapped to the nearest pause."""
    out = subprocess.run(["ffmpeg", "-i", vo, "-af", "silencedetect=n=-38dB:d=0.25", "-f", "null", "-"], capture_output=True, text=True).stderr
    sil = [(float(a) + float(b)) / 2 for a, b in re.findall(r"silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)", out)]
    total = dur(vo); chars = [len(t) for t in paras_text]; tot = sum(chars); cuts = [0.0]; acc = 0
    for c in chars[:-1]:
        acc += c; guess = total * acc / tot
        near = [x for x in sil if abs(x - guess) < 3 and x > cuts[-1] + 1]
        cuts.append(min(near, key=lambda x: abs(x - guess)) if near else guess)
    return cuts + [total]

def clip(vdir, work, name, start, length, grade):
    a = int(start // 10); b = int((start + length) // 10) + 1  # same "N*10" timeline used to pick the shots
    for i in range(a, b + 1):  # fetch any 10s segment not downloaded yet
        f = os.path.join(vdir, f"{i}.ts")
        if not os.path.exists(f):
            run("curl", "-sS", "--retry", "3", "-o", f, f"{VOD}/chunked/{i}.ts")
    lst = os.path.join(work, name + ".txt")
    open(lst, "w").write("".join(f"file '{os.path.abspath(vdir)}/{i}.ts'\n" for i in range(a, b + 1)))
    out = os.path.join(work, name + ".mp4")
    run("ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-ss", f"{start - a * 10:.2f}", "-t", f"{length:.3f}",
        "-vf", f"fps=30,{grade}", "-af", "aresample=48000", "-c:v", "libx264", "-crf", "19", "-preset", "veryfast", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "160k", "-ac", "2", out)
    return out

def main(vdir, vo, work, out):
    os.makedirs(work, exist_ok=True)
    paras_text = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "vo.txt")).read().strip().split("\n\n")
    assert len(paras_text) == len(PARAS), len(paras_text)
    cuts = split_points(vo, len(PARAS), paras_text)
    print("paragraph starts:", [round(c, 1) for c in cuts], flush=True)
    pieces = []
    for p, (title, shots) in enumerate(PARAS):
        need = cuts[p + 1] - cuts[p]; parts = []; left = need
        for k, (s, mx, g) in enumerate(shots):
            if left <= 0.05: break
            ln = left if k == len(shots) - 1 else min(mx, left)
            parts.append(clip(vdir, work, f"p{p:02d}_{k}", s, ln, g)); left -= ln
        lst = os.path.join(work, f"p{p:02d}.txt"); open(lst, "w").write("".join(f"file '{x}'\n" for x in parts))
        para = os.path.join(work, f"p{p:02d}.mp4")
        vf = "null"
        if title:
            t = title.replace("'", "\u2019").replace(":", "\\:")
            vf = (f"drawbox=x=0:y=ih-190:w=iw:h=120:color=black@0.62:t=fill:enable='lt(t,3.5)',"
                  f"drawtext=fontfile={FONT}:text='{t.upper()}':x=60:y=h-162:fontsize=52:fontcolor=white:enable='lt(t,3.5)',"
                  f"drawbox=x=60:y=ih-96:w=180:h=6:color=0xff3fbf:t=fill:enable='lt(t,3.5)'")
        run("ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-vf", vf, "-c:v", "libx264", "-crf", "19",
            "-preset", "veryfast", "-pix_fmt", "yuv420p", "-c:a", "copy", para)
        pieces.append(para); print(f"para {p}: {need:.1f}s", flush=True)
    lst = os.path.join(work, "all.txt"); open(lst, "w").write("".join(f"file '{x}'\n" for x in pieces))
    picture = os.path.join(work, "picture.mp4")
    run("ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", picture)
    # Game audio ducked well under the VO (also keeps any radio music low).
    run("ffmpeg", "-y", "-loglevel", "error", "-i", picture, "-i", vo, "-filter_complex",
        "[0:a]volume=0.12[g];[1:a]loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[v];[g][v]amix=inputs=2:duration=longest:normalize=0[a]",
        "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out)
    print("wrote", out, f"{dur(out):.1f}s")

if __name__ == "__main__":
    main(*sys.argv[1:5])
