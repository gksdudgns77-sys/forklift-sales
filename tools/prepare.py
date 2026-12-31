"""공개 전에 두 가지를 만든다: 앱 아이콘(web/icons)과 엑셀 읽기 부품(web/lib, npm의 xlsx 0.18.5)."""
import hashlib, io, pathlib, tarfile, urllib.request
from PIL import Image, ImageDraw

WEB = pathlib.Path(__file__).resolve().parent.parent / 'web'
BLUE, WHITE, YELLOW = (11, 79, 138, 255), (255, 255, 255, 255), (255, 194, 52, 255)

def icon(size, mask):
    z = 2048 / 512
    k, o = (0.75, 64) if mask else (1, 0)
    p = lambda *v: [(x * k + o) * z for x in v]
    im = Image.new('RGBA', (2048, 2048), BLUE if mask else (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if not mask:
        d.rounded_rectangle((0, 0, 2047, 2047), 112 * z, fill=BLUE)
    d.rounded_rectangle(p(104, 263, 285, 358), 10 * k * z, fill=WHITE)
    d.polygon(p(132, 264, 161, 154, 257, 154, 279, 264), fill=WHITE)
    d.polygon(p(161, 252, 180, 179, 238, 179, 253, 252), fill=BLUE)
    for x in (147, 248):
        d.ellipse(p(x - 33, 324, x + 33, 390), fill=BLUE)
        d.ellipse(p(x - 26, 331, x + 26, 383), fill=WHITE)
    d.rectangle(p(306, 118, 328, 372), fill=WHITE)
    d.rectangle(p(328, 335, 423, 357), fill=WHITE)
    d.rounded_rectangle(p(343, 249, 416, 321), 7 * k * z, fill=YELLOW)
    return im.resize((size, size), Image.LANCZOS)

(WEB / 'icons').mkdir(exist_ok=True)
for name, size, mask in (('icon-192', 192, 0), ('icon-512', 512, 0), ('icon-maskable', 512, 1)):
    icon(size, mask).save(WEB / 'icons' / (name + '.png'))

(WEB / 'lib').mkdir(exist_ok=True)
raw = urllib.request.urlopen('https://registry.npmjs.org/xlsx/-/xlsx-0.18.5.tgz').read()
tar = tarfile.open(fileobj=io.BytesIO(raw))
js = tar.extractfile('package/dist/xlsx.full.min.js').read()
want = 'c9506197caf809a075b6dee1da0d36fb19da7158ffe8a88e7b0c96c5d8623c99'
assert hashlib.sha256(js).hexdigest() == want, '엑셀 부품이 시험한 것과 다릅니다'
(WEB / 'lib' / 'xlsx.full.min.js').write_bytes(js)
(WEB / 'lib' / 'xlsx-LICENSE.txt').write_bytes(tar.extractfile('package/LICENSE').read())
print('준비 완료')
