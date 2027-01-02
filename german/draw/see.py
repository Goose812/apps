# Draws a list of [colour, points] as a picture, without a browser: python see.py in.json out.png. sheet.mjs calls it
import json, sys
from PIL import Image, ImageDraw
d = json.load(open(sys.argv[1], encoding='utf8')); k = 3; c = d['colours']
im = Image.new('RGB', (round(d['w'] * k), round(d['h'] * k)), c['bg']); dr = ImageDraw.Draw(im)
for f, q, *_ in d['list']: dr.polygon([(x * k, y * k) for x, y in q], fill=c[f])
im.resize((round(d['w'] * d['zoom']), round(d['h'] * d['zoom'])), Image.LANCZOS).save(sys.argv[2])
