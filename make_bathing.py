"""Makes docs/live/bathing.json, the list of Swedish bathing places that Live shows on its map, from Havs- och vattenmyndigheten's open data.
Run it before each summer: python make_bathing.py"""
import datetime, json, re, urllib.request
from pathlib import Path

URL = "https://gw.havochvatten.se/external-public/bathing-waters/v2/bathing-waters"
found = json.load(urllib.request.urlopen(URL, timeout=60))["watersAndAdvisories"]
places = []
for x in found:
    water, point = x["bathingWater"], x["bathingWater"].get("samplingPointPosition") or {}
    try: lat, lon = float(point["latitude"]), float(point["longitude"])
    except (KeyError, TypeError, ValueError): continue
    if 54 < lat < 70 and 9 < lon < 26 and re.fullmatch(r"SE\w+", water["id"]): places.append([water["id"], water["name"].strip(), round(lon * 1000), round(lat * 1000)])
places.sort()
assert len(places) > 2000, len(places)
rows = ",\n".join(json.dumps(p, ensure_ascii=False, separators=(",", ":")) for p in places)
to = Path(__file__).parent / "docs/live/bathing.json"
to.write_text(f'{{"source":"Havs- och vattenmyndigheten","date":"{datetime.date.today()}","places":[\n{rows}\n]}}\n', encoding="utf8", newline="\n")
print(len(places), "places,", to.stat().st_size // 1024, "kB")
