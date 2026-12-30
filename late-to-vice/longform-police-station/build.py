"""Police station Infernus long-form, cut to the owner's one-take narration.
Usage: python3 build.py <vod = Twitch 2971935088 as tw7/vod.mp4> <ps-vo.mp3> <work> <out.mp4>
Timeline = narrated paragraphs (vo.txt, starts in para_starts.json) + game-sound "breathers" (G) between them.
No colour grading (owner rule), light unsharp only; every shot moves (push/pull/punch); game text zoomed."""
import json, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
FONT = "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-ExtraBoldItalic.ttf"
LOGO = "/root/.thumbkit/gta6-logo.png"
SH = "unsharp=5:5:0.7:5:5:0.0"
_n = [0]

def run(*a): subprocess.run(list(a), check=True)
def dur(f): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]))

# shot = (vod_start, max_len, mode, speed)   mode: push | punch | card | hud | text | pop
def S(t, ln, mode="push", sp=1.0): return (t, ln, mode, sp)

def vf_for(mode, D):
    if mode in ("push", "pull"):
        _n[0] += 1
        z = f"(1+0.08*t/{D:.3f})" if _n[0] % 2 else f"(1.08-0.08*t/{D:.3f})"
        return f"scale=w='trunc(1920*{z}/2)*2':h=-2:eval=frame:flags=bicubic,crop=1920:1080:(in_w-1920)/2:(in_h-1080)/2,{SH}"
    if mode == "punch":
        z = "(1+0.18*min(t/0.35,1)+0.01*t)"
        return f"scale=w='trunc(1920*{z}/2)*2':h=-2:eval=frame:flags=bicubic,crop=1920:1080:(in_w-1920)/2:(in_h-1080)/2,{SH}"
    if mode == "hud":    # stars / "Crime reported" corner, blown up
        return "crop=640:360:1280:260,scale=1920:1080:flags=lanczos,unsharp=5:5:0.9"
    if mode == "pop":    # bottom-right notification (Randy payout)
        return "pad=2240:1080:0:0,crop=720:405:1330:675,scale=1920:1080:flags=lanczos,unsharp=5:5:0.9"
    if mode == "text":   # phone text, big over a dimmed copy of the frame
        return ("split[a][b];[a]boxblur=18:2,eq=brightness=-0.18:saturation=0.8[bg];"
                "[b]crop=430:350:1470:720,scale=1032:840:flags=lanczos,unsharp=5:5:1.0[t];[bg][t]overlay=(W-w)/2:(H-h)/2")
    if mode == "card":   # map / wish-list card: centre crop, slow push
        z = f"(1.5+0.06*t/{D:.3f})"
        return f"scale=w='trunc(1920*{z}/2)*2':h=-2:eval=frame:flags=bicubic,crop=1920:1080:(in_w-1920)/2:(in_h-1080)/2,{SH}"
    raise ValueError(mode)

def clip(vod, work, name, start, length, mode, sp, gamevol):
    out = os.path.join(work, name + ".mp4")
    if os.path.exists(out) and not os.environ.get("FORCE"): return out
    src_len = length * sp
    vf = f"setpts=PTS/{sp},fps=30,{vf_for(mode, length)},format=yuv420p" if sp != 1 else f"fps=30,{vf_for(mode, length)},format=yuv420p"
    af = f"atempo={sp}," if sp != 1 else ""
    run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-ss", f"{start:.2f}", "-t", f"{src_len:.3f}", "-i", vod,
        "-filter_complex", f"[0:v]{vf}[v];[0:a]{af}aresample=48000,volume={gamevol}[a]", "-map", "[v]", "-map", "[a]",
        "-t", f"{length:.3f}", "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", "-c:a", "aac", "-b:a", "192k", "-ac", "2", out)
    return out

def label(text, top=False):
    t = text.replace("'", "\u2019").replace(":", "\\:").replace("$", "\\$").replace(",", "\\,")
    y = "120" if top else "h-162"
    by = "90" if top else "ih-190"
    ly = "176" if top else "ih-96"
    return (f"drawbox=x=0:y={by}:w=iw:h=120:color=0x08080a@0.72:t=fill:enable='lt(t,3.5)',"
            f"drawtext=fontfile={FONT}:text='{t.upper()}':x=60:y={y}:fontsize=52:fontcolor=white:enable='lt(t,3.5)',"
            f"drawbox=x=60:y={ly}:w=180:h=6:color=0xff3fbf:t=fill:enable='lt(t,3.5)'")

# ---- the timeline -------------------------------------------------------------------------------
# ("V", para, title, shots) narrated   |   ("G", caption, shots) game sound only
T = [
 ("G", None, [S(1094.8, 2.6, "punch"), S(1138.6, 3.2, "push"), S(690.0, 2.5, "punch"), S(3288.6, 5.0, "punch", 0.5)]),          # cold open
 ("V", 0, None, [S(3083.8, 3), S(3093.5, 3, "hud"), S(2826, 4), S(686, 3), S(1124, 30)]),
 ("V", 1, "Randy's Wish List", [S(56, 9, "card"), S(170, 4), S(200, 4), S(240, 30)]),
 ("V", 2, "The front door", [S(288, 4), S(296, 4), S(304, 30)]),
 ("V", 3, "The way in", [S(364, 5), S(376, 5), S(388, 4), S(416, 3), S(446, 4), S(470, 4), S(550, 4), S(580, 30, "card")]),
 ("V", 4, "Attempt one", [S(602, 7, "card"), S(622, 30)]),
 ("V", 5, None, [S(636, 4), S(648, 4), S(660, 4), S(672, 30)]),
 ("G", "Attempt one: busted", [S(680, 14.0)]),
 ("V", 6, "Attempt two: night", [S(822, 3), S(860, 3), S(900, 30)]),
 ("V", 7, None, [S(1000, 3), S(1028.5, 3), S(1038.5, 3, "punch"), S(1046, 4), S(1060, 3), S(1094.8, 2.5, "punch"), S(1103, 30)]),
 ("G", "Attempt two: wasted", [S(1121, 21.0)]),
 ("V", 8, "The consolation prize", [S(1173.9, 2.6, "push", 0.5), S(1165.2, 3), S(1250, 3), S(1443.8, 30)]),
 ("G", None, [S(1448.3, 2.0, "pop"), S(1426.2, 2.5), S(1430.0, 3.5)]),
 ("V", 9, "Dress for the job", [S(1950, 3), S(1900, 3), S(2000, 3), S(2100, 3), S(2250, 3), S(2400, 30)]),
 ("V", 10, "Attempt three: sunset", [S(2801, 3), S(2822, 4), S(2855, 3, "punch"), S(2880, 4), S(2900, 3), S(2934, 3), S(2955, 4), S(2969, 30)]),
 ("G", "Level 8", [S(2960, 15.0)]),
 ("V", (11, "a"), None, [S(3083.8, 3), S(3093.5, 3, "hud"), S(3104, 30)]),
 ("G", "The chase", [S(3176, 30.0)]),
 ("V", (11, "b"), None, [S(3248.7, 3), S(3287.5, 4, "punch"), S(3478.3, 7.2, "text"), S(3523.8, 30, "text")]),
 ("V", 12, "The pattern", [S(384, 1.7), S(860, 1.7), S(2958, 1.7), S(640, 1.7), S(1000, 1.7), S(3080, 30)]),
 ("V", 13, "Why they always know", [S(3110, 4), S(3122, 4), S(3134, 4), S(3146, 4), S(3158, 30)]),
 ("V", 14, "What the guides skip", [S(380, 5), S(684, 5), S(302, 4), S(3088, 30)]),
 ("V", 15, "The route", [S(300, 3), S(2830, 4), S(2905, 4), S(2940, 3), S(2972, 30)]),
 ("G", "The route in 30 seconds", [S(290, 6, "push", 2), S(364, 6, "push", 2), S(2840, 6, "push", 2), S(2878, 6, "push", 2), S(2955, 6, "push", 2)]),
 ("V", 16, "Four mistakes", [S(668, 3.5), S(1052, 3.5), S(1097, 3.5, "punch"), S(3285, 30)]),
 ("V", 17, "Is it worth it?", [S(1099, 3.6), S(3236, 3), S(1436, 4), S(1438, 30)]),
]
ROUTE_CAPS = ["1. Skip the front booth", "2. Yellow lift, side of the building", "3. Stairs, then the elevator",
              "4. Level 7, 8 or 9", "5. Clone the key, plan the exit"]

def main(vod, vo, work, out):
    os.makedirs(work, exist_ok=True)
    ps = json.load(open(os.path.join(HERE, "para_starts.json"))); starts = ps["paras"] + [dur(vo)]
    def span(p):
        if isinstance(p, tuple):
            k, h = p
            return (starts[k], ps["split11"]) if h == "a" else (ps["split11"], starts[k + 1])
        return starts[p], starts[p + 1]
    pieces = []
    for i, item in enumerate(T):
        piece = os.path.join(work, f"t{i:02d}.mp4")
        if item[0] == "V":
            _, p, title, shots = item
            a0, b0 = span(p); need = b0 - a0; gv = 0.16
        else:
            _, title, shots = item
            need = sum(s[1] for s in shots); gv = 0.9
        parts, left = [], need
        for k, (s, mx, mode, sp) in enumerate(shots):
            if left <= 0.05: break
            ln = left if (k == len(shots) - 1 and item[0] == "V") else min(mx, left)
            parts.append(clip(vod, work, f"t{i:02d}_{k}", s, ln, mode, sp, gv)); left -= ln
        lst = os.path.join(work, f"t{i:02d}.txt"); open(lst, "w").write("".join(f"file '{x}'\n" for x in parts))
        vfs = []
        if title: vfs.append(label(title))
        if item[0] == "G" and title == "The route in 30 seconds":
            for c, cap in enumerate(ROUTE_CAPS):
                t = cap.replace(",", "\\,").replace("'", "\u2019")
                vfs.append(f"drawbox=x=0:y=90:w=iw:h=110:color=0x08080a@0.72:t=fill:enable='between(t,{c*6},{c*6+5.8})',"
                           f"drawtext=fontfile={FONT}:text='{t.upper()}':x=60:y=118:fontsize=50:fontcolor=white:enable='between(t,{c*6},{c*6+5.8})'")
        vf = ",".join(vfs) if vfs else "null"
        run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-vf", vf,
            "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", "-c:a", "aac", "-b:a", "192k", piece)
        pieces.append((piece, item, need)); print(f"{i:02d} {item[0]} {need:6.1f}s {title or ''}", flush=True)
    # narration track laid under the V pieces, silence under the G pieces
    lst = os.path.join(work, "all.txt"); open(lst, "w").write("".join(f"file '{p}'\n" for p, _, _ in pieces))
    picture = os.path.join(work, "picture.mp4")
    run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", picture)
    segs, t = [], 0.0
    for p, item, need in pieces:
        real = dur(p)
        if item[0] == "V":
            a, b = span(item[1])
            segs.append(f"[1:a]atrim={a:.3f}:{b:.3f},asetpts=N/SR/TB,apad=whole_dur={real:.3f}[s{len(segs)}]")
        else:
            segs.append(f"anullsrc=r=48000:cl=mono,atrim=0:{real:.3f}[s{len(segs)}]")
        t += real
    n = len(segs)
    fc = ";".join(segs) + ";" + "".join(f"[s{i}]" for i in range(n)) + f"concat=n={n}:v=0:a=1,aresample=48000[vo];"
    # logo drop (0-1.9 s) and LIKE / SUBSCRIBE buttons in the final piece, tapped as the narrator says them
    end0 = t - pieces[-1][2]
    like_t, sub_t = end0 + 18.3, end0 + 19.0
    btn = (f"drawbox=x=560:y=860:w=360:h=110:color=0x{'{c}'}:t=fill:enable='gte(t,{end0+16.5:.2f})'")
    vf = (f"[0:v][2:v]overlay=x=W-w-60:y='if(lt(t,0.45),-h+(60+h)*t/0.45,60)':enable='lt(t,1.9)'[l];"
          f"[l]drawbox=x=520:y=850:w=380:h=120:color=0x08080a@0.8:t=fill:enable='gte(t,{end0+16.5:.2f})',"
          f"drawbox=x=520:y=850:w=380:h=120:color=0xff3fbf:t=fill:enable='gte(t,{like_t:.2f})',"
          f"drawtext=fontfile={FONT}:text='LIKE':x=520+(380-tw)/2:y=880:fontsize=58:fontcolor=white:enable='gte(t,{end0+16.5:.2f})',"
          f"drawbox=x=1000:y=850:w=420:h=120:color=0x08080a@0.8:t=fill:enable='gte(t,{end0+16.5:.2f})',"
          f"drawbox=x=1000:y=850:w=420:h=120:color=0xe0302a:t=fill:enable='gte(t,{sub_t:.2f})',"
          f"drawtext=fontfile={FONT}:text='SUBSCRIBE':x=1000+(420-tw)/2:y=880:fontsize=58:fontcolor=white:enable='gte(t,{end0+16.5:.2f})'[v]")
    run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", picture, "-i", vo, "-loop", "1", "-t", "2", "-i", LOGO,
        "-filter_complex", fc + vf + ";[0:a][vo]amix=inputs=2:duration=first:normalize=0[a]",
        "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out)
    print("wrote", out, f"{dur(out):.1f}s")

if __name__ == "__main__":
    main(*sys.argv[1:5])
