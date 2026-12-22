# Shorts covers A-D from full-size stills without captions (frames 3400, 3330, 1420, 240): text, marker circle, date.
import math, random, sys
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter
import os; SP = os.environ.get('FONTS_TTF', '/tmp/claude-0/s/862055950271/scratchpad/')  # anton/fell/frak .ttf made from public/fonts with fontTools
HERE = os.path.dirname(os.path.abspath(__file__)); TH = os.path.join(HERE, '../video/out/th/')  # REMOTION_NOCAP=1 SCALE=1 stills
OUT = os.path.join(HERE, '../release/')
ANTON = SP + 'anton.ttf'; FRAK = SP + 'frak.ttf'
CREAM, INK, YEL, RED = (246, 236, 212), (22, 17, 14), (255, 206, 52), (214, 52, 40)

def base(frame, zoom=1.0, cy=0.5):
    im = Image.open(TH + f'f{frame:05d}.png').convert('RGB')
    if zoom != 1:
        w, h = im.size; nw, nh = int(w / zoom), int(h / zoom)
        x0 = (w - nw) // 2; y0 = int((h - nh) * cy)
        im = im.crop((x0, y0, x0 + nw, y0 + nh)).resize((w, h), Image.LANCZOS)
    im = ImageEnhance.Color(im).enhance(1.35); im = ImageEnhance.Contrast(im).enhance(1.18)
    # vignette
    v = Image.new('L', im.size, 0); d = ImageDraw.Draw(v)
    d.ellipse((-300, -200, im.width + 300, im.height + 200), fill=255); v = v.filter(ImageFilter.GaussianBlur(220))
    return Image.composite(im, Image.new('RGB', im.size, (10, 8, 10)), v)

def text(im, lines, y, size):
    """lines: list of [(word, colour), ...]; centred, thick ink outline and hard shadow"""
    d = ImageDraw.Draw(im); f = ImageFont.truetype(ANTON, size)
    for row in lines:
        ws = [d.textlength(w + ' ', font=f) for w, _ in row]; tot = sum(ws) - d.textlength(' ', font=f)
        x = (im.width - tot) / 2
        for (w, c), dx in zip(row, ws):
            d.text((x + 14, y + 16), w, font=f, fill=INK, stroke_width=22, stroke_fill=INK)
            d.text((x, y), w, font=f, fill=c, stroke_width=20, stroke_fill=INK)
            x += dx
        y += int(size * 1.05)
    return y

def circle(im, box, seed=1):
    random.seed(seed); d = ImageDraw.Draw(im); x0, y0, x1, y1 = box
    cx, cy, rx, ry = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2
    for k in range(2):
        pts = [(cx + rx * (1 + 0.04 * math.sin(a * 3 + k)) * math.cos(a), cy + ry * (1 + 0.05 * math.cos(a * 2 + k)) * math.sin(a))
               for a in [i / 60 * 2 * math.pi * 1.08 - 1.2 for i in range(61)]]
        d.line(pts, fill=RED, width=16, joint='curve')

def date(im, s, x, y, size=90, c=CREAM):
    d = ImageDraw.Draw(im); f = ImageFont.truetype(FRAK, size)
    d.text((x, y), s, font=f, fill=c, stroke_width=8, stroke_fill=INK, anchor='mm')

def save(im, name):
    im.save(OUT + name, quality=92); print(name)

# A: 29 YEARS, stern night close-up
im = base(3400, 1.25, 0.62); text(im, [[('29', YEL), ('YEARS', CREAM)]], 340, 270); date(im, '1945 – 1974', 540, 1590, 100)
circle(im, (330, 1010, 820, 1500)); save(im, 'thumbnail_A.jpg')
# B: NEVER SURRENDER
im = base(3330, 1.2, 0.6); text(im, [[('NEVER', CREAM)], [('SURRENDER', RED)]], 300, 230); date(im, 'Lubang, 1974', 540, 1560, 96)
save(im, 'thumbnail_B.jpg')
# C: STILL FIGHTING, rifle by day
im = base(1420, 1.05, 0.55); text(im, [[('STILL', CREAM)], [('FIGHTING', YEL)]], 300, 250); date(im, '1974', 760, 1540, 120)
save(im, 'thumbnail_C.jpg')
# D: THE WAR ENDED? over the 1945 counter
im = base(240, 1.0, 0.5); text(im, [[('WAR', CREAM), ('OVER?', YEL)]], 760, 230)
circle(im, (380, 1020, 700, 1560), 3); save(im, 'thumbnail_D.jpg')
