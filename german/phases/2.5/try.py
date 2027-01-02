"""Says the same ten lines in every voice we may use, and lets a speech recogniser write down what it hears. Runs in GitHub Actions: python try.py <which> out/
Every voice comes from a model whose licence allows it: see voices.md. None copies a real person on purpose: those of Qwen are made from a description in words."""
import difflib, json, pathlib, re, subprocess, sys, wave
import numpy
LINES = ["Hallo!", "Guten Tag.", "Komm rein!", "Danke.", "Wie bitte?", "Ich bin Renate. Und du?", "Bist du neu?", "Nein, ich bin Mila.", "Ja, du bist Paul.", "Guten Tag, ich bin neu. Und Sie?"]
OWN = {
    "renate": ["Nächster Halt: Küche. Bitte alle aussteigen!", "Ich sage nichts. Ich sage nur: Nimm eine Jacke mit.", "Setz dich. Iss."],
    "puetz": ["Guten Tag. Nummer siebzehn? Nein. Nein, nein, nein.", "Sehen Sie die Farbe? Das ist kein Orange. Das ist Gold.", "Ich bin nicht böse. Ich bin enttäuscht. Das dauert länger."],
    "kemal": ["Genau genommen darfst du das nicht. Aber ich habe meine Brille nicht auf.", "Vielleicht. Also nein. Also vielleicht.", "Das sind genau zwanzig Stühle. Ungefähr."],
    "mila": ["Warum redest du so langsam? Bist du müde?", "Was ist in dem Glas? Machen wir es auf? Nur ein bisschen?", "Das ist falsch. Aber es klingt schön."],
    "paul": ["Guten Tag. Ich bin Paul!", "Äh, ich habe ein Paket. Nein, warte, ich habe zwei.", "Die Nummer neunzehn gibt es gar nicht, oder?"],
    "nowak": ["Das stimmt leider nicht. Es waren zwölf.", "Ich habe das aufgeschrieben. Mit dem Datum.", "Guten Morgen. Sie haben etwas verloren."],
    "course": ["Die Tür ist schon zu. Das Tor ist schön.", "Ich möchte zwei Brötchen, bitte.", "Der Hund, die Hunde. Die Straße, die Straßen."],
}
# Who it could be for, how high they should speak (Hz, the middle), and how they should sound. Three tries each, and the one that is nearest and clearest goes on
DESIGN = {
    "renate-c": ("renate", 165, "An old German woman, seventy-five years old, native speaker of standard German. Very low pitched, gravelly, husky contralto voice of a lifelong smoker, dry and matter-of-fact. Short clear sentences, no smile, kind underneath."),
    "renate-d": ("renate", 175, "Elderly female voice, over seventy, deep and raspy with a slight tremble of age, stern tram conductor, brisk, dry humour, native German."),
    "puetz-a": ("puetz", 95, "A German man of sixty-three, native speaker of standard German. Broad, deep, resonant bass-baritone. Solemn and self-important, like the chairman of a small club giving a speech. Slow and very clear."),
    "puetz-b": ("puetz", 105, "A portly older German man, native German speaker, full chesty voice, pompous and proud, rounded vowels, measured pace."),
    "kemal-c": ("kemal", 135, "A man in his mid-thirties, native German speaker, gentle light baritone, thoughtful and a little worried, hesitant at the ends of sentences, natural everyday speech, close to the microphone."),
    "mila-c": ("mila", 310, "A cheeky eight-year-old girl, native German speaker, bright clear child's voice, lively and very sure of herself, natural everyday speech."),
    "paul-a": ("paul", 150, "A German boy of nineteen, native German speaker, young light male voice, friendly, shy and slightly out of breath, natural everyday speech."),
    "paul-b": ("paul", 145, "A young man of twenty, native speaker of standard German, boyish tenor, polite, a bit nervous and hurried, as if he had just run up the stairs."),
    "nowak-a": ("nowak", 200, "A German woman of fifty-eight, native speaker of standard German, librarian. Quiet, precise, cool and soft-spoken, mid pitch, every consonant exact, no hurry."),
    "nowak-b": ("nowak", 195, "A reserved middle-aged German woman, native German speaker, thin clear voice, very correct and formal, calm."),
    "course-c": ("course", 195, "A German woman of forty, native speaker of standard German, radio presenter. Warm, neutral alto, very clear pronunciation, calm pace, for learners."),
}
which, out = sys.argv[1], pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)

def piper():
    from piper import PiperVoice, SynthesisConfig
    from piper.download_voices import download_voice
    def say(name, text, **how):
        with wave.open("x.wav", "wb") as f: VOICE[name].synthesize_wav(text, f, syn_config=SynthesisConfig(**how))
        with wave.open("x.wav") as f: return f.getframerate(), numpy.frombuffer(f.readframes(f.getnframes()), numpy.int16).astype(numpy.float32) / 32768
    VOICE = {}
    for v in ["de_DE-thorsten-medium", "de_DE-thorsten-high", "de_DE-kerstin-low", "de_DE-mls-medium"]:
        try: download_voice(v, pathlib.Path(".")); VOICE[v] = PiperVoice.load(v + ".onnx")
        except Exception as e: print("no", v, repr(e)[:200])
    for v in VOICE:
        # mls has 236 speakers: try every eleventh
        for s in (range(0, 236, 23) if "mls" in v else [None]):
            who = {"course": OWN["course"]}
            yield f"{v.split('-', 1)[1]}{'' if s is None else f'-{s}'}", "course", lambda t, v=v, s=s: say(v, t, length_scale=1.1, **({} if s is None else {"speaker_id": s}))

def qwen(person):
    import gc, torch
    from qwen_tts import Qwen3TTSModel
    mine = {k: v for k, v in DESIGN.items() if v[0] == person}; text = " ".join(OWN[person][:2]); seeds = {}
    m = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign", device_map="cpu", dtype=torch.bfloat16)
    for k, (_, want, how) in mine.items():
        tries = []
        for seed in range(1, 4):
            torch.manual_seed(seed); w, sr = m.generate_voice_design(text=text, language="German", instruct=how, max_new_tokens=300); f = keep(k, f"seed{seed}", sr, w[0]); ps = pitch(f)
            mid, h = float(numpy.median(ps)) if ps else 0, hears(f, text); tries.append((abs(mid - want) / want + (1 - h) * 3, seed, mid, h, w[0], sr)); print("designed", k, seed, round(mid), "Hz, heard", round(h, 2), round(len(w[0]) / sr, 1), "s", flush=True)
        best = min(tries, key=lambda x: x[0]); seeds[k] = (best[4], best[5]); print("chosen", k, best[1], flush=True)
    del m; gc.collect()
    m = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-Base", device_map="cpu", dtype=torch.bfloat16)
    for k, seed in seeds.items():
        torch.manual_seed(7); p = m.create_voice_clone_prompt(ref_audio=seed, ref_text=text)
        def say(t, p=p):
            w, sr = m.generate_voice_clone(text=t, language="German", voice_clone_prompt=p, max_new_tokens=200); return sr, w[0]
        yield k, person, say

def keep(voice, n, rate, sound):
    sound = numpy.asarray(sound, numpy.float32); loud = sound[numpy.abs(sound) > .02]
    gain = min(.13 / max(float(numpy.sqrt((loud ** 2).mean())) if len(loud) else 0, 1e-4), .85 / max(float(numpy.abs(sound).max()), 1e-4)); edge = numpy.zeros(int(rate * .06), numpy.float32); sound = numpy.concatenate([edge, sound * gain, edge])
    f = out / f"{voice}-{n}.mp3"; subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-", "-ar", "24000", "-b:a", "56k", str(f)], input=sound.tobytes(), check=True); return f
plain = lambda s: re.sub(r" +", " ", re.sub(r"[^a-z0-9äöüß ]", "", s.lower().replace("-", " "))).strip().replace("17", "siebzehn").replace("20", "zwanzig").replace("2 ", "zwei ")
from faster_whisper import WhisperModel
def load(f): return numpy.frombuffer(subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(f), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], check=True, capture_output=True).stdout, numpy.float32)
ears = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8")
def pitch(f):
    x = load(f); ps = []
    for i in range(0, len(x) - 1024, 512):
        w = x[i:i + 1024]
        if numpy.sqrt((w ** 2).mean()) < .03: continue
        a = numpy.correlate(w, w, "full")[1023:]; lo, hi = 16000 // 450, 16000 // 65; k = lo + int(a[lo:hi].argmax())
        if a[k] > .5 * a[0]: ps.append(16000 / k)
    return ps
def hears(f, text): got = " ".join(s.text for s in ears.transcribe(load(f), language="de", beam_size=5)[0]); return difflib.SequenceMatcher(None, plain(got), plain(text)).ratio()
# Which sounds somebody hears who doesn't know the words, and how much two voices are alike (only to compare, nothing of it goes into the app)
import torch
from huggingface_hub import hf_hub_download
from transformers import AutoFeatureExtractor, AutoModelForAudioXVector, AutoModelForCTC
IPA, WHO = "facebook/wav2vec2-lv-60-espeak-cv-ft", "microsoft/wavlm-base-plus-sv"
ipa, ipain, sounds = AutoModelForCTC.from_pretrained(IPA), AutoFeatureExtractor.from_pretrained(IPA), {v: k for k, v in json.load(open(hf_hub_download(IPA, "vocab.json"), encoding="utf8")).items()}
who, whoin = AutoModelForAudioXVector.from_pretrained(WHO), AutoFeatureExtractor.from_pretrained(WHO)
@torch.no_grad()
def phones(x):
    ids = ipa(ipain(x, sampling_rate=16000, return_tensors="pt").input_values).logits[0].argmax(-1).tolist(); said = [i for n, i in enumerate(ids) if n == 0 or i != ids[n - 1]]
    return " ".join(sounds[i] for i in said if not sounds[i].startswith("<"))
@torch.no_grad()
def voiceprint(x): e = who(**whoin(x, sampling_rate=16000, return_tensors="pt")).embeddings[0]; return [round(float(v), 4) for v in torch.nn.functional.normalize(e, dim=0)]
result = {}
# "compare": how alike are the voices on the listening page, and what does somebody hear who doesn't know the words
if which == "compare":
    every, look = {}, pathlib.Path("docs/german/next/voices")
    for v in sorted({f.stem[:-2] for f in look.glob("*.mp3")}):
        fs = sorted(look.glob(v + "-*.mp3")); ps = [p for f in fs for p in pitch(f)]; every[v] = voiceprint(numpy.concatenate([load(f) for f in fs]))
        result[v] = {"pitch": round(float(numpy.median(ps))), "sounds": [phones(load(f)) for f in fs], "heard": [" ".join(s.text for s in ears.transcribe(load(f), language="de", beam_size=5)[0]).strip() for f in fs]}
    for v in every: result[v]["like"] = {w: round(float(numpy.dot(every[v], every[w])), 2) for w in every if w != v}
    (out / "compare.json").write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding="utf8"); sys.exit()
for voice, person, say in (piper() if which == "piper" else qwen(which)):
    import time; t0 = time.time(); right, heard, ps, size, secs, ear, prints = 0, {}, [], 0, 0, {}, []
    for n, t in enumerate(LINES + OWN[person]):
        best = None
        for _ in range(2 if which not in ("piper",) else 1):
            try: rate, sound = say(t)
            except Exception as e: print("!!", voice, t, repr(e)[:300], flush=True); continue
            f = keep(voice, n, rate, sound); got = " ".join(s.text for s in ears.transcribe(load(f), language="de", beam_size=5)[0]).strip(); like = difflib.SequenceMatcher(None, plain(got), plain(t)).ratio()
            if best is None or like > best[0]: best = (like, got, rate, sound)
            if like == 1: break
        if not best: continue
        f = keep(voice, n, *best[2:]); ps += pitch(f); x = load(f); ear[t] = phones(x); prints += [voiceprint(x)] if len(x) > 20000 else []; size += f.stat().st_size; secs += len(best[3]) / best[2]
        if best[0] == 1: right += n < 10
        else: heard[t] = best[1]
    result[voice] = {"for": person, "right": right, "of": 10, "heard": heard, "pitch": round(float(numpy.median(ps))) if ps else 0, "low": round(float(numpy.percentile(ps, 10))) if ps else 0, "high": round(float(numpy.percentile(ps, 90))) if ps else 0, "seconds": round(secs, 1), "bytes": size, "took": round(time.time() - t0), "sounds": ear, "voice": prints}
    print(voice, {k: v for k, v in result[voice].items() if k not in ('sounds', 'voice')}, flush=True); (out / f"{which}.json").write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding="utf8")
