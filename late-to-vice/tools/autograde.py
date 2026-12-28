"""Per-shot grade from the shot's measured brightness (owner, Dec 2026: "the videos are not clear, they all
have a tint"). The old fixed night grade (gamma 1.55) washed out every bright shot. Lift only what is dark.

    from autograde import grade_for; vf = grade_for(video, t)      # t = a second inside the shot
    python3 tools/autograde.py <video> <t> [<t> ...]               # prints the luma and the grade
"""
import re, subprocess, sys

def luma(video, t, n=3):
    """Mean Y (0-255) over n frames starting at t."""
    out = subprocess.run(["ffmpeg", "-ss", f"{t}", "-i", video, "-frames:v", str(n), "-vf", "scale=320:-2,signalstats,metadata=print",
                          "-f", "null", "-"], capture_output=True, text=True).stderr
    v = [float(x) for x in re.findall(r"lavfi\.signalstats\.YAVG=([\d.]+)", out)]
    return sum(v) / len(v) if v else 90.0

def grade_for(video, t):
    y = luma(video, t)
    if y < 40:   g = "eq=gamma=1.35:contrast=1.06:saturation=1.08"   # night exterior
    elif y < 60: g = "eq=gamma=1.2:contrast=1.04:saturation=1.06"    # dim interior / dusk
    elif y < 85: g = "eq=gamma=1.07:saturation=1.04"                 # normal
    else:        g = "eq=saturation=1.03"                             # already bright: leave it alone
    return g + ",unsharp=5:5:0.45"

if __name__ == "__main__":
    for t in sys.argv[2:]:
        print(t, round(luma(sys.argv[1], float(t)), 1), grade_for(sys.argv[1], float(t)))
