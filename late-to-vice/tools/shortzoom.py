"""shortzoom.zoom(): one ffmpeg -vf chain that turns a 1920x1080 stream shot into the Shorts feed for clipkit
"precropped": true. Owner, 31 Dec: "crop in without losing the original quality" / "I would rather have no video than
a choppy pixelated one".

- Footage is shown PIXEL FOR PIXEL: a 1080x1080 crop of the 1080p stream, no scaling at all (z=1).
  Punch-ins on footage are capped at 1.1x (lanczos). Jump cuts reframe (move cx) rather than zoom.
- Game text / HUD ("text" or "nolift" in fx) may be enlarged: text stays readable when upscaled, footage doesn't.
- No slow-mo on footage (30 fps stretched = choppy; interpolation smears). sp < 0.3 = a freeze-frame on the shot's
  first frame (crisp). sp between 0.3 and 1 is played at 1x.
- z0 != z1: push on a 3x supersampled canvas so zoompan can't wobble.
- fx: "flash", "shake", "nolift", "text"."""
import subprocess
import numpy as np
W, H, S = 1920, 1080, 1080
SHARP = "unsharp=3:3:0.3:3:3:0.0"
def luma(vod, t):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-ss", str(t), "-i", vod, "-frames:v", "1",
                                   "-vf", "scale=64:36,format=gray", "-f", "rawvideo", "-"])
    return float(np.frombuffer(raw, np.uint8).mean())
def eff_speed(sp):
    return sp if sp > 1 else 1.0   # speed-ups are fine (drop frames); slow-mo is not
def zoom(vod, L, cx, cy, z0, z1, fx, t_mid, sp=1.0):
    text = "text" in fx or "nolift" in fx
    if not text:
        z0, z1 = min(z0, 1.1), min(z1, 1.1)
        z0 = 1.0 if z0 < 1.04 else z0; z1 = 1.0 if z1 < 1.04 else z1
    pre = "fps=30,"
    if sp < 0.3:   # freeze-frame
        pre += f"trim=end_frame=1,loop=loop={int(L * 30) + 2}:size=1:start=0,setpts=N/30/TB,"
    if z0 == z1:
        w = h = round(S / z0 / 2) * 2
        x = min(max(cx - w // 2, 0), W - w); y = min(max(cy - h // 2, 0), H - h)
        if "shake" in fx:
            xs = f"'min(max({x}+(14*sin(n*2.7)+8*sin(n*5.3))*lt(t,0.25),0),{W - w})'"
            ys = f"'min(max({y}+(9*cos(n*3.1))*lt(t,0.25),0),{H - h})'" if h < H else "0"
        else:
            xs, ys = str(x), str(y)
        vf = pre + f"crop={w}:{h}:{xs}:{ys}" + ("" if w == S else ":exact=1,scale=1080:1080:flags=lanczos")
    else:
        K = 3; N = max(1, round(L * 30))
        z = f"(1920/{S})*({z0}+({z1}-{z0})*on/{N})"
        xe = f"min(max(0,{cx}*{K}-iw/zoom/2),iw-iw/zoom)"
        # crop must be square: pad the frame to 1920x1920 (frame in the middle), keep the window inside the frame rows
        py = (1920 - H) // 2
        ye = f"min(max({py * K},({cy}+{py})*{K}-ih/zoom/2),{(py + H) * K}-ih/zoom)"
        vf = pre + (f"pad=1920:1920:0:{py}:black,scale={1920 * K}:{1920 * K}:flags=lanczos,"
                    f"zoompan=z='{z}':x='{xe}':y='{ye}':d=1:s=1080x1080:fps=30")
    # No colour grading of any kind (owner, 2 Jan 2027: "You are doing the ugly color grading again ... STOP THIS").
    # Footage goes out exactly as the game renders it, dark shots included.
    if "flash" in fx:
        vf += ",eq=brightness='if(lt(t,0.06),0.45,if(lt(t,0.12),0.2,0))':eval=frame"
    return vf + "," + SHARP
