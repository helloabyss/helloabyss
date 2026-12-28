"""Assemble rare-vo.mp3 from the main take + two fixes, with breathing room for game audio. Writes cuts.json.
Main take (vo-raw.mp3) paragraph starts come from starts_audio.json (pocketsphinx alignment against vo-raw.txt)."""
import subprocess, json, glob, os, re
def run(*a): subprocess.run(list(a), check=True)
def dur(f): return float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f]))
A = json.load(open("starts_audio.json"))
o = subprocess.run(["ffmpeg","-i","vo-raw.mp3","-af","silencedetect=n=-40dB:d=0.12","-f","null","-"],capture_output=True,text=True).stderr
SIL = [(float(a),float(b)) for a,b in re.findall(r"silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)",o)]
def snap(t):
    c = [(a,b) for a,b in SIL if t-0.9 <= b <= t+0.25]
    return round((c[-1][0]+c[-1][1])/2,3) if c else round(t-0.08,3)
rc = [0.0] + [snap(t) for t in A[1:]] + [dur("vo-raw.mp3")]
raw = {i: ("vo-raw.mp3", rc[i], rc[i+1]) for i in range(28)}
fb, fa = dur("fix-bike.mp3"), dur("fix-abc.mp3")
src = [raw[0], raw[1], raw[2], ("fix-bike.mp3",0,12.95), ("fix-bike.mp3",12.95,fb),
       raw[5], raw[6], raw[7], raw[8], ("fix-abc.mp3",0,15.43)] + [raw[i] for i in range(9,23)] + \
      [("fix-abc.mp3",15.43,30.95), ("fix-abc.mp3",30.95,fa)] + [raw[i] for i in range(23,28)]
F3 = json.load(open("fix3_cuts.json"))
f3 = [("fix3.mp3", F3[k], F3[k+1]) for k in range(7)]
src = src[:23] + f3[0:4] + [f3[4], src[24], src[25], f3[5], src[27], f3[6], src[29], src[30]]
assert len(src) == 35
gap = {i: 1.3 for i in range(35)}
gap.update({1: 1.8, 5: 4.0, 6: 3.5, 8: 2.0, 12: 3.0, 15: 3.0, 18: 2.5, 20: 4.0, 21: 7.0, 22: 4.0, 23: 1.5, 24: 3.0, 25: 2.5, 26: 2.0, 34: 6.0})
lead = 2.5
def sil(n, s): run("ffmpeg","-y","-loglevel","error","-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-t",str(s),"-c:a","pcm_s16le",n)
pieces=["g_lead.wav"]; sil("g_lead.wav", lead); t=lead; starts=[]
for i,(f,a,b) in enumerate(src):
    run("ffmpeg","-y","-loglevel","error","-ss",f"{a}","-to",f"{b}","-i",f,"-ar","48000","-ac","2","-c:a","pcm_s16le",f"s{i:02d}.wav")
    starts.append(t if i else 0.0); t += dur(f"s{i:02d}.wav"); pieces.append(f"s{i:02d}.wav")
    sil(f"g{i:02d}.wav", gap[i]); pieces.append(f"g{i:02d}.wav"); t += gap[i]
open("l.txt","w").write("".join(f"file '{p}'\n" for p in pieces))
run("ffmpeg","-y","-loglevel","error","-f","concat","-safe","0","-i","l.txt","-c:a","libmp3lame","-b:a","192k","rare-vo.mp3")
json.dump([0.0]+[s+0.2 for s in starts[1:]], open("cuts.json","w"))
for f in glob.glob("s??.wav")+glob.glob("g*.wav")+["l.txt"]: os.remove(f)
print("padded", round(dur("rare-vo.mp3"),1))
