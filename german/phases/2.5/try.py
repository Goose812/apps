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
    "course": ["Die Tür ist schon zu. Das Tor ist schön.", "Ich möchte zwei Brötchen, bitte.", "Der Hund, die Hunde. Die Straße, die Straßen."],
}
# Who it could be for, and how they should sound. Two tries each
DESIGN = {
    "renate-a": ("renate", "A German woman of seventy-one, native speaker of standard German. Low, dry, slightly rough voice with a hard edge, like somebody who announced tram stops for thirty years. Clear, short, unhurried. Kind underneath, never sweet."),
    "renate-b": ("renate", "An elderly German woman, native German speaker, deep smoky alto, brisk and matter-of-fact, crisp consonants, no smile in the voice but warm."),
    "puetz-a": ("puetz", "A German man of sixty-three, native speaker of standard German. Broad, deep, resonant bass-baritone. Solemn and self-important, like the chairman of a small club giving a speech. Slow and very clear."),
    "puetz-b": ("puetz", "A portly older German man, native German speaker, full chesty voice, pompous and proud, rounded vowels, measured pace."),
    "kemal-a": ("kemal", "A German man of thirty-six, native speaker of standard German. Medium-high light tenor, soft, careful and a little worried, friendly, speaks precisely."),
    "kemal-b": ("kemal", "A man in his mid-thirties, native German speaker, gentle slightly hoarse voice, thoughtful, hesitant at the ends of sentences, natural everyday speech."),
    "mila-a": ("mila", "A German girl of eight, native German speaker. Bright, high, clear child's voice, curious and very sure of herself, natural everyday speech."),
    "mila-b": ("mila", "A cheeky nine-year-old girl, native German speaker, slightly husky child's voice, lively, clear pronunciation."),
    "course-a": ("course", "A German woman of forty, native speaker of standard German, radio presenter. Warm, neutral, very clear pronunciation, calm pace, for learners."),
    "course-b": ("course", "A German man of forty-five, native speaker of standard German, audiobook narrator. Calm, neutral, very clear pronunciation, for learners."),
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
        for s in (range(0, 236, 11) if "mls" in v else [None]):
            who = {"course": OWN["course"]}
            yield f"{v.split('-', 1)[1]}{'' if s is None else f'-{s}'}", "course", lambda t, v=v, s=s: say(v, t, length_scale=1.1, **({} if s is None else {"speaker_id": s}))

def parler():
    import torch
    from parler_tts import ParlerTTSForConditionalGeneration
    from transformers import AutoTokenizer
    name = "parler-tts/parler-tts-mini-multilingual-v1.1"; m = ParlerTTSForConditionalGeneration.from_pretrained(name); t1 = AutoTokenizer.from_pretrained(name); t2 = AutoTokenizer.from_pretrained(m.config.text_encoder._name_or_path)
    for n in ["Nicole", "Christopher", "Megan", "Michelle"]:
        d = t2(f"{n}'s voice is calm and very clear, at a slightly slow pace, with no background noise.", return_tensors="pt")
        def say(t, d=d):
            p = t1(t, return_tensors="pt"); torch.manual_seed(7)
            a = m.generate(input_ids=d.input_ids, attention_mask=d.attention_mask, prompt_input_ids=p.input_ids, prompt_attention_mask=p.attention_mask)
            return m.config.sampling_rate, a.cpu().numpy().squeeze().astype(numpy.float32)
        yield f"parler-{n.lower()}", "course", say

def qwen(person):
    import gc, torch
    from qwen_tts import Qwen3TTSModel
    torch.manual_seed(7); mine = {k: v for k, v in DESIGN.items() if v[0] == person}; text = " ".join(OWN[person][:2]); seeds = {}
    m = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign", device_map="cpu", dtype=torch.bfloat16)
    for k, (_, how) in mine.items(): w, sr = m.generate_voice_design(text=text, language="German", instruct=how, max_new_tokens=400); seeds[k] = (w[0], sr); print("designed", k, len(w[0]) / sr, flush=True)
    del m; gc.collect()
    m = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-Base", device_map="cpu", dtype=torch.bfloat16)
    for k, seed in seeds.items():
        keep(k, "seed", *seed[::-1]); p = m.create_voice_clone_prompt(ref_audio=seed, ref_text=text)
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
result = {}
for voice, person, say in (piper() if which == "piper" else parler() if which == "parler" else qwen(which)):
    import time; t0 = time.time(); right, heard, ps, size, secs = 0, {}, [], 0, 0
    for n, t in enumerate(LINES + OWN[person]):
        best = None
        for _ in range(2 if which not in ("piper",) else 1):
            try: rate, sound = say(t)
            except Exception as e: print("!!", voice, t, repr(e)[:300], flush=True); continue
            f = keep(voice, n, rate, sound); got = " ".join(s.text for s in ears.transcribe(load(f), language="de", beam_size=5)[0]).strip(); like = difflib.SequenceMatcher(None, plain(got), plain(t)).ratio()
            if best is None or like > best[0]: best = (like, got, rate, sound)
            if like == 1: break
        if not best: continue
        f = keep(voice, n, *best[2:]); ps += pitch(f); size += f.stat().st_size; secs += len(best[3]) / best[2]
        if best[0] == 1: right += n < 10
        else: heard[t] = best[1]
    result[voice] = {"for": person, "right": right, "of": 10, "heard": heard, "pitch": round(float(numpy.median(ps))) if ps else 0, "low": round(float(numpy.percentile(ps, 10))) if ps else 0, "high": round(float(numpy.percentile(ps, 90))) if ps else 0, "seconds": round(secs, 1), "bytes": size, "took": round(time.time() - t0)}
    print(voice, json.dumps(result[voice], ensure_ascii=False), flush=True); (out / f"{which}.json").write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding="utf8")
