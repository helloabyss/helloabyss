"""Cut the car-mod tutorial to its voiceover.
Usage: python3 build.py <vod.mp4 (Twitch VOD 2968889860, 26 Dec)> <vo.mp3> <work> <out.mp4>
vo.txt paragraphs <-> PARAS below. Shots are stream seconds; the last shot of a paragraph runs on as long as needed."""
import json, os, re, subprocess, sys
DAY = "eq=gamma=1.12:contrast=1.06:saturation=1.15"
MID = "eq=gamma=1.3:brightness=0.02:contrast=1.08:saturation=1.18"
NIGHT = "eq=gamma=1.55:brightness=0.04:contrast=1.1:saturation=1.22"
FONT = "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-ExtraBoldItalic.ttf"
E, V, P = MID, DAY, DAY   # Euroform (night garage), Vice Auto, Pay 'n' Spray
PARAS = [
    (None, [(932, 4, E), (1284, 4, E), (1330, 30, NIGHT)]),
    (None, [(1204, 3, E), (20697, 30, P)]),
    (None, [(16140, 6, DAY), (20410, 40, DAY)]),
    ("Part 1: Which garage does what", [(20582, 3, P), (20594, 3, P), (20685, 5, P), (20697, 30, P)]),
    (None, [(16232, 4, V), (16270, 2.5, V), (16300, 30, V)]),
    (None, [(924, 3, NIGHT), (940, 6, E), (946, 6, E), (952, 30, E)]),
    (None, [(972, 4.5, E), (16292, 4, V), (1116, 3.2, E), (1060, 3.7, E), (1290, 3.4, E), (16260, 30, V)]),
    ("Part 2: Before you spend", [(16244.3, 4, V), (20685, 30, P)]),
    ("Part 3: Pro Builds", [(972, 3, E), (1000, 4.5, E), (1013, 2, E), (1015, 4, E), (1040, 3.5, E), (1019, 30, E)]),
    (None, [(1004, 3.8, E), (1250, 4.4, E), (1245, 2, E), (1248, 30, E)]),
    (None, [(986, 4, E), (982, 1.8, E), (1239, 30, E)]),
    ("Part 4: Performance", [(1060, 2.6, E), (1076, 2.2, E), (1078, 3.4, E), (16396, 4.8, V), (16400, 7.4, V), (16420, 30, V)]),
    (None, [(1100, 3, E), (16332, 4, V), (16344, 30, V)]),
    ("Part 5: Cheap style", [(1181, 3.2, E), (1125, 3.5, E), (1140, 2, E), (1157.25, 0.8, E), (1163.6, 3.8, E), (1190, 30, E)]),
    (None, [(16301, 6, V), (20697, 30, P)]),
    (None, [(1276, 3.5, E), (1269, 3.5, E), (16268, 4.5, V), (1308, 3, E), (1290, 30, E)]),
    ("The $100 trick", [(20594, 5, P), (20697, 7, P), (20709, 30, P)]),
    (None, [(1290, 3.5, E), (961, 4.5, E), (16247, 30, V)]),
    ("Checklist", [(16340, 60, V)]),
    (None, [(16150, 40, DAY)]),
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
            vf = (f"drawbox=x=0:y=ih-190:w=iw:h=120:color=0x150a2e@0.72:t=fill:enable='lt(t,3.5)',"
                  f"drawtext=fontfile={FONT}:text='{t.upper()}':x=60:y=h-162:fontsize=52:fontcolor=white:enable='lt(t,3.5)',"
                  f"drawbox=x=60:y=ih-96:w=180:h=6:color=0xff3fbf:t=fill:enable='lt(t,3.5)'")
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
