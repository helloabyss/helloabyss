"""Tempesta Short, VOD 2973803796 (30 Dec). Shots cut to the one-take VO (main + CTA at 31.35 s).
Each shot: (vod_a, out_len, cx, cy, z0, z1, speed, fx). cx,cy = frame point kept centred; z = zoom start/end
(z0 == z1: a static punch-in, used for jump cuts). fx: "flash" (white hit), "shake" (short impact shake), or both.
Smooth zoom = zoompan on a 3x-upscaled canvas (no pixel-snapping wobble). Footage zoom capped at 1.6x (no pixelation);
text/HUD crops may go higher. Dark shots get a clean brightness lift (measured), nothing else."""
import json, subprocess
import numpy as np
VOD = "/tmp/claude-0/s/280785235028/scratchpad/tw9/vod.mp4"
U = "unsharp=5:5:0.6:5:5:0.0"
K = 3
def luma(t):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-ss", str(t), "-i", VOD, "-frames:v", "1",
                                   "-vf", "scale=64:36,format=gray", "-f", "rawvideo", "-"])
    return float(np.frombuffer(raw, np.uint8).mean())
def zoom(L, cx, cy, z0, z1, fx, t_mid):
    z = f"1.75*({z0}+({z1}-{z0})*on/({L}*60))"
    sh = "+(18*sin(on*2.7)+10*sin(on*5.3))*lt(on,14)" if "shake" in fx else ""
    shy = "+(12*cos(on*3.1))*lt(on,14)" if "shake" in fx else ""
    vf = (f"fps=60,pad=3360:1620:480:0:black,scale={3360*K}:{1620*K}:flags=bicubic,"
          f"zoompan=z='{z}':x='({cx}+480)*{K}-iw/zoom/2{sh}':"
          f"y='min(max(0,{cy}*{K}-ih/zoom/2{shy}),{1080*K}-ih/zoom)':d=1:s=1920x1080:fps=60")
    Y = luma(t_mid)
    if Y < 52 and "nolift" not in fx:  # genuinely dark (daylight game frames measure 60-90): lift it cleanly
        vf += f",eq=gamma={1.0 + (52 - Y) / 52 * 0.6 + 0.12:.2f}:brightness=0.02"
    if "flash" in fx:
        vf += ",eq=brightness='if(lt(t,0.06),0.45,if(lt(t,0.12),0.2,0))':eval=frame"
    return vf + "," + U
S = [  # vo window
 (7634.50, 0.90, 900, 560, 1.15, 1.15, 0.5, ""),          # 0.00 cold open: wide, slow-mo
 (7634.95, 0.65, 900, 590, 1.40, 1.40, 0.5, "flash shake"),# 0.90 jump cut in: impact
 (7635.28, 0.65, 900, 610, 1.60, 1.60, 0.5, ""),          # 1.55 jump cut in again
 (7250.50, 2.22, 410, 230, 1.55, 1.70, 1, ""),            # 2.20 job card $16,300
 (7633.00, 2.15, 960, 560, 1.10, 1.35, 1, ""),            # 4.42 one turn away: Turn Right, Randy's lot ahead
 (7227.00, 1.95, 560, 560, 1.15, 1.35, 1, ""),            # 6.57 found it outside a cabin
 (7258.00, 1.82, 700, 420, 1.30, 1.55, 1, ""),            # 8.52 Kelly County map
 (7380.00, 1.30, 960, 600, 1.10, 1.25, 1, ""),            # 10.34 drove it back (tunnel)
 (7442.00, 0.65, 960, 650, 1.10, 1.10, 1, ""),            # 11.64 "very carefully" (burnout), jump cut pair
 (7442.65, 0.65, 960, 680, 1.45, 1.45, 1, ""),
 (7627.40, 1.60, 960, 600, 1.00, 1.20, 1, ""),            # 12.94 right outside Randy's
 (7634.60, 0.70, 900, 560, 1.00, 1.00, 0.5, ""),          # 14.54 the barrier, slow-mo, three punches
 (7634.95, 0.60, 900, 590, 1.30, 1.30, 0.5, "flash shake"),
 (7635.25, 0.60, 900, 610, 1.55, 1.55, 0.5, ""),
 (7637.60, 1.71, 1690, 420, 1.45, 1.55, 0.1, ""),         # 16.44 "Engine destroyed": near-freeze
 (7639.10, 1.65, 930, 690, 1.30, 1.50, 0.6, ""),          # 18.15 car on fire
 (7688.50, 2.00, 300, 340, 1.50, 1.62, 1, ""),            # 19.80 "Randy has locked up due to a disturbance"
 (7643.00, 1.05, 760, 620, 1.25, 1.25, 1, "shake"),       # 21.80 the car was right there (punch)
 (7648.00, 2.10, 960, 520, 1.10, 1.30, 1, ""),            # 22.85 female dog behaviour (locked shutter)
 (7720.00, 0.80, 960, 560, 1.05, 1.05, 1, ""),            # 24.95 the disturbance was me: jump cut pair
 (7720.80, 0.80, 960, 560, 1.40, 1.40, 1, ""),
 (7764.00, 1.20, 1000, 560, 1.10, 1.30, 1, ""),           # 26.55 police
 (7799.60, 0.55, 960, 540, 1.00, 1.00, 1, "flash nolift"),       # 27.75 WASTED: punch pair
 (7800.15, 0.61, 960, 540, 1.30, 1.30, 1, "nolift"),
 (7800.70, 2.30, 960, 540, 1.15, 1.25, 1, "nolift"),            # 28.91 send this ... WASTED hold
 (7639.20, 3.70, 930, 690, 1.15, 1.45, 0.5, ""),          # 31.21 CTA + end card over the burning car (loops to the open)
]
caps = [
 dict(a=0, b=2.2, pos="low", size="huge", kick="GTA 6 · Randy's Wish List", text='Pegassi <span class="g">Tempesta</span>', fx="slam"),
 dict(a=2.2, b=4.42, pos="low", kick="Randy pays", text='<span class="g">$16,300</span>'),
 dict(a=4.42, b=6.57, pos="low", kick="Crashed", text='<span class="r">1 turn</span> from Randy\'s'),
 dict(a=6.57, b=10.34, pos="low", kick="Tallaloko Resort", text='Kelly <span class="g">County</span>'),
 dict(a=10.34, b=12.94, pos="low", text='Drove it back <span class="g">"carefully"</span>'),
 dict(a=12.94, b=16.44, pos="low", text='Outside <span class="r">Randy\'s</span>'),
 dict(a=18.15, b=19.8, pos="low", text='It\'s <span class="r">on fire</span>'),
 dict(a=21.8, b=22.85, pos="low", kick="The car was", text='<span class="r">RIGHT THERE</span>'),
 dict(a=22.85, b=24.95, pos="low", kick="Randy", text='<span class="r">Female dog behavior</span>'),
 dict(a=26.55, b=28.91, pos="low", kick="2 minutes later", text='Police <span class="r">finish the job</span>'),
]
FR = 0.031
ranges = []
for i, (a, L, cx, cy, z0, z1, sp, fx) in enumerate(S):
    src = L * sp
    ranges.append([a, round(a + src - (FR * sp if i < len(S) - 1 else 0), 3), sp, 1, zoom(src, cx, cy, z0, z1, fx, a + src / 2)])
tot = sum(x[1] for x in S)
spec = dict(slug="tempesta", focus_x=960, layout="full", nograde=True, source_ranges=ranges, caps=caps,
            end=dict(a=round(tot - 3.0, 2), h='Would you<br><span>go back for it?</span>', k="Late to Vice"), end_len=3.0)
json.dump(spec, open(__file__.replace("make_spec.py", "spec.json"), "w"), indent=1)
print("total", round(tot, 2), "dark-lifted:", sum("gamma" in r[4] for r in ranges))
