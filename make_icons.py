"""Draws Split's app icons: a circle split in two, one half in the accent colour."""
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
