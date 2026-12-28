"""Cut the rare-car (Grotti Status RSX) long-form to its voiceover.
Usage: python3 build.py <rare_all.mp4 = 5h VOD 2969753656 from 0:02:30> <vo.mp3> <work> <out.mp4>
Shots are written in STREAM seconds; OFF converts to the source file. vo.txt paragraphs <-> PARAS."""
import json, os, re, subprocess, sys
FONT = "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-ExtraBoldItalic.ttf"
OFF = 150
HUD = "crop=480:270:1440:0,scale=1920:1080:flags=lanczos,unsharp=5:5:0.8"          # stars + icons
CARD = "crop=960:540:700:280,scale=1920:1080:flags=lanczos,unsharp=5:5:0.6"         # held still (map cards)
BIKE = "crop=960:540:860:240,scale=1920:1080:flags=lanczos,unsharp=5:5:0.6"         # held still: Jason's '72 Cliffhanger card
PNS = "crop=1280:720:0:180,scale=1920:1080:flags=lanczos,unsharp=5:5:0.5"           # Pay 'n' Spray refusal
TAG = "crop=1280:720:0:0,scale=1920:1080:flags=lanczos,unsharp=5:5:0.5"             # 'wanted by Randy' / Stock Car tag
STILLS = (CARD, BIKE)
PUNCH = "PUNCH"   # impact: fast zoom 1.0 -> 1.18 in 0.35 s, then a slow drift
def S(t, ln, z=None): return (t - OFF, ln, "AUTO", z)
def P(t, ln): return (t - OFF, ln, "AUTO", PUNCH)
RUN2 = 1591.079  # run 2 (stream 3540-3920) is appended after rare_all.mp4
def S2(t, ln, z=None): return (RUN2 + t - 3540, ln, "AUTO", z)
def P2(t, ln): return (RUN2 + t - 3540, ln, "AUTO", PUNCH)
RCARD = "crop=960:540:780:260"
_n = [0]
def motion(length, kind):
    """Zoom expression for zoompan (per output frame 'on', 30 fps). Owner, Dec 2026: 'be creative in longs with zoom'."""
    if kind == PUNCH:
        return "if(lt(on,10),1+0.018*on,1.18+0.0004*(on-10))"
    _n[0] += 1
    rate = min(0.08 / max(length * 30, 1), 0.0012)          # ~8% over the shot, never faster than a gentle drift
    return f"1+{rate:.6f}*on" if _n[0] % 2 else f"1.08-{rate:.6f}*on"
PARAS = [
    (None, [S(800, 2.5), S(1122, 2.5, HUD), P(1184, 2), P(1557, 2), P(1722, 2), S(1700, 30)]),
    (None, [S(790, 3), S(1100, 3), S(1336, 3, PNS), S(1440, 3, HUD), S(1620, 30)]),
    ("Where it is", [S(200, 4), S(215, 4), S(245, 4), S(260, 30)]),
    (None, [S(700, 3), S(712, 3), S(725, 3), S(740, 3), S(755, 30)]),
    (None, [S(995, 5, BIKE), S(765, 3), S(780, 30)]),
    ("The find", [S(790, 3), S(800, 4), S(808, 6, TAG), S(816, 30)]),
    (None, [S(820, 5), S(832, 30)]),
    (None, [S(1070, 5, CARD), S(1055, 30, CARD)]),
    ("The tracker", [S(824, 5), S(834, 4), S(838, 30)]),
    (None, [S(824, 5, TAG), S(808, 5, TAG), S(834, 30)]),
    (None, [S(844, 3), S(847, 3), S(850, 30)]),
    (None, [S(856, 3), S(866, 3), S(905, 3, CARD), S(1010, 30, CARD)]),
    (None, [S(1096, 3), S(1110, 3), S(1122, 5, HUD), S(1128, 30)]),
    ("How it went wrong", [S(1150, 3), S(1170, 3), P(1184, 4), S(1200, 30)]),
    (None, [S(1215, 3), S(1240, 3), S(1260, 3), S(1290, 30)]),
    (None, [S(1310, 3), S(1328, 3), S(1336, 30, PNS)]),
    (None, [S(1380, 3), S(1400, 3), S(1440, 30, HUD)]),
    ("What the icons mean", [S(1436, 6, HUD), S(1444, 30, HUD)]),
    (None, [S(1466, 3), S(1472, 4), S(1480, 4), S(1488, 30)]),
    (None, [S(1490, 4), S(1500, 4), S(1516, 30)]),
    (None, [S(1530, 3), S(1545, 4), P(1550, 30)]),
    (None, [S(1560, 3), S(1580, 3), S(1615, 3), S(1650, 3), S(1700, 3), S(1712, 30)]),
    (None, [P(1719, 30)]),
    ("Round two", [S2(3584, 3), S2(3608, 3), S2(3614, 3), S2(3640, 3), P2(3662, 3), S2(3700, 30)]),
    (None, [S2(3740, 3), S2(3760, 3), P2(3770, 30, ) if False else P2(3770, 30)]),
    (None, [S2(3796, 3), S2(3800, 30, RCARD)]),
    (None, [S2(3840, 3), S2(3860, 4), S2(3875, 30)]),
    (None, [S(770, 3), S(850, 3), S(1472, 3), S(1557, 3), S(1722, 2), S(1690, 30)]),
    ("The route", [S(215, 4, CARD), S(245, 4, CARD), S(700, 3), S(725, 3), S(1055, 30, CARD)]),
    ("My three mistakes", [P(1184, 4), S(1336, 5, PNS), S(1440, 5, HUD), S(1488, 30)]),
    ("Is it worth it?", [S2(3800, 5, RCARD), S(808, 4, TAG), S2(3860, 30)]),
    ("Next time", [S(745, 3), S(905, 3, CARD), S(1122, 3, HUD), S(1336, 3, PNS), S(1184, 30)]),
    (None, [S2(3770, 5, PNS), S(1310, 4), S(1100, 30)]),
    (None, [S(808, 5, TAG), S(800, 30)]),
    (None, [S(816, 4), S(1096, 30)]),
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
    if grade == "AUTO":
        sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "tools"))
        from autograde import grade_for
        grade = grade_for(vod, start + min(length / 2, 1.5))
    if vf_extra in STILLS:   # the map is only open briefly: hold the card as a still for the whole shot
        png = os.path.join(work, name + "_still.png"); out = os.path.join(work, name + ".mp4")
        run("ffmpeg", "-y", "-loglevel", "error", "-ss", f"{start:.2f}", "-i", vod, "-frames:v", "1", png)
        run("ffmpeg", "-y", "-loglevel", "error", "-loop", "1", "-i", png, "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo",
            "-t", f"{length:.3f}", "-vf", f"fps=30,{vf_extra},zoompan=z='min(1+0.00012*on,1.05)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1920x1080:fps=30", "-c:v", "libx264", "-crf", "17",
            "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-ac", "2", "-shortest", out)
        return out
    out = os.path.join(work, name + ".mp4")
    zx = motion(length, vf_extra if vf_extra == PUNCH else "push")
    extra = "" if vf_extra in ("", PUNCH) else f",{vf_extra}"
    vf = (f"fps=30,{grade}{extra},scale=2304:1296:flags=lanczos,"
          f"zoompan=z='{zx}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1920x1080:fps=30")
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
    only = {int(x) for x in os.environ.get("ONLY", "").split(",") if x}
    for p, (title, shots) in enumerate(PARAS):
        para = os.path.join(work, f"p{p:02d}.mp4")
        if only and p not in only and os.path.exists(para):
            pieces.append(para); continue
        need = cuts[p + 1] - cuts[p]; parts = []; left = need
        for k, (s, mx, g, z) in enumerate(shots):
            if left <= 0.05: break
            ln = left if k == len(shots) - 1 else min(mx, left)
            parts.append(clip(vod, work, f"p{p:02d}_{k}", s, ln, g, z or "")); left -= ln
        lst = os.path.join(work, f"p{p:02d}.txt"); open(lst, "w").write("".join(f"file '{x}'\n" for x in parts))
        para = os.path.join(work, f"p{p:02d}.mp4"); vf = "null"
        if title:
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
        "[0:a]volume=0.16[g];[1:a]loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[v];[g][v]amix=inputs=2:duration=longest:normalize=0[a]",
        "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out)
    print("wrote", out, f"{dur(out):.1f}s")

if __name__ == "__main__":
    main(*sys.argv[1:5])
