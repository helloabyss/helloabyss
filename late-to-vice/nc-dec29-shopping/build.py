"""Clothes-shopping no-commentary video (Twitch VOD 2971935088, 30:35-40:40) with a live SPENT counter.
Usage: python3 build.py <vod.mp4> <work> <out.mp4>. Dead time cut with tools/nc_build.keeps().
Purchases = drop in the HUD balance ($41,476 -> $37,181), times from OCR of the balance (+-2 s)."""
import os, sys, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "tools"))
import nc_build as nb
A, B = 1835, 2440
BUYS = [(1919, 910), (1938, 310), (2016, 255), (2093, 190), (2115, 640), (2162, 810), (2287, 115),
        (2306, 205), (2343, 235), (2366, 210), (2402, 415)]
assert sum(p for _, p in BUYS) == 4295
F = nb.FONT
def spent(s): return sum(p for t, p in BUYS if t <= s)

def main(vod, work, out):
    os.makedirs(work, exist_ok=True); ks = nb.keeps(vod, A, B); pieces = []
    print(f"{len(ks)} pieces, {sum(y-x for x,y in ks):.0f}s kept of {B-A}s", flush=True)
    for j, (x, y) in enumerate(ks):
        L = y - x; p = os.path.join(work, f"p{j:03d}.mp4")
        cuts = [x] + [t for t, _ in BUYS if x < t < y] + [y]; draws = []
        for a, b in zip(cuts, cuts[1:]):
            v = spent(a + 0.01); en = f"between(t,{a - x:.2f},{b - x:.2f})"
            draws.append(f"drawtext=fontfile={F}:text='SPENT ${v:,}':x=(w-tw)/2:y=40:fontsize=58:fontcolor=white:box=1:boxcolor=0x08080a@0.75:boxborderw=18:enable='{en}'")
        for t, pr in BUYS:   # pop "-$910" for 2 s after each buy
            if x <= t < y:
                draws.append(f"drawtext=fontfile={F}:text='-${pr:,}':x=(w-tw)/2:y=130:fontsize=50:fontcolor=0xff3fbf:enable='between(t,{t - x:.2f},{t - x + 2:.2f})'")
        vf = "fps=30,unsharp=5:5:0.5:5:5:0.0,format=yuv420p," + ",".join(draws)
        if j == 0:
            vf += (f",drawbox=x=0:y=ih-190:w=iw:h=120:color=0x08080a@0.72:t=fill:enable='lt(t,4)',"
                   f"drawtext=fontfile={F}:text='THE CLOTHES SHOP':x=60:y=h-162:fontsize=52:fontcolor=white:enable='lt(t,4)',"
                   f"drawbox=x=60:y=ih-96:w=180:h=6:color=0xff3fbf:t=fill:enable='lt(t,4)'")
        nb.run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-ss", f"{x:.2f}", "-t", f"{L:.3f}", "-i", vod, "-vf", vf,
               "-af", f"aresample=48000,afade=t=in:d=0.06,afade=t=out:st={max(L-0.06,0):.3f}:d=0.06",
               "-c:v", "libx264", "-crf", "20", "-preset", "veryfast", "-c:a", "aac", "-b:a", "192k", "-ac", "2", p)
        pieces.append(p)
    lst = os.path.join(work, "all.txt"); open(lst, "w").write("".join(f"file '{p}'\n" for p in pieces))
    j = os.path.join(work, "joined.mp4")
    nb.run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", j)
    nb.run("ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", j, "-loop", "1", "-t", "2", "-i", nb.LOGO, "-filter_complex",
           "[0:v][1:v]overlay=x=W-w-60:y='if(lt(t,0.45),-h+(60+h)*t/0.45,60)':enable='lt(t,1.9)'[v];[0:a]loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[a]",
           "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "21", "-preset", "medium", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out)
    print("wrote", out, f"{nb.dur(out)/60:.1f} min")

if __name__ == "__main__":
    main(*sys.argv[1:4])
