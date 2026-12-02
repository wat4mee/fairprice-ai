"""QR-код на публичный сайт для слайдов: python pitch/make_qr.py https://<адрес>/
Адрес туннеля временный — после смены перегенерировать (pitch/qr.svg)."""
import sys
from pathlib import Path

import qrcode
import qrcode.image.svg

url = sys.argv[1] if len(sys.argv) > 1 else "https://change-responsibility-instrumental-relying.trycloudflare.com/"
img = qrcode.make(url, image_factory=qrcode.image.svg.SvgPathImage, border=1,
                  error_correction=qrcode.constants.ERROR_CORRECT_M)
out = Path(__file__).with_name("qr.svg")
img.save(out)
print("saved", out, "->", url)
