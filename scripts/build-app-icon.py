import os
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

W = H = 512
OUT_DIR = Path(__file__).resolve().parent.parent / "assets"
OUT_DIR.mkdir(parents=True, exist_ok=True)
PNG = str(OUT_DIR / "Sisyphe-Apply-icon.png")
ICO = str(OUT_DIR / "Sisyphe-Apply.ico")

# Diagonal gradient: blue -> violet
x = np.linspace(0, 1, W)
y = np.linspace(0, 1, H)
xx, yy = np.meshgrid(x, y)
t = np.clip((xx + yy) / 2, 0, 1)
c1 = np.array([37, 99, 235], dtype=float)    # #2563EB
c2 = np.array([124, 58, 237], dtype=float)   # #7C3AED
arr = (c1[None, None, :] * (1 - t[..., None]) + c2[None, None, :] * t[..., None]).astype(np.uint8)
grad = Image.fromarray(arr, "RGB").convert("RGBA")

# Rounded square mask
mask = Image.new("L", (W, H), 0)
md = ImageDraw.Draw(mask)
md.rounded_rectangle([24, 24, W - 24, H - 24], radius=112, fill=255)

canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
canvas.paste(grad, (0, 0), mask)

# Subtle inner border
bd = ImageDraw.Draw(canvas)
bd.rounded_rectangle([24, 24, W - 24, H - 24], radius=112, outline=(255, 255, 255, 45), width=4)

# Envelope layer
layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ld = ImageDraw.Draw(layer)

# Shadow
ld.rounded_rectangle([112, 170, 404, 374], radius=30, fill=(0, 0, 0, 60))
# Envelope body
ld.rounded_rectangle([104, 152, 392, 352], radius=28, fill=(255, 255, 255, 255))
# Flap
ld.polygon(
    [(104, 166), (248, 278), (392, 166), (392, 194), (248, 304), (104, 194)],
    fill=(219, 234, 254, 255),
)
# Fold accents
ld.line([(104, 340), (222, 246)], fill=(191, 219, 254, 255), width=6)
ld.line([(392, 340), (274, 246)], fill=(191, 219, 254, 255), width=6)

# Green confirmation badge
ld.ellipse([318, 298, 434, 414], fill=(34, 197, 94, 255), outline=(255, 255, 255, 255), width=8)
# Check mark
ld.line([(350, 356), (379, 385), (412, 340)], fill=(255, 255, 255, 255), width=15, joint="curve")

canvas = Image.alpha_composite(canvas, layer)
canvas.save(PNG, "PNG")
canvas.save(ICO, sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)])
print("saved:", PNG)
print("saved:", ICO)
print("ico size:", Image.open(ICO).size)
