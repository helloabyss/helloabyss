"""voqa.py <audio> : transcribe with faster-whisper small.en, flag low-confidence words and long pauses."""
import sys, subprocess, numpy as np
from faster_whisper import WhisperModel
raw = subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-i',sys.argv[1],'-ar','16000','-ac','1','-f','s16le','-'],capture_output=True).stdout
a = np.frombuffer(raw, dtype=np.int16).astype(np.float32)/32768
m = WhisperModel('small.en', device='cpu', compute_type='int8')
segs, _ = m.transcribe(a, beam_size=5, word_timestamps=True)
prev = None
for s in segs:
    print('%.1f-%.1f %s' % (s.start, s.end, s.text.strip()))
    for w in s.words:
        if w.probability < 0.5: print('    low: %s (%.2f) @%.1f' % (w.word.strip(), w.probability, w.start))
        if prev is not None and w.start - prev > 0.9: print('    pause %.2fs before "%s" @%.1f' % (w.start - prev, w.word.strip(), w.start))
        prev = w.end
