"""No-commentary YouTube cut: sections of a stream, dead time removed automatically.
Usage: python3 tools/nc_build.py <spec.json> <work> <out.mp4>
spec: {"vod": path, "sections": [[title, start_s, end_s], ...]}
Per section: freezes (pause menus, loading, idle) and black stretches over MIN_GAP s are cut out,
then pieces are joined with 60 ms audio fades. No colour grade (owner rule); light unsharp only.
Chapter card for 4 s at each section start; GTA VI logo drop at 0:00. Writes chapters.txt beside spec."""
import json, os, re, subprocess, sys
FONT = "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-ExtraBoldItalic.ttf"
LOGO = "/root/.thumbkit/gta6-logo.png"
MIN_GAP, MIN_PIECE = 1.5, 1.2

def run(*a): subprocess.run(list(a), check=True)
def dur(f): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]))
def esc(t): return t.replace("'", "\u2019").replace(":", "\\:").replace(",", "\\,").replace("$", "\\$")

def dead(vod, a, b):
    out = subprocess.run(["ffmpeg", "-nostdin", "-ss", f"{a}", "-t", f"{b - a}", "-i", vod, "-an", "-vf",
                          f"fps=10,scale=320:-1,freezedetect=n=0.003:d={MIN_GAP},blackdetect=d={MIN_GAP}:pix_th=0.08:pic_th=0.95",
                          "-f", "null", "-"], capture_output=True, text=True).stderr
    bad = [(float(x), float(y)) for x, y in re.findall(r"freeze_start: ([\d.]+)[\s\S]*?freeze_end: ([\d.]+)", out)]
    bad += [(float(x), float(y)) for x, y in re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", out)]
    if "freeze_start" in out.split("freeze_end")[-1]:  # freeze running to the end of the section
        bad.append((float(re.findall(r"freeze_start: ([\d.]+)", out)[-1]), b - a))
    return sorted(bad)

def keeps(vod, a, b):
    k, t = [], 0.0
    for x, y in dead(vod, a, b):
        x, y = x + 0.25, y - 0.25          # keep a hair of each edge so cuts don't look clipped
        if x - t >= MIN_PIECE: k.append((a + t, a + x))
        t = max(t, y)
    if (b - a) - t >= MIN_PIECE: k.append((a + t, b))
    return k

def main(spec, work, out):
    sp = json.load(open(spec)); vod = sp["vod"]; os.makedirs(work, exist_ok=True)
    pieces, chapters, T = [], [], 0.0
    for i, (title, a, b) in enumerate(sp["sections"]):
        ks = keeps(vod, a, b); cut = (b - a) - sum(y - x for x, y in ks)
        print(f"{i:02d} {title}: {b - a:.0f}s -> {(b - a) - cut:.0f}s ({len(ks)} pieces, {cut:.0f}s dead cut)", flush=True)
        chapters.append((T, title))
        for j, (x, y) in enumerate(ks):
            p = os.path.join(work, f"s{i:02d}_{j:03d}.mp4"); L = y - x
            vf = "fps=30,unsharp=5:5:0.5:5:5:0.0,format=yuv420p"
            if j == 0:
                vf += (f",drawbox=x=0:y=ih-190:w=iw:h=120:color=0x08080a@0.72:t=fill:enable='lt(t,4)',"
                       f"drawtext=fontfile={FONT}:text='{esc(title.upper())}':x=60:y=h-162:fontsize=52:fontcolor=white:enable='lt(t,4)',"
                       f"drawbox=x=60:y=ih-96:w=180:h=6:color=0xff3fbf:t=fill:enable='lt(t,4)'")
            fo = max(L - 0.06, 0)
            if not os.path.exists(p):
                run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-ss", f"{x:.2f}", "-t", f"{L:.3f}", "-i", vod, "-vf", vf,
                    "-af", f"aresample=48000,afade=t=in:d=0.06,afade=t=out:st={fo:.3f}:d=0.06",
                    "-c:v", "libx264", "-crf", "20", "-preset", "veryfast", "-c:a", "aac", "-b:a", "192k", "-ac", "2", p)
            pieces.append(p); T += dur(p)
    lst = os.path.join(work, "all.txt"); open(lst, "w").write("".join(f"file '{p}'\n" for p in pieces))
    joined = os.path.join(work, "joined.mp4")
    run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", joined)
    run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", joined, "-loop", "1", "-t", "2", "-i", LOGO, "-filter_complex",
        "[0:v][1:v]overlay=x=W-w-60:y='if(lt(t,0.45),-h+(60+h)*t/0.45,60)':enable='lt(t,1.9)'[v];[0:a]loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[a]",
        "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "21", "-preset", "medium", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out)
    with open(os.path.join(os.path.dirname(os.path.abspath(spec)), "chapters.txt"), "w") as f:
        for s, t in chapters: f.write(f"{int(s // 60)}:{int(s % 60):02d} {t}\n")
    print("wrote", out, f"{dur(out) / 60:.1f} min")

if __name__ == "__main__":
    main(*sys.argv[1:4])
