"""Says everything in list.json with Piper's German voice "thorsten-medium" (recordings: CC0) and lets a speech recogniser
write down what it hears, so a clearly broken file is noticed. python make.py list.json out/"""
import json, pathlib, re, subprocess, sys, wave
import numpy
from piper import PiperVoice, SynthesisConfig
from faster_whisper import WhisperModel

items, out = [i for i in json.load(open(sys.argv[1], encoding="utf8")) if not i.get("quiet")], pathlib.Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
voice = PiperVoice.load("de_DE-thorsten-medium.onnx")
# A little slower than normal speech, and steadier.
how = SynthesisConfig(length_scale=1.18, noise_scale=0.5, noise_w_scale=0.6)
ears = WhisperModel("small", device="cpu", compute_type="int8")
plain = lambda s: re.sub(r"[^a-zäöüß ]", "", s.lower().replace("-", " ")).strip()
heard = {}
for it in items:
    text = it["text"] if re.search(r"[.!?]$", it["text"]) else it["text"] + "."
    with wave.open("x.wav", "wb") as f:
        voice.synthesize_wav(text, f, syn_config=how)
    mp3 = out / f"{it['name']}.mp3"
    trim = "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "x.wav", "-af", f"{trim},adelay=60,apad=pad_dur=0.12,loudnorm=I=-17:TP=-2", "-ac", "1", "-ar", "24000", "-b:a", "48k", str(mp3)], check=True)
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(mp3), "-f", "s16le", "-ac", "1", "-ar", "16000", "-"], check=True, capture_output=True).stdout
    sound = numpy.frombuffer(raw, numpy.int16).astype(numpy.float32) / 32768
    got = " ".join(s.text for s in ears.transcribe(sound, language="de", beam_size=5)[0]).strip()
    if plain(got) != plain(it["text"]):
        heard[it["text"]] = got
json.dump({"voice": "de_DE-thorsten-medium", "count": len(items), "heardDifferently": heard}, open("heard.json", "w", encoding="utf8"), ensure_ascii=False, indent=1)
print(len(items), "made,", len(heard), "heard differently")
