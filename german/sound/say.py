"""Records the lines in lines.json that have no recording yet, each in its person's voice: python german/sound/say.py <person> out/ [another list, the folder where its recordings are, and the folder with the first recording of each voice]
all: everybody in the list, one after the other.
The voices are made from descriptions in words (german/phases/2.5). Runs in GitHub Actions. A speech recogniser writes down what it hears, another one the sounds,
and the take that is clearest stays. Writes out/<person>.json: what was heard, for the list that a person should listen to."""
import difflib, json, pathlib, re, subprocess, sys, time
import numpy, torch
from faster_whisper import WhisperModel
from qwen_tts import Qwen3TTSModel
from transformers import AutoFeatureExtractor, AutoModelForCTC
from huggingface_hub import hf_hub_download
who, out = sys.argv[1], pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
here = pathlib.Path("german/sound"); lists = pathlib.Path(sys.argv[3]) if len(sys.argv) > 3 else here / "lines.json"; made = pathlib.Path(sys.argv[4] if len(sys.argv) > 4 else "docs/german/next/sound")
people = pathlib.Path(sys.argv[5]) if len(sys.argv) > 5 else here / "people"
todo = [x for x in json.loads(lists.read_text("utf8")) if who in (x["who"], "all") and not (made / f"{x['file']}.mp3").exists()]
print(who, len(todo), "lines", flush=True)
if not todo: sys.exit()
NUMBERS = {"2": "zwei", "12": "zwölf", "17": "siebzehn", "20": "zwanzig"}
plain = lambda s: re.sub(r" +", " ", re.sub(r"[^a-zäöüß ]", "", re.sub(r"\d+", lambda n: NUMBERS.get(n[0], ""), s.lower().replace("-", " ")))).strip()
def load(f, rate=16000): return numpy.frombuffer(subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(f), "-ac", "1", "-ar", str(rate), "-f", "f32le", "-"], check=True, capture_output=True).stdout, numpy.float32)
def keep(f, rate, sound):
    """The same loudness for everybody, and no silence at the ends"""
    sound = numpy.asarray(sound, numpy.float32); on = numpy.flatnonzero(numpy.abs(sound) > .012); sound = sound[max(0, on[0] - rate // 25):on[-1] + rate // 12] if len(on) else sound
    loud = sound[numpy.abs(sound) > .02]; gain = min(.13 / max(float(numpy.sqrt((loud ** 2).mean())) if len(loud) else 0, 1e-4), .85 / max(float(numpy.abs(sound).max()), 1e-4)); edge = numpy.zeros(int(rate * .05), numpy.float32)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-", "-ar", "24000", "-b:a", "48k", str(f)], input=numpy.concatenate([edge, sound * gain, edge]).tobytes(), check=True)
ears = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8")
IPA = "facebook/wav2vec2-lv-60-espeak-cv-ft"
ipa, ipain, sounds = AutoModelForCTC.from_pretrained(IPA), AutoFeatureExtractor.from_pretrained(IPA), {v: k for k, v in json.load(open(hf_hub_download(IPA, "vocab.json"), encoding="utf8")).items()}
@torch.no_grad()
def phones(x):
    ids = ipa(ipain(x, sampling_rate=16000, return_tensors="pt").input_values).logits[0].argmax(-1).tolist()
    return "".join(sounds[i] for n, i in enumerate(ids) if (n == 0 or i != ids[n - 1]) and not sounds[i].startswith("<"))
bare = lambda s: re.sub(r"[ˈˌː\s_.,‿|\-]", "", re.sub(r"\(.*?\)", "", s))
def should(t): return subprocess.run(["espeak-ng", "-q", "-v", "de", "--ipa", t], capture_output=True, text=True, encoding="utf8").stdout.strip().replace("\n", " ")
def pitches(x):
    ps = []
    for i in range(0, len(x) - 1024, 512):
        w = x[i:i + 1024]
        if numpy.sqrt((w ** 2).mean()) < .03: continue
        a = numpy.correlate(w, w, "full")[1023:]; lo, hi = 16000 // 450, 16000 // 65; k = lo + int(a[lo:hi].argmax())
        if a[k] > .5 * a[0]: ps.append(16000 / k)
    return ps
def pitch(x): ps = pitches(x); return float(numpy.median(ps)) if ps else 0
END = {"k": "kɡɣ", "t": "td", "n": "nm", "m": "mn", "s": "sz", "ç": "çʃxj", "x": "xçhʁ", "p": "pb", "l": "l", "ʃ": "ʃs", "f": "fv", "ŋ": "ŋnɡ"}
# The sounds a German ear would miss first. Each with what the recogniser writes when it's right
HARD = {"yː": "y", "ʏ": "yʏ", "øː": "ø", "œ": "œø", "ç": "çʃ", "x": "xç", "ɔø": "ɔo", "aɪ": "a", "ts": "t"}
def level(x): return float(numpy.sqrt((x ** 2).mean())) if len(x) else 0
def faults(de, raw, rate, a, ph, want):
    """What the speech recogniser forgives: an ending that is cut off, a yes or no question that goes down, a hard sound that isn't there"""
    f = []; raw = numpy.asarray(raw, numpy.float32); b, w = bare(ph), bare(want)
    if level(raw[-rate // 25:]) > .35 * level(raw[numpy.abs(raw) > .02]): f.append("stops while it's still loud")
    if w and w[-1] in END and (not b or b[-1] not in END[w[-1]]): f.append(f"no {w[-1]} at the end")
    if de.endswith("?") and re.match(r"(Bist|Und|Ein|Hast|Kommst|Ist)\b", re.split(r"(?<=[.!?]) ", de)[-1]):
        ps = pitches(a[-int(16000 * 1.1):]); n = len(ps)
        if n > 9 and numpy.median(ps[-max(3, n // 5):]) < 1.04 * numpy.median(ps[n // 4:-n // 4]): f.append("doesn't go up at the end")
    for k, ok in HARD.items():
        if k in want.replace("ˈ", "").replace("ˌ", "") and not any(c in ph for c in ok): f.append(f"no {k}")
    return f
m = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-Base", device_map="cpu", dtype=torch.bfloat16)
texts = json.loads((people / "people.json").read_text("utf8"))
for person in sorted({x["who"] for x in todo}):
    ref = next(f for f in (people / f"{person}.flac", people / f"{person}.mp3") if f.exists()); mid = pitch(load(ref)); heard = {}
    torch.manual_seed(7); prompt = m.create_voice_clone_prompt(ref_audio=(load(ref, 24000), 24000), ref_text=texts[person])
    for x in [x for x in todo if x["who"] == person]:
        t0, best, want = time.time(), None, should(x["de"])
        for seed in range(1, 9 if len(x["de"].split()) < 3 else 7):
            torch.manual_seed(seed * 101)
            try: w, rate = m.generate_voice_clone(text=x["de"] if x["de"][-1] in ".!?" else x["de"] + ".", language="German", voice_clone_prompt=prompt, max_new_tokens=160)
            except Exception as e: print("!!", x["de"], repr(e)[:200], flush=True); continue
            f = out / "take.mp3"; keep(f, rate, w[0]); a = load(f); got = " ".join(s.text for s in ears.transcribe(a, language="de", beam_size=5)[0]).strip(); ph = phones(a)
            right = difflib.SequenceMatcher(None, plain(got), plain(x["de"])).ratio(); like = difflib.SequenceMatcher(None, bare(ph), bare(want)).ratio(); hz = pitch(a); off = abs(hz - mid) / mid if mid and hz else .5; slow = len(a) / 16000 / max(1, len(plain(x["de"]))); bad = faults(x["de"], w[0], rate, a, ph, want)
            # Heard right counts most, then no faults, then the sounds, then sounding like the same person. Far too long means it went on talking
            score = right * 3 + like - min(off, 1) * .5 - .4 * len(bad) - (1 if slow > .35 else 0)
            if best is None or score > best[0]: best = (score, seed, right, like, got, ph, round(hz), round(len(a) / 16000, 2), bad); f.replace(out / f"{x['file']}.mp3")
            if right == 1 and not bad and like > .75 and off < .25: break
        if not best: continue
        heard[x["file"]] = {"de": x["de"], "heard": best[4], "right": round(best[2], 2), "faults": best[8], "sounds": best[5], "should": want, "like": round(best[3], 2), "pitch": best[6], "seconds": best[7], "take": best[1]}
        print("ok" if best[2] == 1 and not best[8] else "??", x["de"], "|", best[4], "|", ", ".join(best[8]), "|", best[5], "|", want, "|", round(best[3], 2), best[6], "Hz,", best[7], "s, take", best[1], "|", round(time.time() - t0), "s to make", flush=True)
        (out / f"{person}.json").write_text(json.dumps({"pitch": round(mid), "lines": heard}, ensure_ascii=False, indent=1), encoding="utf8")
(out / "take.mp3").unlink(missing_ok=True)
