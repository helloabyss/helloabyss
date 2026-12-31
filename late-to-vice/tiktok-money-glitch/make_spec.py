"""Money glitch Short (soda can / Yasmani), VOD 2973918626. Shots are cut to the one-take VO (vo.mp3, 62.8 s; step 2 re-voiced 31 Dec with the location).
Each shot: (vod_a, length, cx, cy, z0, z1). cx,cy = point in the 1920x1080 frame kept centred; z = zoom start/end."""
import json
U = "unsharp=5:5:0.7:5:5:0.0"
def zoom(L, cx, cy, z0, z1):
    # zoompan on a 2880x1620 canvas (frame top-left, black pad right/bottom) so off-centre targets (the HUD
    # balance) can sit in the portrait column; y is clamped to the frame. Zoom on the canvas = 1.5 x frame zoom.
    z = f"1.5*({z0}+({z1}-{z0})*on/({L}*60))"
    return (f"fps=60,pad=2880:1620:0:0:black,zoompan=z='{z}':x='{cx}-iw/zoom/2':"
            f"y='min(max(0,{cy}-ih/zoom/2),1080-ih/zoom)':d=1:s=1920x1080:fps=60,{U}")
BAL = (1770, 200, 2.2, 2.45)   # HUD balance, top right
S = [  # vo window:
 (4925.8, 2.35, 1560, 600, 1.35, 1.6),   # 0.00 hook: Yasmani "Bucked you $138,420"
 (4927.0, 2.05, *BAL),                    # 2.35 cash $249,653
 (4657.0, 3.60, 1000, 560, 1.15, 1.3),    # 4.40 step 1 sodas
 (4680.0, 2.00, 960, 540, 1.0, 1.08),     # 8.00 step 2: head to Little Cuba
 (4729.4, 3.10, 1150, 500, 1.0, 1.08),    # 10.00 red & white shop, yellow awnings, by the overpass
 (4733.0, 1.30, 1000, 540, 1.0, 1.05),    # 13.10 round the back
 (4735.5, 1.60, 800, 500, 1.0, 1.06),     # 14.40 ladder next to the dumpster
 (4738.0, 0.80, 960, 540, 1.0, 1.05),     # 16.00 climb
 (4745.6, 0.85, 800, 640, 1.0, 1.06),     # 16.80 AC unit on the roof
 (4755.6, 2.95, 960, 640, 1.15, 1.3),     # 11.60 step 3 item wheel, stash bag
 (4766.0, 5.05, 850, 560, 1.05, 1.3),     # 14.55 step 4 drop / pick up
 (4779.7, 1.30, 1770, 200, 1.6, 2.2),     # 19.60 watch the bag
 (4781.0, 1.30, *BAL),                    # 20.90 $13,680
 (4800.0, 1.25, *BAL),                    # 22.20 $68,400
 (4831.0, 2.05, 1770, 200, 2.2, 2.55),     # 23.45 $138,420
 (4902.5, 1.25, 960, 560, 1.0, 1.1),      # 25.50 to Yasmani
 (4921.5, 4.35, 1250, 560, 1.0, 1.35),    # 26.75 he paid me
 (1660.0, 2.20, 900, 560, 1.0, 1.1),      # 31.10 the part the guides skip (run 1, night)
 (1672.0, 4.25, 1770, 200, 1.8, 2.4),     # 33.30 don't get greedy: 5,040 -> 140,640
 (1700.0, 2.55, *BAL),                    # 37.55 it reverses
 (1674.0, 2.00, *BAL),                    # 40.10 hit 140,640
 (1705.0, 1.45, 1770, 200, 2.2, 2.5),     #       dropped to 95,160
 (4767.0, 3.55, 1690, 930, 1.25, 1.45),     # 43.55 Lucia texts mid-ritual
 (2891.0, 2.40, 790, 520, 1.35, 1.5),     # 47.10 I replied once
 (2934.5, 1.00, *BAL),                    #       frozen at $12,060
 (4846.0, 3.10, 850, 560, 1.0, 1.15),     # 50.50 three runs
 (4926.5, 4.60, 960, 540, 1.0, 1.15),     # 53.60 save this + CTA + end card
]
caps = [
 dict(a=0, b=2.35, pos="low", size="huge", kick="GTA 6 · still not patched", text='Infinite <span class="g">money glitch</span>', fx="slam"),
 dict(a=2.35, b=4.4, pos="low", text='Done it <span class="g">3 times</span>'),
 dict(a=4.4, b=8.0, pos="top", kick="Step 1", text="Before Yasmani: <span class=\"g\">buy sodas</span>"),
 dict(a=8.0, b=10.0, pos="top", kick="Step 2", text="Go to <span class=\"g\">Little Cuba</span>"),
 dict(a=10.0, b=13.1, pos="top", kick="Step 2", text="Red & white shop, <span class=\"g\">yellow awnings</span>"),
 dict(a=13.1, b=16.0, pos="top", kick="Step 2", text="Ladder <span class=\"g\">round the back</span>"),
 dict(a=16.0, b=17.65, pos="top", kick="Step 2", text="Roof. <span class=\"g\">AC unit.</span>"),
 dict(a=17.65, b=20.6, pos="top", kick="Step 3", text="Item wheel → <span class=\"g\">bag</span>"),
 dict(a=20.6, b=25.65, pos="top", kick="Step 4", text="Drop. Pick up. <span class=\"g\">Repeat.</span>"),
 dict(a=25.65, b=31.55, pos="low", kick="Watch the bag", text='<span class="g">$13,680 → $138,420</span>'),
 dict(a=31.55, b=37.15, pos="top", kick="Yasmani paid", text='<span class="g">$138,420</span>'),
 dict(a=37.15, b=39.35, pos="top", kick="What the guides skip", text='Don\'t get <span class="r">greedy</span>'),
 dict(a=39.35, b=46.15, pos="low", kick="Warning", text='Past ~$200K it <span class="r">reverses</span>'),
 dict(a=46.15, b=49.6, pos="low", kick="My first run", text='$140,640 → <span class="r">$95,160</span>'),
 dict(a=49.6, b=53.15, pos="top", kick="Lucia texts?", text='<span class="r">Don\'t answer.</span>'),
 dict(a=53.15, b=56.55, pos="top", kick="I replied once", text='Frozen at <span class="r">$12,060</span>'),
 dict(a=56.55, b=59.65, pos="top", kick="3 runs", text='<span class="g">+$245,640</span>'),
 dict(a=59.65, b=61.45, pos="top", text='Save this <span class="g">before the patch</span>'),
]
FR = 0.031  # mksrc rounds each clip up ~1 frame; trim so the edit stays locked to the VO
ranges = [[a, round(a + L - (FR if i < len(S) - 1 else 0), 3), 1, 1, zoom(L, cx, cy, z0, z1)] for i, (a, L, cx, cy, z0, z1) in enumerate(S)]
tot = sum(L for _, L, *r in S)
spec = dict(slug="money-glitch", focus_x=960, layout="full", nograde=True, source_ranges=ranges, caps=caps,
            end=dict(a=round(tot - 2.4, 2), h='Save this<br><span>before the patch.</span>', k="Late to Vice"))
json.dump(spec, open(__file__.replace("make_spec.py", "spec.json"), "w"), indent=1)
print("total", round(tot, 2))
