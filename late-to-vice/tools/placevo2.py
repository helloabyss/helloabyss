"""placevo2.py src.mp4 vo.(mp3|wav) plan.json out.mp4: VO over src. Game audio ducks under the voice (sidechain) instead of
a flat 28%, and the voice is not pushed into a limiter, so it stays crisp. Extends with a held frame if needed."""
import json, subprocess, sys
src, vo, plan, out = sys.argv[1:5]
P = json.load(open(plan))
dur = float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',src]))
need = max(at + (a1 - a0) for a0, a1, at in P) + 0.4
pad = max(0.0, need - dur)
f = []
for i, (a0, a1, at) in enumerate(P):
    ms = int(at * 1000)
    f.append(f"[1]aresample=48000,aformat=channel_layouts=stereo,atrim={a0}:{a1},asetpts=PTS-STARTPTS,adelay={ms}|{ms}[s{i}]")
f.append("".join(f"[s{i}]" for i in range(len(P))) + f"amix=inputs={len(P)}:normalize=0,asplit=2[vo][key]")
f.append(f"[0:v]tpad=stop_mode=clone:stop_duration={pad:.2f}[v]")
f.append(f"[0:a]aresample=48000,apad=pad_dur={pad:.2f},volume=0.6[g0]")
f.append("[g0][key]sidechaincompress=threshold=0.015:ratio=12:attack=15:release=350:makeup=1[g]")
f.append("[g][vo]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.98:attack=2:release=40[a]")
subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-i',src,'-i',vo,'-filter_complex',';'.join(f),
                '-map','[v]','-map','[a]','-c:v','libx264','-crf','14','-preset','fast','-c:a','aac','-b:a','256k',out], check=True)
print(out, round(dur + pad, 2))
