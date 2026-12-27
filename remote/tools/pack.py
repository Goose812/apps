"""Packs infrared codes from open collections into app/src/main/assets/codes.txt, and recordings of real remotes into the unit tests.

    python -I pack.py fetch.txt SOURCES     # writes a curl config: curl --fail --parallel -K fetch.txt
    python -I pack.py pack SOURCES          # reads SOURCES/{ir,smart,smart2,ha}, writes the two files

The downloaded files are only read as text, never run. Where they come from and why these: ../README.md, "Codes".
A signal that follows a known protocol is stored as a short number ("sony12:95"); the app builds the pulses from it (ir/Signal.kt).
"""
import ast, base64, collections, colorsys, json, re, sys
from pathlib import Path
from urllib.parse import quote

HERE = Path(__file__).parent
IRDB = "Lucaslhm/Flipper-IRDB/677dcea60a8bcfb4071062bbb6bf518768505628"          # CC0, only files added after the licence (2319685)
SMART = "smartHomeHub/SmartIR/cab2eae59134f5248d26e1043d5cacd5196ecdd1"          # MIT
SMART2 = "litinoveweedle/SmartIR/%s"                                               # MIT, a fork with a few more; commit in sources.txt
HA = "home-assistant-libs/infrared-protocols/e9463761ccdbb63f669831df18014175e3ed6412"  # MIT

# ── Protocols: every code is protocol + number, lowest bit sent first (rc5 and rc6: address.command) ──

def inv(x, n=8): return ~x & ((1 << n) - 1)
def nec(addr, cmd): return "nec:%08X" % ((addr if addr > 255 else addr | inv(addr) << 8) | cmd << 16 | inv(cmd) << 24)

def flipper(proto, a, c):
    """A parsed code from a .ir file. None if the numbers don't fit the protocol."""
    if proto == "NEC": return nec(a, c) if a < 256 and c < 256 else None
    if proto == "NECext": return "nec:%08X" % (a | c << 16) if a < 65536 and c < 65536 else None
    if proto == "NEC42": return "nec42:%011X" % (a | inv(a, 13) << 13 | c << 26 | inv(c) << 34) if a < 8192 and c < 256 else None
    if proto == "Pioneer": return "pioneer:" + nec(a, c)[4:] if a < 256 and c < 256 else None
    if proto == "Samsung32": return "samsung:%08X" % (a | a << 8 | c << 16 | inv(c) << 24) if a < 256 and c < 256 else None
    if proto == "RC5": return "rc5:%d.%d" % (a, c) if a < 32 and c < 64 else None
    if proto == "RC5X": return "rc5:%d.%d" % (a, c & 63 | 64) if a < 32 and c < 128 else None
    if proto == "RC6": return "rc6:%d.%d" % (a, c) if a < 256 and c < 256 else None
    if proto in ("SIRC", "SIRC15", "SIRC20"):
        n = {"SIRC": 12, "SIRC15": 15, "SIRC20": 20}[proto]
        return "sony%d:%X" % (n, c | a << 7) if c < 128 and a < 1 << (n - 7) else None
    if proto == "Kaseikyo" and c < 1024:
        v = a >> 8 & 0xFFFF; p = (v ^ v >> 8) & 0xFF; p = (p ^ p >> 4) & 15
        b = [v & 0xFF, v >> 8, p | (a >> 4 & 15) << 4, a & 15 | (c & 15) << 4, (a >> 24 & 3) << 6 | c >> 4]
        b.append(b[2] ^ b[3] ^ b[4])
        return "kaseikyo:" + bytes(reversed(b)).hex().upper()
    return None

def near(x, want, tol=.3): return abs(x - want) <= max(want * tol, 150)

def pulse_distance(t, i, n, one):
    """n bits where a long gap is 1. Returns the number, or None."""
    v = 0
    for k in range(n):
        if i + 1 >= len(t): return None
        m, s = t[i], t[i + 1]; i += 2
        if m > 1000: return None
        if near(s, one): v |= 1 << k
        elif s > one * .62: return None
    return v if i < len(t) and t[i] < 1000 else None

def manchester(t, unit, first_level):
    """Half-bit levels."""
    out = []; level = first_level
    for x in t:
        n = round(x / unit)
        if n < 1 or n > 3 and level: return None
        out += [level] * min(n, 8); level ^= 1
        if n > 3: break
    return out

def decode(t):
    """Finds the protocol of a recording (microseconds, on first). Returns a code, or None if it isn't one we know."""
    if len(t) < 12: return None
    a, b = t[0], t[1]
    if near(a, 9000, .12) and near(b, 4500, .15) or near(a, 8500, .1) and near(b, 4225, .15):
        frame_end = next((k for k, x in enumerate(t) if x > 9500), len(t))
        n = (frame_end - 3) // 2
        if n == 32:
            v = pulse_distance(t, 2, 32, 1690)
            return None if v is None else "nec:%08X" % v
        if n == 42:
            v = pulse_distance(t, 2, 42, 1690)
            return None if v is None else "nec42:%011X" % v
        if n == 16:
            v = pulse_distance(t, 2, 16, 1590)
            return None if v is None else "jvc:%04X" % v
        return None
    if near(a, 3900, .1) and near(b, 3900, .1) and next((k for k, x in enumerate(t[2:], 2) if x > 5000), len(t)) == 51:  # RCA: 4 bits of address, 8 of command, the same upside down. Highest bit first
        v = pulse_distance([*t[:51], 0], 2, 24, 2000)
        if v is None: return None
        v = int(f"{v:024b}"[::-1], 2)
        return "rca:%03X" % (v >> 12) if v >> 12 ^ v & 0xFFF == 0xFFF else None
    if near(a, 4500, .12) and near(b, 4500, .12):
        v = pulse_distance(t, 2, 32, 1690)
        end = next((k for k, x in enumerate(t[3:], 3) if x > 9500), len(t))
        return "samsung:%08X" % v if v is not None and (end - 3) // 2 == 32 and v & 255 == v >> 8 & 255 else None
    if near(a, 3450, .12) and near(b, 1720, .15):
        end = next((k for k, x in enumerate(t) if x > 6000), len(t))
        v = pulse_distance(t, 2, 48, 1290) if (end - 3) // 2 == 48 else None
        if v is None: return None
        y = v.to_bytes(6, "little"); p = y[0] ^ y[1]; p = (p ^ p >> 4) & 15
        return "kaseikyo:%012X" % v if y[2] & 15 == p and y[5] == y[2] ^ y[3] ^ y[4] else None
    if near(a, 2400, .15) and near(b, 600, .25):
        end = next((k for k, x in enumerate(t) if x > 4000), len(t))
        bits = [t[k] for k in range(2, end, 2)]
        if len(bits) not in (12, 15, 20) or not all(300 < x < 1500 for x in bits): return None
        return "sony%d:%X" % (len(bits), sum(1 << k for k, x in enumerate(bits) if x > 900))
    if near(a, 2664, .12) and near(b, 888, .2):
        h = manchester(t[2:60], 444, 1)
        if not h: return None
        h += [0, 0]
        if h[0:8] != [1, 0, 0, 1, 0, 1, 0, 1]: return None
        bits = []
        for k in range(12, 44, 2):
            if k + 1 >= len(h) or h[k] == h[k + 1]: return None
            bits.append(h[k])
        v = int("".join(map(str, bits)), 2)
        return "rc6:%d.%d" % (v >> 8, v & 255)
    if near(a, 889, .25) or near(a, 1778, .2):
        h = manchester(t[:30], 889, 1)
        if not h: return None
        h = [0] + h + [0, 0]
        bits = []
        for k in range(0, 28, 2):
            if k + 1 >= len(h) or h[k] == h[k + 1]: return None
            bits.append(h[k + 1])
        v = int("".join(map(str, bits)), 2)
        return "rc5:%d.%d" % (v >> 6 & 31, v & 63 | (0 if v >> 12 & 1 else 64)) if v >> 13 else None
    if near(a, 300, .4) and (near(b, 750, .3) or near(b, 1770, .25)):
        end = next((k for k, x in enumerate(t) if x > 9500), len(t))
        if (end - 1) // 2 != 15: return None
        v = 0
        for k in range(15):
            if t[2 * k + 1] > 1250: v |= 1 << k
        return "sharp:%04X" % (v if not v >> 14 else v ^ 0x7FE0)
    return None

# ── Reading the sources ──

def broadlink(s):
    b = base64.b64decode(s + "=" * (-len(s) % 4))
    if b[0] != 0x26: return None
    n = b[2] | b[3] << 8; out = []; i = 4
    while i < min(4 + n, len(b)):
        v = b[i]; i += 1
        if v == 0:
            if i + 1 >= len(b): break
            v = b[i] << 8 | b[i + 1]; i += 2
        out.append(round(v * 8192 / 269))
    return out

def pronto(s):
    w = [int(x, 16) for x in s.split()]
    if w[0] != 0: return None
    unit = w[1] * .241246; n = w[2] or w[3]
    return [round(x * unit) for x in w[4:4 + 2 * n]]

NAMES = {
    "power": "power pwr dvd_power standby poweronoff power_toggle denon_power", "power_on": "on power_on poweron", "power_off": "off power_off poweroff",
    "mute": "mute muting", "vol_up": "vol_up volume_up vol+ +_volume volumeup v_up", "vol_down": "vol_dn vol_down volume_down vol- -_volume volumedown v_down",
    "ch_up": "ch_next ch_up channel_up nextchannel ch+", "ch_down": "ch_prev ch_down ch_dn channel_down channel_dn previouschannel ch-",
    "input": "input source inputs tv_video av tv/video tv_av", "up": "up up_arrow nav_up navup cursor_up", "down": "down down_arrow nav_down navdown cursor_down",
    "left": "left left_arrow nav_left navleft cursor_left", "right": "right right_arrow nav_right navright cursor_right", "ok": "ok enter select",
    "back": "back return", "exit": "exit", "menu": "menu setup", "home": "home", "info": "info information display", "guide": "guide",
    "settings": "settings", "options": "option options tools", "red": "red red_button", "green": "green green_button", "yellow": "yellow yellow_button", "blue": "blue blue_button",
    "play": "play", "pause": "pause", "play_pause": "play_pause play/pause", "stop": "stop", "rew": "rew rewind", "ff": "ff fastforward fast_forward fwd", "rec": "rec record",
    "prev": "prev previous", "next": "next", "text": "text txt", "subtitle": "subtitle sttl", "sleep": "sleep sleep_timer",
    "bass_up": "bass_up bassup", "bass_down": "bass_dn bassdown", "treble_up": "treble_up trebleup", "treble_down": "treble_dn trebledown",
    "freeze": "freeze", "blank": "blank", "keystone": "keystone", "aspect": "aspect aspect_ratio",
}
KEY = {n: k for k, v in NAMES.items() for n in v.split()}
EXTRA = re.compile(r"(hdmi ?\d?|usb|tv|dtv|vga ?\d?|av ?\d|aux ?\d?|bluetooth|bt|optical ?\d?|opt|coax(ial)?|cd|dvd|bd/dvd|blu-ray|tuner|fm|am|phono|tape ?\d?|line ?\d?|scart|ext\d|component ?\d?|ypbpr|netflix|youtube|prime ?video|disney ?plus|movie|music|game|night|voice)$", re.I)
PRETTY = {"tv": "TV", "dtv": "DTV", "usb": "USB", "cd": "CD", "dvd": "DVD", "fm": "FM", "am": "AM", "bt": "Bluetooth", "opt": "Optical", "coax": "Coaxial", "ypbpr": "YPbPr", "scart": "SCART", "bd/dvd": "BD/DVD", "youtube": "YouTube", "prime video": "Prime Video", "disney plus": "Disney+"}

def key(name, has_ok=False):
    """Our name for a button, or None for one we leave out."""
    n = re.sub(r"\s+", "_", name.strip().lower())
    if n in ("enter", "select") and has_ok: return "xEnter"
    if re.fullmatch(r"(channel_|num_)?\d", n): return n[-1]
    if n in KEY: return KEY[n]
    s = re.sub(r"_+", " ", name.strip()); s = re.sub(r"(?i)^(hdmi|av|aux|vga|line|optical|component) ?(\d)$", r"\1 \2", s)
    if not EXTRA.fullmatch(s): return None
    s = PRETTY.get(s.lower()) or (s.upper() if re.match(r"(?i)(hdmi|av|vga|ext)", s) else s.title())
    return "x" + s

KIND = {"TVs": "tv", "Projectors": "projector", "SoundBars": "amp", "Audio_and_Video_Receivers": "amp", "Speakers": "amp"}
SKIP = {"Hotels", "Planar", "Fossi Audio", "Fosi_Audio"}
BRAND = {"Grunding": "Grundig", "OPTOMA": "Optoma", "ContinentalEdison": "Continental Edison", "MontgomeryWard": "Montgomery Ward", "Harman_Kardon": "Harman Kardon", "PolkAudio": "Polk Audio", "Kanto YU": "Kanto", "Thonet_and_Vander": "Thonet & Vander", "PRORECK": "Proreck", "AWOL": "Awol", "TOPTRO": "Toptro", "SEG": "SEG"}
TVS = {1000, 1001, 1002, 1003, 1020, 1040, 1041, 1042, 1043, 1060, 1061, 1062, 1063, 1064, 1065, 1080, 1100, 1180, 1181, 1182, 1240, 1260, 1300, 1340, 1380, 1440, 1620, 1640, 7020, 7060}
NOT = {1200, 1220, 1320, 7460}  # set-top boxes
captures = []

def raw(freq, t):
    """A signal we can't name keeps its pulses. The app sends at most 1.5 s in one go."""
    if len(t) % 2 == 0 and t[-1] > 9500: t = t[:-1]
    if not 12 <= len(t) <= 400 or sum(t) > 1_500_000 or min(t) < 60: return None
    return "raw:%d:%s" % (freq, ",".join(map(str, t)))

def read_ir(folder, listing):
    for p in listing:
        f = folder / p.replace("/", "__").replace(" ", "_"); part = p.split("/"); kind = KIND.get(part[0])
        if not kind or part[1] in SKIP or not f.exists(): continue
        if "N2QAYB001009" in p: kind = "tv"  # a Panasonic TV remote, filed under receivers
        keys = {}; blocks = re.split(r"(?m)^name:", f.read_text("utf8", "replace").replace("\r", ""))[1:]
        has_ok = any(b.split("\n")[0].strip().lower() == "ok" for b in blocks)
        for block in blocks:
            k = key(block.split("\n")[0], has_ok); g = dict(re.findall(r"(?m)^(\w+): *(.*?) *$", block))
            if not k or k in keys: continue
            le = lambda s: int.from_bytes(bytes.fromhex(s), "little")
            if g.get("type") == "parsed": c = flipper(g["protocol"], le(g["address"]), le(g["command"]))
            else:
                t = [int(x) for x in g.get("data", "").split()]; fr = int(g.get("frequency", 38000))
                c = decode(t) or raw(fr, t)
            if c: keys[k] = c
        yield kind, BRAND.get(part[1], part[1].replace("_", " ")), re.sub(r"[_]+", " ", part[-1][:-3]), "irdb", keys

def read_smart(folder, tag):
    for f in sorted(folder.glob("*.json")):
        j = json.loads(f.read_text("utf8")); n = int(f.stem)
        if n in NOT or n == 1600 and tag == "smart2": continue
        kind = "projector" if n == 1360 else "tv" if n in TVS or n == 1600 else "amp"
        flat = {}
        for a, b in j["commands"].items():
            if isinstance(b, dict): flat.update({x: y for x, y in b.items() if x not in flat})
            else: flat[a] = b
        keys = {}
        for name, v in flat.items():
            k = key(name)
            if not k or not isinstance(v, str) and not (isinstance(v, list) and v and all(isinstance(x, int) for x in v)): continue
            try:
                e = j["commandsEncoding"]
                t = broadlink(v) if e == "Base64" else pronto(v) if e == "Pronto" else [abs(int(x)) for x in (v if isinstance(v, list) else re.findall(r"-?\d+", v))]
            except Exception: continue
            if not t: continue
            c = decode(t)
            if c: captures.append((c, t, f"SmartIR {j['manufacturer']} {f.stem} {name}"))
            c = c or raw(38000, t)
            if c and k not in keys: keys[k] = c
        if keys.get("power_on") and keys.get("power_on") == keys.get("power_off"): keys["power"] = keys.pop("power_on"); del keys["power_off"]
        yield kind, BRAND.get(j["manufacturer"], j["manufacturer"]), ", ".join(j["supportedModels"][:3]), tag, keys

HA_FILES = [("tv", "Sony", "sony__tv", "sony"), ("tv", "LG", "lg__tv", "nec"), ("tv", "Samsung", "samsung__tv", "samsung"), ("tv", "Philips", "philips__tv", "rc6"),
            ("tv", "Sharp", "sharp__aquos_tv", "sharp"), ("tv", "Vizio", "vizio__tv", "nec"), ("tv", "Croma", "croma__tv", "nec"),
            ("projector", "BenQ", "benq__projector", "nec"), ("amp", "NAD", "nad__amplifier", "nec")]
HA_KEYS = {"volume_up": "vol_up", "volume_down": "vol_down", "channel_up": "ch_up", "channel_down": "ch_down", "power_toggle": "power", "nav_up": "up", "on": "power_on", "off": "power_off"}

def read_ha(folder):
    for kind, brand, name, proto in HA_FILES:
        tree = ast.parse((folder / f"infrared_protocols__codes__{name}.py").read_text("utf8")); addr = 0; keys = {}
        for n in tree.body:
            if isinstance(n, ast.Assign) and n.targets[0].id.endswith("ADDRESS"): addr = ast.literal_eval(n.value)
        for m in next(n for n in tree.body if isinstance(n, ast.ClassDef)).body:
            if not isinstance(m, ast.Assign): continue
            label = m.targets[0].id.lower(); v = ast.literal_eval(m.value); k = HA_KEYS.get(label) or key(label, proto == "sony")
            if not k or k in keys or isinstance(v, int) and v > 255: continue
            keys[k] = (nec(addr, v) if proto == "nec" else "samsung:%08X" % (addr * 257 | v << 16 | inv(v) << 24) if proto == "samsung" else "sony12:%X" % (v | addr << 7) if proto == "sony"
                       else "rc6:%d.%d" % (addr, v) if proto == "rc6" else "sharp:%04X" % (v[0] | v[1] << 5 | v[2] << 13))
        yield kind, brand, "", "ha", keys

# ── Lamps ──

# A remote for LED lamps has no brand, so it goes by its number of buttons. The most usual first: the app tries them in this order.
LAMPS = [("24", "generic__led__generic_24_key"), ("44", "generic__led__generic_44_key"), ("40", "generic__led__generic_40_key"), ("21", "generic__led__generic_21_key"), ("21", "generic__led__generic_21_key_2"),
         ("13", "generic__led__generic_13_key"), ("10", "generic__led__generic_10_key"), ("10", "generic__led__generic_10_key_b708"), ("8", "generic__led__generic_8_key"), ("8", "generic__led__generic_8_key_2"),
         ("6", "generic__led__generic_6_key"), ("Osram Ledvance", "osram__light")]
# Colours are stored by what the button looks like, "rgbFF2A1F". The names in the source are only near what a lamp shows, and so are these
COLOUR = {"RED": "FF2A1F", "TOMATO": "FF5722", "ORANGE_RED": "FF7A1A", "ORANGE": "FF9800", "AMBER": "FFB300", "YELLOWISH": "FFC21A", "LIGHT_YELLOW": "FFF06A", "YELLOW": "FFE600",
          "LIGHT_GREEN": "6BE04B", "GREEN": "1FC93A", "TURQUOISE": "1FD6B0", "CYAN": "20DDE0", "DARK_CYAN": "1AA6B8", "AQUA": "3CC8F0", "SKY_BLUE": "4AA8FF", "LIGHT_BLUE": "7CC4FF", "BLUE": "2A5CFF", "DEEP_BLUE": "2F4BFF",
          "REBECCA_PURPLE": "7A3FE0", "PURPLE": "A03CF0", "PLUM": "D050E0", "MAGENTA": "F03CC8", "PINK": "FF4F9A",
          "WHITE": "FFFFFF", "COLD_WHITE": "EAF3FF", "MOCCASIN": "FFE0B0", "FLORAL_WHITE": "FFF1DC", "LAVENDER_BLUSH": "FFE6EE", "GHOST_WHITE": "EEF0FF", "LIGHT_CYAN": "DDF8FF"}
LAMP_KEYS = {"ON": "power_on", "OFF": "power_off", "BRIGHTNESS_UP": "light_up", "BRIGHTNESS_DOWN": "light_down", "QUICK": "speed_up", "SLOW": "speed_down", "CANDLE": "candle", "LIGHT": "steady",
             "WHITE_BRIGHTNESS_UP": "white_up", "WHITE_BRIGHTNESS_DOWN": "white_down", "SPEED_UP": "speed_up", "SPEED_DOWN": "speed_down",
             **{x + "_" + y: (x + "_" + y).lower() for x in ("RED", "GREEN", "BLUE", "MODE") for y in ("UP", "DOWN")}, "WHITE_ON": "white_on", "WHITE_OFF": "white_off"}
# The underwater lamp gets stuck in these until its battery is turned around, says the source
STUCK = {"generic__led__generic_21_key_2": {"STROBE", "FADE", "BRIGHTNESS_UP", "BRIGHTNESS_DOWN"}}

def lamp_key(label):
    if label in LAMP_KEYS: return LAMP_KEYS[label]
    if label in COLOUR: return "rgb" + COLOUR[label]
    if m := re.fullmatch(r"HUE_(\d+)", label): return "rgb" + "".join("%02X" % round(x * 255) for x in colorsys.hls_to_rgb(int(m[1]) / 360, .56, 1))
    if m := re.fullmatch(r"TIMER_(\d+)H", label): return f"xTimer {m[1]} h"
    if m := re.fullmatch(r"WHITE_BRIGHTNESS_(\d+)", label): return f"x{m[1]} %"
    if re.fullmatch(r"DIY\d|(JUMP|FADE)\d|MODE_\d|FLASH|STROBE|FADE|SMOOTH|AUTO|MODE|TIMER", label): return "x" + re.sub(r"_?(\d)$", r" \1", label).title().replace("Diy", "DIY")
    raise ValueError(label)

def read_lamps(folder):
    for name, file in LAMPS:
        text = (folder / f"infrared_protocols__codes__{file}.py").read_text("utf8"); keys = {}
        addr = int(re.search(r"(?:address=|ADDRESS = )(0x\w+)", text)[1], 16)
        for m in next(n for n in ast.parse(text).body if isinstance(n, ast.ClassDef)).body:
            if not isinstance(m, ast.Assign) or m.targets[0].id in STUCK.get(file, ()): continue
            k = lamp_key(m.targets[0].id); assert k not in keys, (file, k)
            keys[k] = nec(addr, ast.literal_eval(m.value))
        yield name, keys

# ── Putting it together ──

def family(c):
    """Protocol and address: codes of one family belong to the same remote."""
    p, _, v = c.partition(":")
    if p in ("rc5", "rc6"): return p, v.split(".")[0]
    if p in ("nec", "samsung", "pioneer"): return p, v[-4:]
    if p.startswith("sony"): return p, int(v, 16) >> 7
    if p == "sharp": return p, int(v, 16) & 31
    if p == "rca": return p, v[0]
    if p == "nec42": return p, int(v, 16) & 0x3FFFFFF
    if p == "kaseikyo": return p, v[-6:]
    return p, v[:60]

def pack(src):
    listing = (HERE / "irdb-files.txt").read_text("utf8").split("\n")
    order = {"ha": 0, "irdb": 1, "smart": 2, "smart2": 3}
    sets = collections.defaultdict(list)
    for kind, brand, model, tag, keys in [*read_ha(src / "ha"), *read_ir(src / "ir", listing), *read_smart(src / "smart", "smart"), *read_smart(src / "smart2", "smart2")]:
        first = keys.get("power") or keys.get("power_on") or keys.get("power_off")
        if not first or not {"vol_up", "mute", "ok", "input", "menu"} & keys.keys(): print("left out", kind, brand, model, sorted(keys)[:6]); continue
        if first.startswith("raw"): print("raw power", kind, brand, model, first[:60])
        sets[kind, brand].append((order[tag], model, first, keys))
    out = ["# Made by tools/pack.py. Sources and licences: README.md. Line: @kind;brand;models, then button and code"]; total = 0
    for (kind, brand), found in sorted(sets.items(), key=lambda x: (x[0][0], x[0][1].lower())):
        groups = {}
        for o, model, first, keys in sorted(found, key=lambda x: x[0]):
            groups.setdefault(first, []).append((model, keys))
        for first, members in sorted(groups.items(), key=lambda g: (g[0].startswith("raw"), -len(g[1]))):
            merged = {}
            for _, keys in members:
                for k, c in keys.items():
                    if k in merged: continue
                    # Later sources only add buttons of a family this remote already has
                    if merged and members[0][1] is not keys and family(c) not in {family(x) for x in members[0][1].values()}: continue
                    merged[k] = c
            models = list(dict.fromkeys(x for x in (re.sub(rf"(?i)^{re.escape(brand)}[ -]*|^unknown$", "", m) for m, _ in members) if x))
            out.append(f"@{kind};{brand};{' / '.join(models)[:80]}")
            out += [f"{k}={c}" for k, c in merged.items()]; total += 1
    for name, keys in read_lamps(src / "ha"): out += [f"@light;{name};"] + [f"{k}={c}" for k, c in keys.items()]; total += 1
    target = HERE.parent / "app/src/main/assets/codes.txt"; target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text("\n".join(out) + "\n", "utf8", newline="\n")
    seen = collections.Counter(); test = []
    for c, t, where in captures:
        p = c.split(":")[0]
        if seen[p] < 40 and (c, where) not in test: seen[p] += 1; test.append((c, where)); test[-1] = f"{c}|{','.join(map(str, t[:120]))}|{where}"
    res = HERE.parent / "app/src/test/resources/captures.txt"; res.parent.mkdir(parents=True, exist_ok=True)
    res.write_text("\n".join(test) + "\n", "utf8", newline="\n")
    print(total, "remotes", target.stat().st_size, "bytes; protocols", collections.Counter(l.split("=")[1].split(":")[0] for l in out if "=" in l), "recordings", dict(seen))

if __name__ == "__main__":
    pack(Path(sys.argv[2])) if sys.argv[1] == "pack" else Path(sys.argv[1]).write_text("".join(
        f'url = "https://raw.githubusercontent.com/{IRDB}/{quote(p)}"\noutput = "ir/{p.replace("/", "__").replace(" ", "_")}"\n' for p in (HERE / "irdb-files.txt").read_text("utf8").split("\n") if p), "utf8")
