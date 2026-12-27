"""Draws the app icons. Split: a circle split in two, one half in the accent colour. Live: a dot that sends out waves."""
import math
from pathlib import Path
from PIL import Image, ImageDraw
OUT = Path(__file__).parent / "docs/dela/icons"
def icon(name, size, scale=1.0):
    s = 2048; im = Image.new("RGB", (s, s), "#111111"); d = ImageDraw.Draw(im)
    r = 496 * scale; gap = 48 * scale; c = s / 2
    d.pieslice([c - gap - r, c - r, c - gap + r, c + r], 90, 270, fill="#ffffff")
    d.pieslice([c + gap - r, c - r, c + gap + r, c + r], 270, 90, fill="#FF961F")
    im.resize((size, size), Image.LANCZOS).save(OUT / name)
icon("icon-192.png", 192); icon("icon-512.png", 512); icon("apple-touch-icon.png", 180); icon("icon-maskable-512.png", 512, 0.85)


LIVE = Path(__file__).parent / "docs/live/icons"
def live(name, size, scale=1.0):
    s = 2048; im = Image.new("RGB", (s, s), "#111111"); d = ImageDraw.Draw(im); c = s / 2; wide = 104 * scale
    for r, color in ((424 * scale, "#ffffff"), (716 * scale, "#7b7b7b")):
        for a in (-45, 135):
            d.arc([c - r - wide / 2, c - r - wide / 2, c + r + wide / 2, c + r + wide / 2], a, a + 90, fill=color, width=round(wide))
            for t in (a, a + 90):
                x, y = c + r * math.cos(math.radians(t)), c + r * math.sin(math.radians(t)); d.ellipse([x - wide / 2, y - wide / 2, x + wide / 2, y + wide / 2], fill=color)
    r = 168 * scale; d.ellipse([c - r, c - r, c + r, c + r], fill="#4DB1FA")
    im.resize((size, size), Image.LANCZOS).save(LIVE / name)
live("icon-192.png", 192); live("icon-512.png", 512); live("apple-touch-icon.png", 180); live("icon-maskable-512.png", 512, 0.85)
# Plants: a leaf made the same way, two halves with a gap for the vein.
def leaf(name, size, scale=1.0):
    s = 2048; im = Image.new("RGB", (s, s), "#111111"); layer = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    u = 4 * scale; c = s / 2; r = 190 * u; half = 152 * u; gap = 12 * u; reach = (r * r - half * half) ** 0.5
    for side, colour in ((-1, "#ffffff"), (1, "#57C873")):
        part = Image.new("L", (s, s), 0); x = c + side * gap - side * reach
        ImageDraw.Draw(part).ellipse([x - r, c - r, x + r, c + r], fill=255)
        ImageDraw.Draw(part).rectangle([c - gap, 0, s, s] if side < 0 else [0, 0, c + gap, s], fill=0)
        layer.paste(Image.new("RGBA", (s, s), colour), (0, 0), part)
    layer = layer.rotate(-45, Image.BICUBIC); im.paste(layer, (0, 0), layer)
    im.resize((size, size), Image.LANCZOS).save(OUT.parent.parent / "plants/icons" / name)
leaf("icon-192.png", 192); leaf("icon-512.png", 512); leaf("apple-touch-icon.png", 180); leaf("icon-maskable-512.png", 512, 0.85)
# Travel: two places and the way between them.
def way(name, size, scale=1.0):
    s = 2048; im = Image.new("RGB", (s, s), "#111111"); d = ImageDraw.Draw(im)
    p = lambda v: s / 2 + (v - 256) * 4 * scale; w = 56 * scale; r = 184 * scale
    d.arc([p(164) - w, p(136) - w, p(348) + w, p(320) + w], 180, 360, fill="#ffffff", width=round(2 * w))
    for x, y in ((164, 330), (348, 300)): d.rectangle([p(x) - w, p(227), p(x) + w, p(y)], fill="#ffffff")
    for x, y, colour in ((164, 348, "#ffffff"), (348, 322, "#35CFC5")): d.ellipse([p(x) - r, p(y) - r, p(x) + r, p(y) + r], fill=colour)
    im.resize((size, size), Image.LANCZOS).save(OUT.parent.parent / "travel/icons" / name)
way("icon-192.png", 192); way("icon-512.png", 512); way("apple-touch-icon.png", 180); way("icon-maskable-512.png", 512, 0.85)
