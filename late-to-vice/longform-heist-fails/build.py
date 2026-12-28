"""Cut the heist-fails long-form to its voiceover.
Usage: python3 build.py <vod.mp4 (Twitch VOD 2970006822, 27 Dec)> <vo.mp3> <work> <out.mp4>
vo.txt paragraphs <-> PARAS below. Shots are stream seconds; the last shot of a paragraph runs on as long as needed."""
import json, os, re, subprocess, sys
DAY = "eq=gamma=1.12:contrast=1.06:saturation=1.15"
MID = "eq=gamma=1.3:brightness=0.02:contrast=1.08:saturation=1.18"
NIGHT = "eq=gamma=1.55:brightness=0.04:contrast=1.1:saturation=1.22"
FONT = "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-ExtraBoldItalic.ttf"
E, V, P = MID, DAY, DAY   # Euroform (night garage), Vice Auto, Pay 'n' Spray
HUD = "crop=480:270:1440:0,scale=1920:1080:flags=lanczos,unsharp=5:5:0.8"
CARD = "crop=960:540:700:280,scale=1920:1080:flags=lanczos,unsharp=5:5:0.6"
def G(t):  # graded per shot in clip() from its measured brightness (tools/autograde.py)
    return "AUTO"
def S(t, ln, z=None): return (t, ln, G(t), z)
PARAS = [
    (None, [S(1447.5, 2), S(1792.5, 2), S(2614.5, 2), S(3198.5, 2), S(3672.5, 3), S(1650, 30)]),
    (None, [S(500, 4), S(1000, 4), S(1160, 4), S(1650, 30)]),
    ("Part 1: Read the map card", [S(1540, 30, CARD)]),
    (None, [S(3265, 30, CARD)]),
    (None, [S(495, 3), S(520, 3), S(960, 3), S(1000, 3), S(1060, 30)]),
    ("Heist 1: The back rooms", [S(1205, 3), S(1214, 4), S(1226, 3), S(1262, 3), S(1340, 3), S(1376, 30)]),
    (None, [S(1418, 4), S(1430, 3), S(1436, 3), S(1440, 4), S(1446, 30)]),
    (None, [S(1214, 4), S(1370, 4), S(1340, 30)]),
    (None, [S(1469, 30)]),
    ("Heist 2: Front door, front car", [S(1650, 3), S(1662, 3), S(1666, 4, HUD), S(1677, 30)]),
    (None, [S(1698, 4), S(1700, 3, HUD), S(1704, 3), S(1710, 30)]),
    (None, [S(1725, 4), S(1752, 4), S(1785, 4, HUD), S(1760, 30)]),
    (None, [S(1779, 4), S(1787, 30)]),
    (None, [S(1752, 3), S(1666, 4, HUD), S(1650, 30)]),
    ("Heist 3: The greedy exit", [S(2290, 3), S(2310, 4), S(2346, 3), S(2352, 3), S(2394, 30)]),
    (None, [S(2416, 2.5), S(2427, 3), S(2443.5, 3), S(2447, 3.5), S(2451.5, 3), S(2455.5, 30)]),
    (None, [S(2472, 3), S(2550, 3), S(2562, 4), S(2580, 3), S(2586, 30)]),
    (None, [S(2606, 4), S(2610, 30)]),
    (None, [S(2447, 3.5), S(2451.5, 3), S(2456, 30)]),
    ("Heist 4: Out the front", [S(3020, 3), S(3040, 4), S(3068, 4), S(3104, 3), S(3108, 30)]),
    (None, [S(3124, 3), S(3128, 4), S(3146, 4), S(3156, 30)]),
    (None, [S(3172, 3), S(3176, 4), S(3194, 4, HUD), S(3190, 3), S(3195, 30)]),
    (None, [S(3172, 4), S(3040, 30)]),
    ("Heist 5: Seen in the lobby", [S(3540, 3), S(3550, 3), S(3570, 4), S(3597, 30)]),
    (None, [S(3627, 4), S(3636, 5), S(3648, 4), S(3657, 30)]),
    (None, [S(3660, 4), S(3668, 3), S(3670, 30)]),
    (None, [S(3627, 4), S(3640, 30)]),
    ("The pattern", [S(2460, 3), S(3156, 3), S(2609, 3), S(3194, 30)]),
    ("What the icons mean", [S(1700, 5, HUD), S(1726, 5, HUD), S(1785, 5, HUD), S(3146, 30, HUD)]),
    (None, [S(960, 4), S(1000, 4), S(1060, 30)]),
    ("The checklist", [S(1540, 4, CARD), S(1752, 4), S(2310, 4), S(1698, 4), S(3176, 4), S(990, 30)]),
    (None, [S(2460, 4), S(2562, 4), S(1650, 30)]),
    (None, [S(1469, 30)]),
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
    if vf_extra == CARD:   # the map is only open briefly: hold the card as a still for the whole shot
        png = os.path.join(work, name + "_still.png"); out = os.path.join(work, name + ".mp4")
        run("ffmpeg", "-y", "-loglevel", "error", "-ss", f"{start:.2f}", "-i", vod, "-frames:v", "1", png)
        run("ffmpeg", "-y", "-loglevel", "error", "-loop", "1", "-i", png, "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo",
            "-t", f"{length:.3f}", "-vf", f"fps=30,{vf_extra},zoompan=z='min(1+0.00012*on,1.05)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1920x1080:fps=30", "-c:v", "libx264", "-crf", "17",
            "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-ac", "2", "-shortest", out)
        return out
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
