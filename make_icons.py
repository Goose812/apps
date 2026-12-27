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
