"""Align vo-raw.mp3 to vo.txt (pocketsphinx), then pad between paragraphs. Writes jvl-vo.mp3 and cuts.json."""
from pocketsphinx import Decoder
import re, difflib, json, subprocess, os, glob
def run(*a): subprocess.run(list(a), check=True)
def dur(f): return float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f]))
if not os.path.exists("starts_audio.json"):
    d=Decoder(samprate=16000); data=open('/tmp/claude-0/s/280785235028/scratchpad/jv.raw','rb').read()
    W=[]; step=16000*2*20
    for off in range(0,len(data),step):
        d.start_utt(); d.process_raw(data[off:off+step],full_utt=True); d.end_utt()
        for s in d.seg():
            w=re.sub(r'\(\d+\)$','',s.word)
            if w[0] in '<[': continue
            W.append((off/32000+s.start_frame/100,w.lower()))
    paras=open('vo.txt').read().strip().split("\n\n")
    norm=lambda s:[w for w in re.sub(r"[^a-z' ]"," ",s.lower().replace('-',' ')).split() if w]
    sw=[];pid=[]
    for i,p in enumerate(paras):
        for w in norm(p): sw.append(w); pid.append(i)
    sm=difflib.SequenceMatcher(None,sw,[w for t,w in W],autojunk=False); t_of={}
    for a,b,n in sm.get_matching_blocks():
        for k in range(n): t_of[a+k]=W[b+k][0]
    st=[]
    for i in range(len(paras)):
        idx=[k for k in range(len(sw)) if pid[k]==i]; hit=[(k,t_of[k]) for k in idx[:8] if k in t_of]
        st.append(round(hit[0][1]-0.33*(hit[0][0]-idx[0]),2) if hit else None)
    json.dump(st,open("starts_audio.json","w"))
A=json.load(open("starts_audio.json")); print(A)
o=subprocess.run(["ffmpeg","-i","vo-raw.mp3","-af","silencedetect=n=-40dB:d=0.12","-f","null","-"],capture_output=True,text=True).stderr
SIL=[(float(a),float(b)) for a,b in re.findall(r"silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)",o)]
def snap(t):
    c=[(a,b) for a,b in SIL if t-0.9<=b<=t+0.25]
    return round((c[-1][0]+c[-1][1])/2,3) if c else round(t-0.08,3)
rc=[0.0]+[snap(t) for t in A[1:]]+[dur("vo-raw.mp3")]
# owner, Dec 2026: "gaps and dead air" -> tight pauses; "script as if me the gamer was talking" -> 11 paragraphs re-voiced
FIXED=[0,2,6,7,9,17,20,24,26,29,30]; FC=json.load(open("fix-gamer_cuts.json"))
src={i:("vo-raw.mp3",rc[i],rc[i+1]) for i in range(len(A))}
for k,i in enumerate(FIXED): src[i]=("fix-gamer.mp3",FC[k],FC[k+1])
# owner, Dec 2026: "The burned man wasn't a job" -> 5 paragraphs re-voiced
BURN=[1,20,21,23,28]; BC=json.load(open("fix-burn_cuts.json"))
for k,i in enumerate(BURN): src[i]=("fix-burn.mp3",BC[k],BC[k+1])
gap={i:0.35 for i in range(len(A))}; gap[len(A)-1]=1.5
def sil(n,s): run("ffmpeg","-nostdin","-y","-loglevel","error","-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-t",str(s),"-c:a","pcm_s16le",n)
pieces=["g_lead.wav"]; sil("g_lead.wav",0.3); t=0.3; starts=[]
for i in range(len(A)):
    f,x,y=src[i]
    run("ffmpeg","-nostdin","-y","-loglevel","error","-ss",f"{x}","-to",f"{y}","-i",f,"-ar","48000","-ac","2","-c:a","pcm_s16le",f"s{i:02d}.wav")
    starts.append(t if i else 0.0); t+=dur(f"s{i:02d}.wav"); pieces.append(f"s{i:02d}.wav")
    sil(f"g{i:02d}.wav",gap[i]); pieces.append(f"g{i:02d}.wav"); t+=gap[i]
open("l.txt","w").write("".join(f"file '{p}'\n" for p in pieces))
run("ffmpeg","-nostdin","-y","-loglevel","error","-f","concat","-safe","0","-i","l.txt","-c:a","libmp3lame","-b:a","192k","jvl-vo.mp3")
json.dump([0.0]+[s+0.2 for s in starts[1:]],open("cuts.json","w"))
for f in glob.glob("s??.wav")+glob.glob("g*.wav")+["l.txt"]: os.remove(f)
print("padded", round(dur("jvl-vo.mp3"),1))
