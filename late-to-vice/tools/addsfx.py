"""addsfx.py in.mp4 cues.json out.mp4: lay sound effects from assets/sfx over a video's audio (after the VO is placed).
cues.json: [["whoosh", t, vol], ...]; t = where the effect's hit lands (whooshes peak 0.2 s in, so they start 0.2 s early)."""
import json, subprocess, sys, os
src, cues, out = sys.argv[1:4]
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "sfx")
C = json.load(open(cues))
LEAD = {"whoosh": 0.2, "riser": 0.95}
args = ["ffmpeg", "-nostdin", "-loglevel", "error", "-y", "-i", src]
f = []
for i, (name, t, vol) in enumerate(C):
    args += ["-i", os.path.join(B, name + ".wav")]
    ms = max(0, int((t - LEAD.get(name, 0)) * 1000))
    f.append(f"[{i+1}]aresample=48000,volume={vol},adelay={ms}|{ms}[x{i}]")
f.append("[0:a]" + "".join(f"[x{i}]" for i in range(len(C))) + f"amix=inputs={len(C)+1}:normalize=0:duration=first,alimiter=limit=0.98:attack=2:release=40[a]")
subprocess.run(args + ["-filter_complex", ";".join(f), "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", out], check=True)
print("sfx", len(C), out)
