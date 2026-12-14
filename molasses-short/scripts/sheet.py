import sys
from PIL import Image
out, files = sys.argv[1], sys.argv[2:]
ims = [Image.open(f) for f in files]
w = ims[0].width; h = ims[0].height; n = len(ims); cols = min(n, 5); rows = (n + cols - 1) // cols
s = Image.new('RGB', (w * cols, h * rows))
for i, im in enumerate(ims): s.paste(im, ((i % cols) * w, (i // cols) * h))
s = s.resize((s.width * 2 // 3, s.height * 2 // 3))
s.save(out, quality=85)
