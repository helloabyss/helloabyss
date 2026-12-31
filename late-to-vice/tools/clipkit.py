"""Late to Vice clip kit: turn a raw 16:9 gameplay clip into an on-brand vertical short.

Usage:
  python3 late-to-vice/tools/clipkit.py <video-folder> <source.mp4> <work-dir> [--preview 1.5,8,20]

The folder holds spec.json (see tiktok-jason-landing/spec.json for the format). The kit
  1. writes <folder>/overlay.html from tools/clip_template.html,
  2. renders the background PNG and cuts the graded game feed onto it (ffmpeg),
  3. renders the transparent overlay frames (Playwright) and composites them,
  -> <folder>/late-to-vice-<slug>.mp4
Layouts:
  "full" (DEFAULT, the mud-race look): gameplay fills the frame, a 4:5 crop at y 285-1635 over a blurred,
     lifted copy of itself. Captions on the footage, sticker top right, progress bar, end card. No purple banner.
     spec: slug, focus_x (crop centre in the 1920 source, default 960), segments [[a, b, speed, zoom?]],
     caps [{a, b, text, pos top|mid|low, size "huge"?, kick?, sub?, fx "slam"?}], chips [{a, b, text, cls c|s}],
     badges [{a, b, text, cls "low"?}], end {a?, h, k}, mute, grade.
  "explainer" (old, only if asked): purple background, kicker + headline above a framed feed at y=560, cards below.
"""
import html, json, os, subprocess, sys

TOOLS = os.path.dirname(os.path.abspath(__file__))
DEFAULT_GRADE = "eq=gamma=1.07:saturation=1.04"  # mild; grade dark shots per shot with tools/autograde.py, never a blanket night lift


def frame_h(spec):
    c = spec["crop"]
    return round(1080 * c.get("h", 1080) / c["w"] / 2) * 2


def build_overlay(folder, spec):
    tpl = open(os.path.join(TOOLS, "clip_template.html")).read()
    dur = sum((b - a) / s for a, b, s in spec["segments"])
    cards = []
    for c in spec["cards"]:
        num_cls = "num " + c.get("style", "")
        sub = f'<div class="sub">{c["sub"]}</div>' if c.get("sub") else ""
        cards.append(f'<div class="card" data-a="{c["a"]}" data-b="{c.get("b", 999)}"><div class="{num_cls}">{c["num"]}</div>'
                     f'<div class="txt"><div class="lab">{c["lab"]}</div><div class="t">{c["t"]}</div>{sub}</div></div>')
    items = []
    for g in spec.get("tags", []):
        items.append(f'<div class="tag {g.get("cls", "")}" data-a="{g["a"]}" data-b="{g["b"]}" style="left:{g["x"]}px;top:{g["y"]}px">{g["text"]}</div>')
    for g in spec.get("chips", []):
        items.append(f'<div class="chip {g.get("cls", "")}" data-a="{g["a"]}" data-b="{g["b"]}">{g["text"]}</div>')
    shapes = []
    for s in spec.get("shapes", []):
        col = {"sun": "#ffb347", "pink": "#ff3fbf", "cyan": "#1fd6ff", "red": "#ff4d6d"}[s.get("color", "sun")]
        common = f'class="draw" data-a="{s["a"]}" data-b="{s["b"]}" stroke="{col}" stroke-width="6"'
        if s["kind"] == "ellipse":
            shapes.append(f'<ellipse {common} cx="{s["cx"]}" cy="{s["cy"]}" rx="{s["rx"]}" ry="{s["ry"]}"/>')
        elif s["kind"] == "rect":
            shapes.append(f'<rect {common} x="{s["x"]}" y="{s["y"]}" width="{s["w"]}" height="{s["h"]}" rx="8"/>')
        else:
            shapes.append(f'<path {common} d="{s["d"]}"/>')
    out = (tpl.replace("__FRAME_H__", str(frame_h(spec))).replace("__KICKER__", spec["kicker"])
              .replace("__HEADLINE__", spec["headline"]).replace("__SUBHEAD__", spec.get("subhead", ""))
              .replace("__SHAPES__", "\n".join(shapes)).replace("__ITEMS__", "\n  ".join(items))
              .replace("__CARDS__", "\n  ".join(cards)).replace("__DURATION__", f"{dur:.3f}"))
    path = os.path.join(folder, "overlay.html")
    open(path, "w").write(out)
    return path, dur


def cut(spec, src, bg, out, dur):
    c = spec["crop"]
    fh = frame_h(spec)
    grade = spec.get("grade", DEFAULT_GRADE)
    parts, labels = [], []
    for i, (a, b, sp) in enumerate(spec["segments"]):
        parts.append(f"[0:v]trim={a}:{b},setpts=(PTS-STARTPTS)/{sp},fps=30,crop={c['w']}:{c.get('h', 1080)}:{c['x']}:{c.get('y', 0)},"
                     f"scale=1080:{fh},{grade},setsar=1[v{i}]")
        # Slow-mo: keep pitch-natural by stretching with atempo (0.5 minimum per stage).
        tempo = f"atempo={sp}" if sp >= 0.5 else f"atempo=0.5,atempo={sp / 0.5}"
        parts.append(f"[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,{tempo}[a{i}]")
        labels.append(f"[v{i}][a{i}]")
    parts.append("".join(labels) + f"concat=n={len(spec['segments'])}:v=1:a=1[cv][ca]")
    parts.append(f"[1:v]loop=-1:1,fps=30,trim=0:{dur:.3f},setpts=PTS-STARTPTS[bgv]")
    parts.append("[bgv][cv]overlay=0:560:shortest=1,format=yuv420p[vout]")
    mutes = "".join(f",volume=enable='between(t,{m[0]},{m[1]})':volume=0" for m in spec.get("mute", []))
    parts.append(f"[ca]afade=t=in:d=0.08{mutes},loudnorm=I=-14:TP=-1.5:LRA=11[aout]")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-i", bg, "-filter_complex", ";".join(parts),
                    "-map", "[vout]", "-map", "[aout]", "-c:v", "libx264", "-crf", "17", "-preset", "medium",
                    "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", f"{dur:.3f}", out], check=True)


def build_full_overlay(folder, spec):
    tpl = open(os.path.join(TOOLS, "clip_template_full.html")).read()
    dur = sum((g[1] - g[0]) / g[2] for g in spec["segments"])
    items = []
    for c in spec.get("caps", []):
        fx = f' data-fx="{c["fx"]}"' if c.get("fx") else ""
        size = " huge" if c.get("size") == "huge" else ""
        kick = f'<div class="kick">{c["kick"]}</div>' if c.get("kick") else ""
        sub = f'<div class="sub">{c["sub"]}</div>' if c.get("sub") else ""
        items.append(f'<div class="ev {c.get("pos", "top")}" data-a="{c["a"]}" data-b="{c["b"]}"{fx}>{kick}'
                     f'<div class="cap{size}">{c["text"]}</div>{sub}</div>')
    for g in spec.get("chips", []):
        items.append(f'<div class="chip {g.get("cls", "")}" data-a="{g["a"]}" data-b="{g["b"]}">{g["text"]}</div>')
    for g in spec.get("badges", []):
        items.append(f'<div class="badge {g.get("cls", "")}" data-a="{g["a"]}" data-b="{g["b"]}">{g["text"]}</div>')
    end = spec.get("end", {"h": "Rate it<br><span>1 to 10</span>", "k": "Late to Vice"})
    # Two versions of every Short (owner, 30 Dec 2026: "TikTokers don't subscribe"):
    # CLIP_PLATFORM=tiktok swaps the SUBSCRIBE button for FOLLOW and uses end["h_tiktok"] if given.
    if os.environ.get("CLIP_PLATFORM", spec.get("platform", "youtube")) == "tiktok":
        tpl = tpl.replace("<span>SUBSCRIBE</span>", "<span>FOLLOW</span>").replace("'SUBSCRIBE', 'SUBSCRIBED'", "'FOLLOW', 'FOLLOWING'")
        end = dict(end, h=end.get("h_tiktok", end["h"]).replace("Subscribe", "Follow").replace("subscribe", "follow").replace("SUBSCRIBE", "FOLLOW"))
    out = (tpl.replace("__ITEMS__", "\n".join(items)).replace("__END_H__", end["h"]).replace("__END_K__", end.get("k", ""))
              .replace("__END_AT__", f'{end.get("a", max(dur - 1.7, 0)):.3f}').replace("__DURATION__", f"{dur:.3f}"))
    path = os.path.join(folder, "overlay.html")
    open(path, "w").write(out)
    return path, dur


def cut_full(spec, src, out, dur):
    grade = spec.get("grade", DEFAULT_GRADE)
    x = min(max(int(spec.get("focus_x", 960)) - 432, 0), 1920 - 864)
    parts, labels = [], []
    for i, g in enumerate(spec["segments"]):
        a, b, sp = g[:3]
        z = g[3] if len(g) > 3 else 1.0
        if spec.get("precropped"):  # src is already the 1080x1350 feed, cut in one resample from the VOD: don't touch it
            parts.append(f"[0:v]trim={a}:{b},setpts=(PTS-STARTPTS)/{sp},fps=30,setsar=1[v{i}]")
        else:
            parts.append(f"[0:v]trim={a}:{b},setpts=(PTS-STARTPTS)/{sp},fps=30,scale=1920:1080,crop=iw/{z}:ih/{z},scale=1920:1080,setsar=1[v{i}]")
        tempo = f"atempo={sp}" if sp >= 0.5 else f"atempo=0.5,atempo={sp / 0.5}"
        parts.append(f"[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,{tempo}[a{i}]")
        labels.append(f"[v{i}][a{i}]")
    parts.append("".join(labels) + f"concat=n={len(spec['segments'])}:v=1:a=1[cv][ca]")
    parts.append(f"[cv]{grade},split[bgs][fgs]")
    # Blurred fill stays bright (owner: nothing too dark), only slightly muted so the feed reads first.
    parts.append("[bgs]scale=-2:1920,crop=1080:1920,boxblur=24:2,eq=brightness=-0.03:saturation=0.9[bg]")
    if spec.get("fit"):
        # Menu/stat-panel footage: show the whole 16:9 frame (optionally zoomed a little) instead of a 4:5 crop,
        # so guns, cars and their stat panels aren't cut off (owner: "the gun is zoomed in").
        fz = float(spec.get("fit_zoom", 1.0)); fw = int(1920 / fz) // 2 * 2; fh = int(1080 / fz) // 2 * 2
        fx = min(max(int(spec.get("focus_x", 960)) - fw // 2, 0), 1920 - fw)
        parts.append(f"[fgs]crop={fw}:{fh}:{fx}:{(1080 - fh) // 2},scale=1080:608[fg]")
        parts.append(f"[bg][fg]overlay=0:{int(spec.get('fit_y', 656))},format=yuv420p[vout]")
    elif spec.get("precropped"):
        # 1080x1080 at native stream pixels, centred in the old 4:5 window (y 285-1635)
        parts.append("[fgs]null[fg]")
        parts.append("[bg][fg]overlay=0:420,format=yuv420p[vout]")
    else:
        parts.append(f"[fgs]crop=864:1080:{x}:0,scale=1080:1350[fg]")
        parts.append("[bg][fg]overlay=0:285,format=yuv420p[vout]")
    mutes = "".join(f",volume=enable='between(t,{m[0]},{m[1]})':volume=0" for m in spec.get("mute", []))
    parts.append(f"[ca]afade=t=in:d=0.08{mutes},loudnorm=I=-14:TP=-1.5:LRA=11[aout]")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-filter_complex", ";".join(parts),
                    "-map", "[vout]", "-map", "[aout]", "-c:v", "libx264", "-crf", "17", "-preset", "medium",
                    "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", f"{dur:.3f}", out], check=True)


def main():
    args = sys.argv[1:]
    preview = None
    if "--preview" in args:
        i = args.index("--preview"); preview = args[i + 1]; del args[i:i + 2]
    folder, src, work = (os.path.abspath(a) for a in args[:3])
    spec = json.load(open(os.path.join(folder, "spec.json")))
    os.makedirs(work, exist_ok=True)
    base = os.path.join(work, "base.mp4")
    if spec.get("layout", "full") == "full":
        overlay, dur = build_full_overlay(folder, spec)
        node = ["node", os.path.join(TOOLS, "render_overlay.js"), overlay, work]
        cut_full(spec, src, base, dur)
    else:
        overlay, dur = build_overlay(folder, spec)
        node = ["node", os.path.join(TOOLS, "render_overlay.js"), overlay, work]
        subprocess.run(node + ["--bg"], check=True)
        cut(spec, src, os.path.join(work, "bg.png"), base, dur)
    out = os.path.join(folder, f"late-to-vice-{spec['slug']}.mp4")
    if preview:
        subprocess.run(node + ["--preview", preview, base], check=True)
        return
    subprocess.run(node + ["--frames"], check=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", base, "-framerate", "30", "-i", os.path.join(work, "o", "o%05d.png"),
                    "-filter_complex", "[0:v][1:v]overlay=0:0:shortest=1[v]", "-map", "[v]", "-map", "0:a",
                    "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "copy",
                    "-movflags", "+faststart", out], check=True)
    print(f"wrote {out} ({dur:.2f}s)")


if __name__ == "__main__":
    main()
