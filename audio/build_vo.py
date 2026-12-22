"""Builds vo_timeline.wav (voice with the B-roll gap) and words.json / lines.json on the video's clock.
Run from this folder. vo.wav is the voice recording and is never changed."""
import json, subprocess
LEAD, BROLL = 0.40, 15.0
TAIL = 95.9                                   # align/tail/tail.wav starts here in vo.wav
LAST_CUT, LAST_AT = 102.25, 102.47              # lastline.wav (re-recorded) replaces the unfinished last line
CUT_A, CUT_B = 8.50, 8.80                     # silence between "around instead" and "This is"
key = lambda p: json.load(open(p, encoding="utf-8"))
main = [w for w in key("align/Word Level SRT.srt.json") if w["end"] < 96.0]
tail = [dict(w, start=w["start"] + TAIL, end=w["end"] + TAIL) for w in key("align/tail/Word Level SRT.srt.json") if w["end"] + TAIL < LAST_CUT]
last = [dict(w, start=w["start"] + LAST_AT, end=w["end"] + LAST_AT) for w in key("align/last/Word Level SRT.srt.json")]
words = main + tail + last
l3 = next(i for i, w in enumerate(words) if w["start"] > CUT_B)
broll0 = words[l3 - 1]["end"] + LEAD + 0.15   # B-roll starts just after "instead"
shift = broll0 + BROLL - words[l3]["start"]   # line 3 starts exactly when the B-roll ends
for i, w in enumerate(words):
    d = LEAD if i < l3 else shift
    w["start"], w["end"] = round(w["start"] + d, 3), round(w["end"] + d, 3)
paras = [p.strip() for p in open("../SCRIPT_PLAIN.txt", encoding="utf-8").read().replace("0.2", "zero point two").split("\n\n") if p.strip()]
lines, i = [], 0
import re
for p in paras:
    for s in re.split(r"(?<=[.?!])\s+", p):
        n = len(s.split()); seg = words[i:i + n]
        lines.append({"text": s, "start": seg[0]["start"], "end": seg[-1]["end"], "first": i}); i += n
assert i == len(words), (i, len(words))
json.dump(words, open("words.json", "w"), indent=0); json.dump({"broll": [round(broll0, 3), round(broll0 + BROLL, 3)], "lines": lines}, open("lines.json", "w"), indent=1)
c_at = round((LAST_AT + shift) * 1000)
b_at = round((CUT_B + shift) * 1000); lead = int(LEAD * 1000)
f = (f"[0]atrim=0:{CUT_A},afade=t=out:st={CUT_A-.03}:d=0.03,asetpts=PTS-STARTPTS,adelay={lead}[a];"
     f"[0]atrim={CUT_B}:{LAST_CUT},asetpts=PTS-STARTPTS,afade=t=in:d=0.03,adelay={b_at}[b];[1]afade=t=in:d=0.01,adelay={c_at}[c];[a][b][c]amix=3:duration=longest:normalize=0,apad=pad_dur=3,aresample=48000")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "vo.wav", "-i", "lastline.wav", "-filter_complex", f, "-c:a", "pcm_s16le", "vo_timeline.wav"], check=True)
print("B-roll %.2f to %.2f" % (broll0, broll0 + BROLL))
for l in lines: print("%6.2f %6.2f  %s" % (l["start"], l["end"], l["text"][:70]))
low = [(w["word"], round(w["confidence"], 2)) for w in words if w.get("confidence", 1) < 0.3]; print("unsure:", low)
