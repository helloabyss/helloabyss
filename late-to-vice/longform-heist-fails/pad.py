"""Pad the raw VO into heist-vo.mp3 (cold open, breaths, holds after each WASTED) and write cuts.json.
Paragraph 15 comes from fix2.mp3 (sticky bomb, $2,790) and 18 from fix1.mp3."""
import subprocess, json, glob, os
def run(*a): subprocess.run(list(a),check=True)
def dur(f): return float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f]))
import re as _re
_A=json.load(open("starts_audio.json"))   # paragraph first-word times in heist-vo-raw.mp3 (pocketsphinx alignment)
_o=subprocess.run(["ffmpeg","-i","heist-vo-raw.mp3","-af","silencedetect=n=-40dB:d=0.12","-f","null","-"],capture_output=True,text=True).stderr
_S=[(float(a),float(b)) for a,b in _re.findall(r"silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)",_o)]
def _snap(t):
    c=[(a,b) for a,b in _S if t-0.9<=b<=t+0.25]
    return round((c[-1][0]+c[-1][1])/2,3) if c else round(t-0.08,3)
cuts=[0.0]+[_snap(t) for t in _A[1:]]+[dur("heist-vo-raw.mp3")]
src={i:("heist-vo-raw.mp3",cuts[i],cuts[i+1]) for i in range(len(cuts)-1)}
src[15]=("fix2.mp3",0.0,dur("fix2.mp3")); src[18]=("fix1.mp3",20.95,dur("fix1.mp3"))
n=len(src); gap={i:0.7 for i in range(n)}
for i in (6,12,17,21,25): gap[i]=3.0
gap[n-1]=3.5; lead=5.0
pieces=[]; starts=[]; t=lead
run("ffmpeg","-y","-loglevel","error","-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-t",str(lead),"-c:a","pcm_s16le","g_lead.wav"); pieces.append("g_lead.wav")
for i in range(n):
    f,a,b=src[i]
    run("ffmpeg","-y","-loglevel","error","-ss",f"{a}","-to",f"{b}","-i",f,"-ar","48000","-ac","2","-c:a","pcm_s16le",f"s{i:02d}.wav")
    starts.append(t if i else 0.0); t+=dur(f"s{i:02d}.wav"); pieces.append(f"s{i:02d}.wav")
    run("ffmpeg","-y","-loglevel","error","-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-t",str(gap[i]),"-c:a","pcm_s16le",f"g{i:02d}.wav"); pieces.append(f"g{i:02d}.wav"); t+=gap[i]
open("l.txt","w").write("".join(f"file '{p}'\n" for p in pieces))
run("ffmpeg","-y","-loglevel","error","-f","concat","-safe","0","-i","l.txt","-c:a","libmp3lame","-b:a","192k","heist-vo.mp3")
json.dump([0.0]+[s+0.2 for s in starts[1:]],open("cuts.json","w"))
for f in glob.glob("s??.wav")+glob.glob("g*.wav")+["l.txt"]: os.remove(f)
print("padded", round(dur("heist-vo.mp3"),1))
