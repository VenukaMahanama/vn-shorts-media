import json, wave, re
from pocketsphinx import Decoder
text = """the leaning tower of pisa started tipping before it was even half finished
construction began in eleven seventy three and by eleven seventy eight just three stories up the soft mud underneath began sinking pulling the marble tower sideways
if they kept building it would snap and collapse
what saved it wasn't really engineering it was war
pisa got dragged into nearly a century of brutal battles with rival cities with no money or men to spare the half built tower sat abandoned for almost a hundred years
as the decades ticked by the weight of those three stories slowly compressed the soggy soil packing it down until it firmed up like concrete
when builders finally returned in twelve seventy two the ground held they finished the upper floors and war accidentally saved one of the most famous towers on earth"""
text=" ".join(text.split())
d = Decoder(lm=None)
[d.lookup_word(x) or print("MISSING",x) for x in set(text.split())]
d.set_align_text(text)
w=wave.open("/tmp/vo16.wav","rb"); data=w.readframes(w.getnframes())
d.start_utt(); d.process_raw(data,full_utt=True); d.end_utt()
out=[]
for s in d.seg():
    if s.word in ("<sil>","<s>","</s>") or s.word.startswith("["): continue
    out.append({"w":re.sub(r"\(\d+\)","",s.word),"t0":s.start_frame/100,"t1":(s.end_frame+1)/100})
print(len(out),len(text.split()))
for o in out: print(o["t0"],o["t1"],o["w"])
json.dump(out,open("/home/claude/leaning-tower/audio/words.json","w"))
