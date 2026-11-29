#!/usr/bin/env python3
"""Gemini text-to-speech for the VN Shorts pipeline.

usage: GEMINI_API_KEY=... python3 tts_gemini.py script.json out.wav [--voice Charon] [--model <name>]

script.json: {"chunks": [{"say": "...", "show": "..."}, ...], "style": "optional delivery note"}
Reads every chunk's "say" text in one take, so the delivery flows naturally.
Writes a 24 kHz mono 16-bit WAV. Uses only the standard library.
"""
import base64, json, os, sys, time, urllib.request, urllib.error, wave

API = "https://generativelanguage.googleapis.com/v1beta"
# Tested 2026-11-29 on the owner's free tier: 2.5 Flash TTS works and reads only the script.
# 2.5 Pro TTS has no free quota (429); 3.8 Flash TTS reads the style instruction aloud. Keep this pinned.
DEFAULT_MODEL = "gemini-2.5-flash-preview-tts"

# Narrator pool for story-telling (Gemini prebuilt voices). "--voice random" picks one per run.
STORY_VOICES = ["Charon", "Sadaltager", "Gacrux", "Algenib", "Iapetus", "Schedar",
                "Rasalgethi", "Orus", "Sulafat", "Kore", "Vindemiatrix", "Despina"]
FALLBACK_VOICE = "Charon"


def call(url, key, body=None):
    req = urllib.request.Request(url, data=None if body is None else json.dumps(body).encode(),
                                 headers={"x-goog-api-key": key, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=300) as r:
        return json.load(r)


def pick_model(key, want=None):
    return want or DEFAULT_MODEL


def main():
    a = sys.argv[1:]
    if len(a) < 2:
        sys.exit(__doc__)
    src, out = a[0], a[1]
    voice = a[a.index("--voice") + 1] if "--voice" in a else "random"
    if voice == "random":
        import random
        voice = random.SystemRandom().choice(STORY_VOICES)
    model = a[a.index("--model") + 1] if "--model" in a else None
    key = os.environ.get("GEMINI_API_KEY") or sys.exit("GEMINI_API_KEY is not set")
    sc = json.load(open(src))
    text = " ".join(c["say"].strip() for c in sc["chunks"])
    style = sc.get("style", "Read this as a calm, curious history narrator for a short video: clear, warm, gently dramatic, steady pace")
    model = pick_model(key, model)
    body = {"contents": [{"parts": [{"text": f"{style}:\n\n{text}"}]}],
            "generationConfig": {"responseModalities": ["AUDIO"],
                                 "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}}}
    last = None
    for attempt in range(4):
        try:
            res = call(f"{API}/models/{model}:generateContent", key, body)
            part = res["candidates"][0]["content"]["parts"][0]["inlineData"]
            pcm = base64.b64decode(part["data"])
            rate = 24000
            mt = part.get("mimeType", "")
            if "rate=" in mt:
                rate = int(mt.split("rate=")[1].split(";")[0])
            with wave.open(out, "wb") as w:
                w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes(pcm)
            print(json.dumps({"model": model, "voice": voice, "seconds": round(len(pcm) / 2 / rate, 2), "out": out}))
            return
        except urllib.error.HTTPError as e:
            last = f"HTTP {e.code}: {e.read()[:400]!r}"
            if e.code == 400 and voice != FALLBACK_VOICE and "voice" in last.lower():
                print(f"voice {voice} rejected, falling back to {FALLBACK_VOICE}", file=sys.stderr)
                voice = FALLBACK_VOICE
                body["generationConfig"]["speechConfig"]["voiceConfig"]["prebuiltVoiceConfig"]["voiceName"] = voice
                continue
            if e.code in (400, 401, 403):
                break
        except Exception as e:
            last = repr(e)
        time.sleep(5 * (attempt + 1))
    sys.exit(f"TTS failed ({model}): {last}")


if __name__ == "__main__":
    main()
