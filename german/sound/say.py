"""Records the lines in lines.json that have no recording yet, each in its person's voice: python german/sound/say.py <person> out/
The voices are made from descriptions in words (german/phases/2.5). Runs in GitHub Actions. A speech recogniser writes down what it hears, another one the sounds,
and the take that is clearest stays. Writes out/<person>.json: what was heard, for the list that a person should listen to."""
import difflib, json, pathlib, re, subprocess, sys, time
import numpy, torch
from faster_whisper import WhisperModel
from qwen_tts import Qwen3TTSModel
from transformers import AutoFeatureExtractor, AutoModelForCTC
from huggingface_hub import hf_hub_download
who, out = sys.argv[1], pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
here, made = pathlib.Path("german/sound"), pathlib.Path("docs/german/next/sound")
todo = [x for x in json.loads((here / "lines.json").read_text("utf8")) if x["who"] == who and not (made / f"{x['file']}.mp3").exists()]
print(who, len(todo), "lines", flush=True)
if not todo: sys.exit()
plain = lambda s: re.sub(r" +", " ", re.sub(r"[^a-zäöüß ]", "", s.lower().replace("-", " "))).strip()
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
def pitch(x):
    ps = []
    for i in range(0, len(x) - 1024, 512):
        w = x[i:i + 1024]
        if numpy.sqrt((w ** 2).mean()) < .03: continue
        a = numpy.correlate(w, w, "full")[1023:]; lo, hi = 16000 // 450, 16000 // 65; k = lo + int(a[lo:hi].argmax())
        if a[k] > .5 * a[0]: ps.append(16000 / k)
    return float(numpy.median(ps)) if ps else 0
ref = here / "people" / f"{who}.mp3"; voice = load(ref); mid = pitch(voice)
m = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-Base", device_map="cpu", dtype=torch.bfloat16)
torch.manual_seed(7); prompt = m.create_voice_clone_prompt(ref_audio=(load(ref, 24000), 24000), ref_text=json.loads((here / "people" / "people.json").read_text("utf8"))[who])
heard = {}
for x in todo:
    t0, best, want, short = time.time(), None, should(x["de"]), len(x["de"].split()) < 3
    for seed in range(1, 7 if short else 5):
        torch.manual_seed(seed * 101)
        try: w, rate = m.generate_voice_clone(text=x["de"] if x["de"][-1] in ".!?" else x["de"] + ".", language="German", voice_clone_prompt=prompt, max_new_tokens=160)
        except Exception as e: print("!!", x["de"], repr(e)[:200], flush=True); continue
        f = out / f"take-{who}.mp3"; keep(f, rate, w[0]); a = load(f); got = " ".join(s.text for s in ears.transcribe(a, language="de", beam_size=5)[0]).strip(); ph = phones(a)
        right = difflib.SequenceMatcher(None, plain(got), plain(x["de"])).ratio(); like = difflib.SequenceMatcher(None, bare(ph), bare(want)).ratio(); hz = pitch(a); off = abs(hz - mid) / mid if mid and hz else .5; slow = len(a) / 16000 / max(1, len(plain(x["de"])))
        # Heard right counts most, then the sounds, then sounding like the same person. Far too long means it went on talking
        score = right * 3 + like - min(off, 1) * .5 - (1 if slow > .35 else 0)
        if best is None or score > best[0]: best = (score, seed, right, like, got, ph, round(hz), round(len(a) / 16000, 2)); f.replace(out / f"{x['file']}.mp3")
        if right == 1 and like > .85 and off < .2: break
    if not best: continue
    heard[x["file"]] = {"de": x["de"], "heard": best[4], "right": round(best[2], 2), "sounds": best[5], "should": want, "like": round(best[3], 2), "pitch": best[6], "seconds": best[7], "take": best[1]}
    print("ok" if best[2] == 1 else "??", x["de"], "|", best[4], "|", best[5], "|", want, "|", round(best[3], 2), best[6], "Hz,", best[7], "s,", round(time.time() - t0), "s to make", flush=True)
    (out / f"{who}.json").write_text(json.dumps({"pitch": round(mid), "lines": heard}, ensure_ascii=False, indent=1), encoding="utf8")
(out / f"take-{who}.mp3").unlink(missing_ok=True)
