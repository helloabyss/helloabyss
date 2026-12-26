"""Build a trailer Short's source clip: shots from a long-form video (video only) laid under a new voiceover.

usage: python3 tools/trailer_src.py shots.json out.mp4
shots.json: {"video": path, "vo": path, "tail": seconds after the VO (end card),
             "shots": [[src_start, out_len, speed, crop_or_null], ...]}
crop = [x, y, w, h] in the 1920x1080 source: a punch-in on a price or stat panel (scaled back to 1920x1080).
"""
import json, subprocess, sys

spec = json.load(open(sys.argv[1])); out = sys.argv[2]
import os, tempfile
tmp = tempfile.mkdtemp(prefix="trailer_", dir=os.path.dirname(os.path.abspath(out)))
clips = []
for i, (a, n, sp, crop) in enumerate(spec["shots"]):
    # Cut each shot on its own with a fast seek: one filter graph over the whole long video runs out of memory.
    vf = f"setpts=(PTS-STARTPTS)/{sp},fps=30"
    vf += (f",crop={crop[2]}:{crop[3]}:{crop[0]}:{crop[1]},scale=1920:1080:flags=lanczos,unsharp=5:5:0.6" if crop else ",scale=1920:1080")
    c = os.path.join(tmp, f"{i:02d}.mp4"); clips.append(c)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{a}", "-i", spec["video"], "-t", f"{n * sp + 0.2:.3f}", "-an",
                    "-vf", vf + ",setsar=1", "-t", f"{n:.3f}", "-c:v", "libx264", "-crf", "15", "-preset", "fast", "-pix_fmt", "yuv420p", c], check=True)
total = sum(s[1] for s in spec["shots"])
lst = os.path.join(tmp, "list.txt"); open(lst, "w").write("".join(f"file '{c}'\n" for c in clips))
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-i", spec["vo"],
                "-filter_complex", f"[1:a]apad,atrim=0:{total}[a]", "-map", "0:v", "-map", "[a]", "-c:v", "copy",
                "-c:a", "aac", "-b:a", "192k", "-t", f"{total:.3f}", out], check=True)
print("wrote", out, f"{total:.2f}s")
