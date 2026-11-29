#!/usr/bin/env python3
"""Word timings + caption cues from a voiceover WAV and script.json.

usage: python align.py script.json vo.wav out_dir
Writes out_dir/words.json ([{w, t0, t1}]) and out_dir/cues.json ([{t0, t1, text}]),
one cue per script chunk, showing the chunk's "show" text (digits) while its "say" words are spoken.

Forced alignment uses PocketSphinx (pip install pocketsphinx; its English model ships inside the package).
If alignment fails (an unknown word, a misread), it falls back to spreading words over the speech
regions found by ffmpeg silencedetect, weighted by word length. Run it with the library venv's python.
"""
import json, os, re, subprocess, sys, tempfile, wave


def norm(s):
    s = s.lower().replace("’", "'").replace("-", " ")
    return [w for w in re.sub(r"[^a-z' ]", " ", s).split() if w.strip("'")]


def to16k(src):
    fd, p = tempfile.mkstemp(suffix=".wav"); os.close(fd)
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", src, "-ar", "16000", "-ac", "1", p], check=True)
    return p


_DICT = None


def stand_in(word):
    """A dictionary word spelled like an unknown one (names, places), used only for timing."""
    global _DICT
    import difflib, glob, pocketsphinx
    if _DICT is None:
        f = glob.glob(os.path.join(os.path.dirname(pocketsphinx.__file__), "model", "**", "*.dict"), recursive=True)[0]
        _DICT = sorted({ln.split()[0].split("(")[0] for ln in open(f, encoding="utf-8", errors="ignore") if ln.strip()})
    pool = [w for w in _DICT if w[:1] == word[:1]] or _DICT
    m = difflib.get_close_matches(word, pool, n=1, cutoff=0.3)
    if not m:
        raise RuntimeError("unknown word with no stand-in: " + word)
    print(f"stand-in for '{word}': '{m[0]}'", file=sys.stderr)
    return m[0]


def sphinx(wav16, words):
    from pocketsphinx import Decoder
    d = Decoder(lm=None)
    words = [w if d.lookup_word(w) else stand_in(w) for w in words]
    d.set_align_text(" ".join(words))
    w = wave.open(wav16, "rb"); data = w.readframes(w.getnframes())
    d.start_utt(); d.process_raw(data, full_utt=True); d.end_utt()
    segs = d.seg()
    if segs is None:
        raise RuntimeError("alignment did not match the audio")
    out = []
    for s in segs:
        if s.word in ("<sil>", "<s>", "</s>") or s.word.startswith("["):
            continue
        out.append({"w": re.sub(r"\(\d+\)", "", s.word), "t0": s.start_frame / 100, "t1": (s.end_frame + 1) / 100})
    if len(out) != len(words):
        raise RuntimeError(f"aligned {len(out)} of {len(words)} words")
    return out


def fallback(src, words):
    log = subprocess.run(["ffmpeg", "-hide_banner", "-i", src, "-af", "silencedetect=noise=-35dB:d=0.2", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src],
                               capture_output=True, text=True).stdout)
    st = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", log)]
    en = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
    speech, cur = [], 0.0
    for a, b in zip(st, en + [dur] * (len(st) - len(en))):
        if a > cur + .05: speech.append((cur, a))
        cur = b
    if cur < dur - .05: speech.append((cur, dur))
    total = sum(b - a for a, b in speech) or dur
    weights = [len(w) + 2 for w in words]; W = sum(weights)
    out, acc = [], 0.0
    def at(x):   # speech-time → clock time
        for a, b in speech:
            if x <= b - a: return a + x
            x -= b - a
        return dur
    for w, k in zip(words, weights):
        t0 = at(acc / W * total); acc += k; t1 = at(acc / W * total)
        out.append({"w": w, "t0": round(t0, 2), "t1": round(t1, 2)})
    return out


def main():
    src_json, wav, out_dir = sys.argv[1:4]
    sc = json.load(open(src_json))
    chunks = [(norm(c["say"]), c["show"]) for c in sc["chunks"]]
    words = [w for ws, _ in chunks for w in ws]
    wav16 = to16k(wav)
    try:
        timed = sphinx(wav16, words); method = "pocketsphinx"
    except Exception as e:
        print("forced alignment failed, using fallback:", e, file=sys.stderr)
        timed = fallback(wav, words); method = "fallback"
    os.makedirs(out_dir, exist_ok=True)
    json.dump(timed, open(os.path.join(out_dir, "words.json"), "w"))
    end = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", wav],
                               capture_output=True, text=True).stdout)
    cues, i = [], 0
    for ws, show in chunks:
        if not ws: continue
        t0 = timed[i]["t0"]; i += len(ws)
        cues.append({"t0": round(max(0, t0 - .05), 2), "text": show})
    for k, c in enumerate(cues):
        c["t1"] = round(cues[k + 1]["t0"] if k + 1 < len(cues) else end, 2)
    json.dump(cues, open(os.path.join(out_dir, "cues.json"), "w"), indent=0)
    print(json.dumps({"method": method, "words": len(timed), "cues": len(cues), "audio_s": round(end, 2)}))


if __name__ == "__main__":
    main()
