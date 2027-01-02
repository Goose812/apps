"""Puts every line in lines.json through LanguageTool, which runs beside it: python3 german/sound/language.py"""
import json, pathlib, urllib.parse, urllib.request
bad = 0
for x in json.loads(pathlib.Path("german/sound/lines.json").read_text("utf8")):
    t = x["de"]
    for m in json.load(urllib.request.urlopen("http://localhost:8081/v2/check", urllib.parse.urlencode({"language": "de-DE", "text": t}).encode()))["matches"]:
        if m["rule"]["id"] in ("UPPERCASE_SENTENCE_START",): continue
        bad += 1; print(f"{t} | {m['rule']['id']} | {m['message']} | {', '.join(r['value'] for r in m['replacements'][:3])}")
print(bad, "things to look at")
