"""Makes docs/live/map.json, the map Live draws itself: coastlines, borders, lakes, Swedish counties and towns.
From Natural Earth (public domain): put the geojson files named below in a folder and give it as the argument. Needs shapely.
Lines are stored as whole numbers, 1/100 degree in Europe and 1/10 for the rest of the world: the first point, then steps."""
import json, sys
from pathlib import Path
from shapely.geometry import shape, box

SRC = Path(sys.argv[1])
read = lambda name: [(f["properties"], shape(f["geometry"])) for f in json.loads((SRC / f"{name}.geojson").read_text(encoding="utf8"))["features"] if f["geometry"]]
EUROPE = box(-25, 34, 45, 72)
NORTH = box(3, 53.5, 33, 71.5)   # the part with the finest lines


def pack(line, unit):
    pts, out = [(round(x * unit), round(y * unit)) for x, y in line.coords], []
    last = None
    for p in pts:
        if p == last: continue
        out += p if last is None else (p[0] - last[0], p[1] - last[1])
        last = p
    return out if len(out) >= 4 else None


def parts(g):
    if g.is_empty: return
    if hasattr(g, "geoms"):
        for x in g.geoms: yield from parts(x)
    elif g.geom_type == "Polygon": yield g.exterior
    elif g.geom_type in ("LineString", "LinearRing"): yield g


def lines(geoms, unit=100, smallest=0.0, coarse=0.03, fine=0.008):
    out = []
    for g in geoms:
        g = g if g.is_valid else g.buffer(0)
        for region in ([None] if unit == 10 else [EUROPE]):
            for p in parts(g.intersection(region) if region else g):
                tol = coarse if unit == 10 or not p.intersects(NORTH) else fine
                b = p.bounds
                if max(b[2] - b[0], b[3] - b[1]) < smallest * (1 if tol == fine else 3): continue
                q = pack(p.simplify(tol), unit)
                if q: out.append(q)
    return out


COUNTIES = dict(AB="01", C="03", D="04", E="05", F="06", G="07", H="08", I="09", K="10", M="12", N="13", O="14", S="17", T="18", U="19", W="20", X="21", Y="22", Z="23", AC="24", BD="25")
counties = {}
for p, g in read("ne_10m_admin_1_states_provinces"):
    if p.get("iso_a2") == "SE":
        code = COUNTIES[p["iso_3166_2"].split("-")[1]]
        counties[code] = {"name": p["name"], "area": lines([g], smallest=0.12, fine=0.012)}
assert len(counties) == 21, sorted(counties)

places = []
for p, g in read("ne_10m_populated_places_simple"):
    if EUROPE.contains(g) and (p["pop_max"] > 400000 or NORTH.contains(g) and p["iso_a2"] in ("SE", "NO", "FI", "DK", "-99", "EE", "LV", "LT")):
        places.append([p["name"], round(g.x * 100), round(g.y * 100), min(9, int(p["scalerank"]))])
places.sort(key=lambda p: p[3])

out = {
    "land": lines([g for _, g in read("ne_10m_land")], smallest=0.03),
    "coast": lines([g for _, g in read("ne_10m_coastline")], smallest=0.03),
    "lakes": lines([g for p, g in read("ne_10m_lakes")], smallest=0.12),
    "borders": lines([g for _, g in read("ne_10m_admin_0_boundary_lines_land")]),
    "world": lines([g for _, g in read("ne_110m_land")], unit=10, coarse=0.2, smallest=0.5),
    "counties": counties, "places": places,
}
to = Path(__file__).parent / "docs/live/map.json"
to.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf8", newline="\n")
print(to.stat().st_size // 1024, "kB", {k: len(v) for k, v in out.items()})
