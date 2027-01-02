"""Is it the voice, my trimming, or the recogniser? Says the same texts in several ways and lets a better recogniser write down each."""
import json, re, subprocess, wave
import numpy
from piper import PiperVoice, SynthesisConfig
from faster_whisper import WhisperModel
texts = ["Morgen trinke ich Tee.", "Bist du müde?", "Wo wohnst du?", "Ich komme aus Schweden.", "das", "gut", "zehn", "das Buch", "ich", "du", "essen", "kommen", "wohnen", "er", "wie", "wo", "aus", "Schweden", "müde", "die Sonne", "groß", "besser", "die Nuss", "weiß", "der Tag", "dick", "dünn", "das Ding", "das Silber", "das Haus", "die Milch", "der Hund", "Heute Abend trinke ich Bier.", "Die Katze ist alt."]
voice = PiperVoice.load("de_DE-thorsten-medium.onnx"); ears = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8")
plain = lambda s: re.sub(r"[^a-zäöüß ]", "", s.lower().replace("-", " ")).strip()
trim = "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,"
slow, norm = SynthesisConfig(length_scale=1.18, noise_scale=0.5, noise_w_scale=0.6), SynthesisConfig()
ways = {"now": (slow, trim + "adelay=60,apad=pad_dur=0.12,loudnorm=I=-17:TP=-2"), "no filter": (slow, "anull"), "default speed": (norm, "anull"), "slower": (SynthesisConfig(length_scale=1.35), "anull"), "padded": (slow, "adelay=500,apad=pad_dur=0.5")}
result = {t: {} for t in texts}
for name, (how, filt) in ways.items():
    good = 0
    for t in texts:
        with wave.open("x.wav", "wb") as f: voice.synthesize_wav(t if t[-1] in ".?!" else t + ".", f, syn_config=how)
        raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", "x.wav", "-af", filt, "-f", "s16le", "-ac", "1", "-ar", "16000", "-"], check=True, capture_output=True).stdout
        got = " ".join(s.text for s in ears.transcribe(numpy.frombuffer(raw, numpy.int16).astype(numpy.float32) / 32768, language="de", beam_size=5)[0]).strip()
        result[t][name] = got; good += plain(got) == plain(t)
    print(f"{name}: {good} of {len(texts)}", flush=True)
for t, r in result.items(): print(t, "|", " | ".join(f"{k}: {v}" for k, v in r.items()))
