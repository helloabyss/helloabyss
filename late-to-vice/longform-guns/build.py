"""Cut the gun tutorial to its voiceover.
Usage: python3 build.py <vod.mp4 (Twitch VOD 2968889860, 26 Dec)> <vo.mp3> <work> <out.mp4>
vo.txt paragraphs <-> PARAS below. Shots are stream seconds; the last shot of a paragraph runs on as long as needed."""
import json, os, re, subprocess, sys
DAY = "eq=gamma=1.12:contrast=1.06:saturation=1.15"
MID = "eq=gamma=1.3:brightness=0.02:contrast=1.08:saturation=1.18"
NIGHT = "eq=gamma=1.55:brightness=0.04:contrast=1.1:saturation=1.22"
FONT = "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-ExtraBoldItalic.ttf"
E, V, P = MID, DAY, DAY   # Euroform (night garage), Vice Auto, Pay 'n' Spray
V4 = "/tmp/claude-0/s/280785235028/scratchpad/tw4/vod.mp4"   # 72-min VOD 2968756715 (first Iron & Oak trip)
M = MID
PARAS = [
    (None, [(19880.5, 2.5, M), (19892.5, 2.2, M), (19924.5, 2.6, M), (19430, 30, M)]),
    (None, [(19436, 30, M)]),
    ("Part 1: The four bars", [(6609, 30, M)]),
    (None, [(19460, 30, M)]),
    (None, [(6614, 4, M), (6575, 30, M)]),
    ("Part 2: Pick your shop", [(6564, 3, M), (6555.5, 6, M), (19430, 3, M), (("v4", 2699), 30, M)]),
    (None, [(19846, 30, M)]),
    ("Part 3: Bundle or not?", [(19460, 4, M), (19786, 4, M), (19800, 3, M), (19816, 3, M), (19820, 30, M)]),
    ("Part 4: What mods do", [(19868, 3, M), (19746, 1.2, M), (19751, 2.5, M), (19748, 2, M), (19865, 2.2, M), (19706, 2.2, M), (19745, 1.3, M), (6639, 3, M), (("v4", 2940), 3, M), (19613, 30, M)]),
    ("Part 5: Two arsenals", [(19547, 4.5, M), (19982, 3, M), (20035, 30, M)]),
    (None, [(19628, 3, M), (19625, 3, M), (19532, 3, M), (19538, 30, M)]),
    ("Worth it?", [(20159, 4, M), (21130, 4, DAY), (6627, 30, M)]),
    (None, [(19892, 3.5, M), (20054, 5, M), (19637, 2.6, M), (20055, 30, M)]),
    (None, [(6756, 4, NIGHT), (20195, 30, M)]),
    ("The short version", [(19460, 3, M), (6556, 3, M), (19816, 3, M), (19881, 30, M)]),
    (None, [(6675, 30, NIGHT)]),
]
def run(*a): subprocess.run(list(a), check=True)
def dur(f): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]))

def split_points(vo, paras_text):
    out = subprocess.run(["ffmpeg", "-i", vo, "-af", "silencedetect=n=-38dB:d=0.3", "-f", "null", "-"], capture_output=True, text=True).stderr
    sil = [(float(a) + float(b)) / 2 for a, b in re.findall(r"silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)", out)]
    total = dur(vo); chars = [len(t) for t in paras_text]; tot = sum(chars); cuts = [0.0]; acc = 0
    for c in chars[:-1]:
        acc += c; guess = total * acc / tot
        near = [x for x in sil if abs(x - guess) < 4 and x > cuts[-1] + 1]
        cuts.append(min(near, key=lambda x: abs(x - guess)) if near else guess)
    return cuts + [total]

def clip(vod, work, name, start, length, grade, vf_extra=""):
    if isinstance(start, tuple): vod, start = V4, start[1]
    out = os.path.join(work, name + ".mp4")
    vf = f"fps=30,{grade}" + (f",{vf_extra}" if vf_extra else "")
    run("ffmpeg", "-y", "-loglevel", "error", "-ss", f"{start:.2f}", "-i", vod, "-t", f"{length:.3f}", "-vf", vf,
        "-af", "aresample=48000", "-c:v", "libx264", "-crf", "17", "-preset", "medium", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "160k", "-ac", "2", out)
    return out

def main(vod, vo, work, out):
    os.makedirs(work, exist_ok=True)
    here = os.path.dirname(os.path.abspath(__file__))
    paras_text = open(os.path.join(here, "vo.txt")).read().strip().split("\n\n")
    assert len(paras_text) == len(PARAS), (len(paras_text), len(PARAS))
    cj = os.path.join(here, "cuts.json")
    cuts = ([0.0] + [max(0.0, c - 0.2) for c in json.load(open(cj))[1:]] + [dur(vo)]) if os.path.exists(cj) else split_points(vo, paras_text)
    print("paragraph starts:", [round(c, 1) for c in cuts], flush=True)
    pieces = []
    for p, (title, shots) in enumerate(PARAS):
        need = cuts[p + 1] - cuts[p]; parts = []; left = need
        for k, (s, mx, g) in enumerate(shots):
            if left <= 0.05: break
            ln = left if k == len(shots) - 1 else min(mx, left)
            extra = ""
            if title == "Checklist":
                extra = f"boxblur=18:2,movie={here}/checklist.png[c];[in][c]overlay=0:0"
            parts.append(clip(vod, work, f"p{p:02d}_{k}", s, ln, g, extra) if not extra else checklist_clip(vod, work, f"p{p:02d}_{k}", s, ln, g, here)); left -= ln
        lst = os.path.join(work, f"p{p:02d}.txt"); open(lst, "w").write("".join(f"file '{x}'\n" for x in parts))
        para = os.path.join(work, f"p{p:02d}.mp4"); vf = "null"
        if title and title != "Checklist":
            t = title.replace("'", "\u2019").replace(":", "\\:").replace("$", "\\$")
            vf = (f"drawbox=x=0:y=ih-190:w=iw:h=120:color=0x08080a@0.72:t=fill:enable='lt(t,3.5)',"
                  f"drawtext=fontfile={FONT}:text='{t.upper()}':x=60:y=h-162:fontsize=52:fontcolor=white:enable='lt(t,3.5)',"
                  f"drawbox=x=60:y=ih-96:w=180:h=6:color=0xe0302a:t=fill:enable='lt(t,3.5)'")
        run("ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-vf", vf, "-c:v", "libx264", "-crf", "17",
            "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "copy", para)
        pieces.append(para); print(f"para {p}: {need:.1f}s", flush=True)
    lst = os.path.join(work, "all.txt"); open(lst, "w").write("".join(f"file '{x}'\n" for x in pieces))
    picture = os.path.join(work, "picture.mp4")
    run("ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", picture)
    run("ffmpeg", "-y", "-loglevel", "error", "-i", picture, "-i", vo, "-filter_complex",
        "[0:a]volume=0.10[g];[1:a]loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[v];[g][v]amix=inputs=2:duration=longest:normalize=0[a]",
        "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out)
    print("wrote", out, f"{dur(out):.1f}s")

def checklist_clip(vod, work, name, start, length, grade, here):
    out = os.path.join(work, name + ".mp4")
    run("ffmpeg", "-y", "-loglevel", "error", "-ss", f"{start:.2f}", "-i", vod, "-i", os.path.join(here, "checklist.png"), "-t", f"{length:.3f}",
        "-filter_complex", f"[0:v]fps=30,{grade},boxblur=20:2[b];[b][1:v]overlay=0:0,format=yuv420p[v]", "-map", "[v]", "-map", "0:a",
        "-af", "aresample=48000", "-c:v", "libx264", "-crf", "17", "-preset", "medium", "-c:a", "aac", "-b:a", "160k", "-ac", "2", out)
    return out

if __name__ == "__main__":
    main(*sys.argv[1:5])
