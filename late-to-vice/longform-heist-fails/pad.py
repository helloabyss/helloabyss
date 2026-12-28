"""Pad the raw VO into heist-vo.mp3 (cold open, breaths, holds after each WASTED) and write cuts.json.
Paragraph 15 and 18 come from fix1.mp3 (the corrected $2,790 lines)."""
import subprocess, json, glob, os
def run(*a): subprocess.run(list(a),check=True)
def dur(f): return float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f]))
cuts=[0.0, 12.0, 31.2, 44.7, 66.4, 74.5, 92.0, 110.9, 125.0, 127.5, 144.9, 152.6, 169.8, 175.8, 187.6, 204.2, 222.1, 237.1, 240.0, 252.4, 266.6, 281.1, 294.5, 301.4, 320.3, 333.0, 338.9, 347.6, 360.2, 380.0, 400.9, 420.7, 435.5, dur('heist-vo-raw.mp3')]
src={i:("heist-vo-raw.mp3",cuts[i],cuts[i+1]) for i in range(len(cuts)-1)}
src[15]=("fix1.mp3",0.0,20.9); src[18]=("fix1.mp3",20.95,dur("fix1.mp3"))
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
