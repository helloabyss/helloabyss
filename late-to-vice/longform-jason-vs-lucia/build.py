"""Cut the Jason vs Lucia long-form to its voiceover.
Usage: python3 build.py <clips dir> <vo.mp3> <work> <out.mp4>
Each shot names a source clip cut from a stream (see pull list in POST.md); times are seconds into that clip.
vo.txt paragraphs <-> PARAS."""
import json, os, re, subprocess, sys
FONT = "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-ExtraBoldItalic.ttf"
HUD = "crop=480:270:1440:0,scale=1920:1080:flags=lanczos,unsharp=5:5:0.8"          # money counter / stars
PHONE = "crop=960:540:960:300,scale=1920:1080:flags=lanczos,unsharp=5:5:0.6"       # Bucked You phone pop-up (right side)
CARD = "crop=960:540:780:260,scale=1920:1080:flags=lanczos,unsharp=5:5:0.6"        # held still: map card
TAG = "crop=1280:720:0:0,scale=1920:1080:flags=lanczos,unsharp=5:5:0.5"            # top-left game text
STILLS = (CARD,)
PUNCH = "PUNCH"
CLIPS = ""
def S(c, t, ln, z=None): return ((c, t), ln, "AUTO", z)
def P(c, t, ln): return ((c, t), ln, "AUTO", PUNCH)

BUCK = "crop=960:540:960:540,scale=1920:1080:flags=lanczos,unsharp=5:5:0.6"       # "Bucked You" pop-up (bottom right)
ITEMS = "crop=960:540:780:60,scale=1920:1080:flags=lanczos,unsharp=5:5:0.6"        # Yasmani's item list
OWN = "crop=960:540:0:540,scale=1920:1080:flags=lanczos,unsharp=5:5:0.6"           # "5/5 owned by Lucia" line
PARAS = [
    (None, [S("c1", 0, 3), P("b6", 146, 3), P("r3", 18, 3), S("d2", 25, 30)]),
    (None, [S("a1", 28, 3, BUCK), S("r1", 30, 3, TAG), S("b7", 24, 3, BUCK), S("r4", 0, 4, CARD), S("r5", 9, 30)]),
    (None, [S("a1", 29, 4, BUCK), S("a2", 27, 4, BUCK), S("b2", 19, 30, BUCK)]),
    ("Round 1: Cars", [S("a1", 0, 3), S("b1", 4, 30)]),
    (None, [S("a1", 22, 3), S("a1", 28, 3, BUCK), S("a2", 15, 3), S("a2", 26, 3, BUCK), S("a3", 5, 3), S("a3", 26, 30, BUCK)]),
    (None, [S("b1", 6, 3), S("b1", 19, 4, BUCK), S("b3", 4, 3), S("b3", 19, 30, BUCK)]),
    (None, [S("b6", 0, 3), S("b6", 60, 3), S("b6", 100, 3), P("b6", 120, 4), S("b6", 136, 3), S("b6", 146, 30, BUCK)]),
    (None, [S("d1", 18, 3), S("d1", 47, 3), S("d1", 66, 3), S("d2", 13, 3), S("d2", 25, 3), S("d2", 38, 30)]),
    (None, [S("d2", 50, 3), S("a1", 15, 30)]),
    (None, [S("a5", 5, 3), S("a5", 22, 3, BUCK), S("a6", 9, 3), S("a6", 22, 30, BUCK)]),
    (None, [S("r1", 20, 3), S("r1", 30, 3, TAG), S("r2", 0, 3), S("r4", 2, 5, CARD), P("r3", 18, 3), S("r5", 9, 30)]),
    (None, [S("r5", 15, 3), S("a1", 10, 30)]),
    (None, [S("b6", 120, 4, TAG), S("b6", 126, 30)]),
    ("Where to sell", [S("r4", 4, 5, CARD), S("d2", 63, 4), S("d2", 25, 30)]),
    (None, [S("d0", 0, 3), S("d0", 24, 3), S("d0", 29, 30)]),
    ("Round 2: Jewelry", [S("b2", 4, 3), S("b4", 4, 30)]),
    (None, [S("b2", 11, 3), S("b2", 19, 3, BUCK), S("b4", 9, 4, ITEMS), S("b4", 24, 30, BUCK)]),
    (None, [S("a4", 13, 3), S("a4", 22, 3), S("b5", 25, 4, ITEMS), S("b5", 30, 3), S("c1", 0, 30)]),
    (None, [S("c1", 4, 3), S("b5", 30, 30)]),
    (None, [S("b4", 9, 4, ITEMS), S("b5", 25, 30, ITEMS)]),
    ("Round 3: Good deeds", [S("b7", 4, 4), S("b7", 10, 5), S("b7", 16, 30, BUCK)]),
    ("Round 4: Biggest payday", [S("b7", 26, 4, BUCK), S("b6", 146, 4, BUCK), S("r4", 6, 4, CARD), S("r5", 5, 30)]),
    ("Round 5: Spending", [S("b8", 45, 3), S("b8", 53, 3, HUD), S("b9", 0, 3), S("b9", 30, 3), S("b9", 42, 30, HUD)]),
    (None, [S("a1", 15, 3), S("b5", 30, 3), S("d2", 25, 30)]),
    ("Final score", [S("d2", 38, 3), S("c1", 0, 3), S("b6", 140, 30)]),
    (None, [S("a5", 5, 3), S("b12", 4, 30)]),
    ("The twist", [S("b12", 0, 3, HUD), S("b12", 11, 3), S("b13", 0, 4, HUD), S("b13", 9, 3), S("b5", 30, 30)]),
    (None, [S("b10", 0, 3), S("b10", 9, 4, OWN), S("b11", 20, 4, OWN), S("b11", 30, 30)]),
    ("If you just started", [S("a2", 15, 3), S("b6", 140, 3), S("b4", 18, 3), S("b10", 0, 30)]),
    (None, [S("d2", 75, 3), S("b5", 30, 30)]),
    (None, [S("d2", 88, 3), S("c1", 11, 30)]),
]

_n = [0]
def motion(length, kind):
    """Zoom expression for zoompan (per output frame 'on', 30 fps). Owner, Dec 2026: 'be creative in longs with zoom'."""
    if kind == PUNCH:
        return "if(lt(on,10),1+0.018*on,1.18+0.0004*(on-10))"
    _n[0] += 1
    rate = min(0.08 / max(length * 30, 1), 0.0012)          # ~8% over the shot, never faster than a gentle drift
    return f"1+{rate:.6f}*on" if _n[0] % 2 else f"1.08-{rate:.6f}*on"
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
        for k, ((c, s), mx, g, z) in enumerate(shots):
            if left <= 0.05: break
            ln = left if k == len(shots) - 1 else min(mx, left)
            parts.append(clip(os.path.join(vod, c + ".mp4"), work, f"p{p:02d}_{k}", s, ln, g, z or "")); left -= ln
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
