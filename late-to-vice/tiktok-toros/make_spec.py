"""Toros "cool whip" Short, VOD 2973803796 (30 Dec). Shots cut to the one-take VO (main 26.1 s + CTA at 26.15 s).
Each shot: (vod_a, out_len, cx, cy, z0, z1, speed, fx). cx,cy = frame point kept centred; z = zoom start/end
(z0 == z1: a static punch-in, used for jump cuts). fx: "flash" (white hit), "shake" (short impact shake), or both.
Smooth zoom = zoompan on a 3x-upscaled canvas (no pixel-snapping wobble). Footage zoom capped at 1.6x (no pixelation);
text/HUD crops may go higher. Dark shots get a clean brightness lift (measured), nothing else."""
import json, sys
sys.path.insert(0, "/home/user/helloabyss/late-to-vice/tools")
from shortzoom import zoom, eff_speed
VOD = "/tmp/claude-0/s/280785235028/scratchpad/tw9/vod.mp4"
S = [  # vo window
 (3130.0, 0.90, 975, 560, 1.00, 1.00, 1, "flash"),        # 0.00 cold open: the finished white Toros
 (1772.0, 0.86, 960, 560, 1.05, 1.05, 1, ""),             # 0.90 "stole it from a gang": Lucia in the gunfight, jump pair
 (1773.0, 0.87, 960, 560, 1.35, 1.35, 1, "shake"),
 (1888.0, 1.04, 640, 620, 1.10, 1.25, 1, ""),             # 2.63 "cost me nothing": taking the yellow Charred Toros
 (2125.0, 1.20, 1790, 55, 2.60, 2.70, 1, "nolift"),             # 3.67 "spent $26,000": balance $35,641 ...
 (3070.0, 1.24, 1790, 55, 2.60, 2.70, 1, "flash nolift"),        #      ... balance $9,436
 (2250.0, 1.89, 330, 840, 1.60, 1.75, 1, "nolift"),             # 6.11 "registration $8,950"
 (2130.5, 2.30, 470, 780, 1.45, 1.60, 1, "nolift"),             # 8.00 "the game warns you": REGISTER AND CHANGE NAME?
 (2131.5, 2.07, 1660, 470, 2.20, 2.35, 1, "nolift"),            # 10.30 "lose the unique name": CHARRED TOROS
 (2280.0, 1.09, 1660, 470, 2.00, 2.00, 1, "nolift"),            # 12.37 "now it's just Lucia's Toros": jump pair on the name
 (2280.6, 1.09, 1660, 455, 2.60, 2.60, 1, "flash nolift"),
 (2715.0, 1.21, 900, 560, 1.10, 1.25, 1, ""),             # 14.55 "then Euroform"
 (2775.0, 0.98, 960, 520, 1.05, 1.05, 1, ""),             # 15.76 "engine upgrades, a respray": jump pair
 (2776.0, 0.98, 960, 520, 1.35, 1.35, 1, ""),
 (3045.0, 0.77, 1000, 600, 1.20, 1.20, 1, ""),            # 17.72 "Green?"
 (3060.0, 0.87, 1000, 600, 1.35, 1.35, 1, "flash"),       # 18.49 "No. White."
 (2251.0, 1.50, 1660, 520, 2.30, 2.40, 1, "nolift"),            # 19.36 "$16,000 bought me": speed 6.8 ...
 (2896.0, 1.56, 1660, 520, 2.30, 2.40, 1, "flash nolift"),       #       ... speed 7.0
 (3160.0, 0.73, 960, 560, 1.00, 1.00, 1, ""),             # 22.42 "Worth it."
 (3134.0, 2.75, 950, 560, 1.00, 1.08, 1, ""),             # 23.15 send this ...
 (3126.0, 3.30, 960, 560, 1.00, 1.08, 1, ""),            # 25.90 CTA + end card, loops to the open
]
caps = [
 dict(a=0, b=2.63, pos="low", size="huge", kick="GTA 6 · stolen from a gang", text='Lucia\'s <span class="g">Toros</span>', fx="slam"),
 dict(a=2.63, b=3.67, pos="low", kick="Cost", text='<span class="g">$0</span>'),
 dict(a=3.67, b=6.11, pos="low", kick="Then I spent", text='<span class="r">$26,000</span>'),
 dict(a=6.11, b=8.0, pos="low", kick="Register", text='<span class="r">$8,950</span>'),
 dict(a=12.37, b=14.55, pos="low", text='Bye, <span class="r">unique name</span>'),
 dict(a=14.55, b=17.72, pos="low", kick="Euroform", text='Engine + <span class="g">respray</span>'),
 dict(a=17.72, b=18.49, pos="low", text='<span class="g">Green?</span>'),
 dict(a=18.49, b=19.36, pos="low", text='<span class="g">White.</span>'),
 dict(a=19.36, b=22.42, pos="low", kick="$16K bought", text='<span class="g">+0.2 speed</span>'),
 dict(a=22.42, b=23.15, pos="low", text='Worth it.'),
]
FR = 0.031
ranges = []
for i, (a, L, cx, cy, z0, z1, sp0, fx) in enumerate(S):
    sp = eff_speed(sp0); src = 0.12 if sp0 < 0.3 else L
    ranges.append([a, round(a + src - (FR * sp if i < len(S) - 1 else 0), 3), sp, 1, zoom(VOD, L, cx, cy, z0, z1, fx, a + src / 2, sp0)])
tot = sum(x[1] for x in S)
spec = dict(slug="toros", focus_x=960, layout="full", nograde=True, precropped=True, source_ranges=ranges, caps=caps,
            end=dict(a=round(tot - 3.0, 2), h='Worth it<br><span>or nah?</span>', k="Late to Vice"), end_len=3.0)
json.dump(spec, open(__file__.replace("make_spec.py", "spec.json"), "w"), indent=1)
print("total", round(tot, 2), "dark-lifted:", sum("gamma" in r[4] for r in ranges))
