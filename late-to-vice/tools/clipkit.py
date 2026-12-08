"""Late to Vice clip kit: turn a raw 16:9 gameplay clip into an on-brand vertical short.

Usage:
  python3 late-to-vice/tools/clipkit.py <video-folder> <source.mp4> <work-dir> [--preview 1.5,8,20]

The folder holds spec.json (see tiktok-jason-landing/spec.json for the format). The kit
  1. writes <folder>/overlay.html from tools/clip_template.html,
  2. renders the background PNG and cuts the graded game feed onto it (ffmpeg),
  3. renders the transparent overlay frames (Playwright) and composites them,
  -> <folder>/late-to-vice-<slug>.mp4
Layout: 1080x1920, game feed cropped to spec.crop and scaled to width 1080 at y=560;
kicker + headline above, step/lower-third cards below. No jumbo captions.
"""
import html, json, os, subprocess, sys

TOOLS = os.path.dirname(os.path.abspath(__file__))
DEFAULT_GRADE = "eq=gamma=1.55:brightness=0.04:contrast=1.1:saturation=1.22"  # night footage needs real lift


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


def main():
    args = sys.argv[1:]
    preview = None
    if "--preview" in args:
        i = args.index("--preview"); preview = args[i + 1]; del args[i:i + 2]
    folder, src, work = (os.path.abspath(a) for a in args[:3])
    spec = json.load(open(os.path.join(folder, "spec.json")))
    os.makedirs(work, exist_ok=True)
    overlay, dur = build_overlay(folder, spec)
    bg = os.path.join(work, "bg.png")
    node = ["node", os.path.join(TOOLS, "render_overlay.js"), overlay, work]
    subprocess.run(node + ["--bg"], check=True)
    base = os.path.join(work, "base.mp4")
    cut(spec, src, bg, base, dur)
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
