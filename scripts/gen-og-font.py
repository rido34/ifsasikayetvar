# OG görselleri için gömülü bitmap yazı tipi üretir (Inter, OFL). Çıktı: src/lib/og/font-data.ts
# Çalıştırma: python3 scripts/gen-og-font.py
import base64, struct, zlib
from PIL import Image, ImageDraw, ImageFont
FONT = "/usr/share/fonts/truetype/sand-box/google/Inter/Inter-VariableFont_opsz,wght.ttf"
CHARS = "".join(chr(c) for c in range(32, 127)) + "ÇçĞğİıÖöŞşÜüÂâÎîÛû·•–—…’‘“”₺✓€"
SIZES = [(64, 800), (40, 700), (28, 600)]
out = bytearray([len(SIZES)])
for size, wght in SIZES:
    f = ImageFont.truetype(FONT, size)
    f.set_variation_by_axes([min(32, size), wght])
    asc, desc = f.getmetrics()
    glyphs = []
    for ch in CHARS:
        l, t, r, b = f.getbbox(ch, anchor="ls")
        adv = f.getlength(ch)
        w, h = max(0, r - l), max(0, b - t)
        data = b""
        if w and h:
            im = Image.new("L", (w, h), 0)
            ImageDraw.Draw(im).text((-l, -t), ch, font=f, fill=255, anchor="ls")
            px = [min(15, (v + 8) // 17) for v in im.getdata()]
            if len(px) % 2: px.append(0)
            data = bytes((px[i] << 4) | px[i + 1] for i in range(0, len(px), 2))
        glyphs.append(struct.pack("<HHbbBB", ord(ch), round(adv * 4), l, t, w, h) + data)
    out += struct.pack("<BBBH", size, asc, desc, len(glyphs))
    for g in glyphs: out += g
z = zlib.compress(bytes(out), 9)
b64 = base64.b64encode(z).decode()
with open("src/lib/og/font-data.ts", "w") as fh:
    fh.write("// Otomatik üretildi: scripts/gen-og-font.py — Inter (SIL Open Font License) bitmap, zlib + base64. Elle düzenlemeyin.\n")
    fh.write(f'export const OG_FONT_B64 = "{b64}";\n')
print("raw", len(out), "zlib", len(z), "b64", len(b64))
