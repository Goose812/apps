"""Says everything in list.json with Piper's German voice "thorsten-medium" (recordings: CC0). A speech recogniser writes down what it hears:
if that isn't the text, the voice tries again, and the clearest take is kept. python make.py list.json out/
Don't cut the silence off or level the volume with ffmpeg's loudnorm: on short words both damage the first sound (compared 2027-01-02)."""
import difflib, json, pathlib, re, subprocess, sys, wave
import numpy
from piper import PiperVoice, SynthesisConfig
from faster_whisper import WhisperModel

items, out = [i for i in json.load(open(sys.argv[1], encoding="utf8")) if not i.get("quiet")], pathlib.Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
voice, ears = PiperVoice.load("de_DE-thorsten-medium.onnx"), WhisperModel("large-v3-turbo", device="cpu", compute_type="int8")
# A little slower than normal speech. The later takes differ in speed and liveliness.
takes = [SynthesisConfig(length_scale=s, noise_scale=n, noise_w_scale=w) for s, n, w in [(1.15, .5, .6), (1.15, .667, .8), (1.0, .667, .8), (1.3, .5, .6), (1.1, .4, .4)]]
same = {"2": "zwei", "3": "drei", "10": "zehn", "der t": "der tee"}
def plain(s):
    s = re.sub(r"[^a-z0-9äöüß ]", "", s.lower().replace("-", " ")).strip()
    return re.sub(r" +", " ", same.get(s, s))
def speak(text, how):
    with wave.open("x.wav", "wb") as f:
        voice.synthesize_wav(text if text[-1] in ".!?" else text + ".", f, syn_config=how)
    with wave.open("x.wav") as f:
        rate, sound = f.getframerate(), numpy.frombuffer(f.readframes(f.getnframes()), numpy.int16).astype(numpy.float32) / 32768
    loud = sound[numpy.abs(sound) > 0.02]
    gain = min(0.13 / max(float(numpy.sqrt((loud ** 2).mean())), 1e-4), 0.85 / max(float(numpy.abs(sound).max()), 1e-4))
    edge = numpy.zeros(int(rate * 0.06), numpy.float32)
    return rate, numpy.concatenate([edge, sound * gain, edge])
def hear(rate, sound):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-", "-f", "f32le", "-ar", "16000", "-"], input=sound.tobytes(), check=True, capture_output=True).stdout
    return " ".join(s.text for s in ears.transcribe(numpy.frombuffer(raw, numpy.float32), language="de", beam_size=5)[0]).strip()
heard, again = {}, 0
for it in items:
    best = None
    for n, how in enumerate(takes):
        rate, sound = speak(it["text"], how)
        got = hear(rate, sound)
        like = difflib.SequenceMatcher(None, plain(got), plain(it["text"])).ratio()
        if best is None or like > best[0]:
            best = (like, got, rate, sound)
        if like == 1:
            break
    again += n > 0
    like, got, rate, sound = best
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-", "-ar", "24000", "-b:a", "56k", str(out / f"{it['name']}.mp3")], input=sound.tobytes(), check=True)
    if like < 1:
        heard[it["text"]] = got
        print(it["text"], "|", got, flush=True)
json.dump({"voice": "de_DE-thorsten-medium", "count": len(items), "heardDifferently": heard}, open("heard.json", "w", encoding="utf8"), ensure_ascii=False, indent=1)
print(len(items), "made,", again, "needed more than one take,", len(heard), "still heard differently")
