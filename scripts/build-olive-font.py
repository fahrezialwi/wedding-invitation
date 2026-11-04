from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.misc.transform import Transform
from PIL import Image, ImageDraw, ImageFont
import json
import shutil
import urllib.request
from collections import deque

project = Path('C:/Users/fahrezialwi/Documents/Works/wedding-invitation')
out = Path('C:/Users/fahrezialwi/Documents/Codex/2026-11-04/kit/outputs/ap-olive-script')
web = project / 'public/fonts/ap-olive-script'
out.mkdir(parents=True, exist_ok=True)
web.mkdir(parents=True, exist_ok=True)
font = TTFont(project / 'public/assets/3683830e3bb3f1a2.ttf')
glyphs = font.getGlyphSet()
source_components = {
    name: [component.getComponentInfo() for component in font['glyf'][name].components]
    for name in font.getGlyphOrder() if font['glyf'][name].isComposite()
}

# Relax the steep roundhand slant while retaining baseline joins, hint-free
# scalable outlines, the full cmap, ligatures, kerning and mark positioning.
shear = -.29
matrix = Transform(1, 0, shear, 1, 0, 0)
converted = {}
for name in font.getGlyphOrder():
    pen = TTGlyphPen(None)
    # Decompose composites before transforming to preserve accented letters.
    from fontTools.pens.recordingPen import DecomposingRecordingPen
    recording = DecomposingRecordingPen(glyphs)
    glyphs[name].draw(recording)
    recording.replay(TransformPen(pen, matrix))
    converted[name] = pen.glyph()
for name, glyph in converted.items():
    font['glyf'][name] = glyph
    glyph.recalcBounds(font['glyf'])
    advance, _ = font['hmtx'][name]
    font['hmtx'][name] = (advance, getattr(glyph, 'xMin', 0))

def monogram_a():
    """Trace the separate A ink component, excluding P, wreath and heart."""
    image = Image.open(project / 'public/assets/ap-monogram.png').convert('RGBA')
    alpha = image.getchannel('A')
    width, height = image.size
    pixels = alpha.load()
    seen_pixels, components = set(), []
    for y in range(height):
        for x in range(width):
            if (x, y) in seen_pixels or pixels[x, y] < 128: continue
            queue, component = deque([(x, y)]), set()
            seen_pixels.add((x, y))
            while queue:
                point = queue.popleft()
                component.add(point)
                u, v = point
                for a, b in ((u-1,v), (u+1,v), (u,v-1), (u,v+1)):
                    if 0 <= a < width and 0 <= b < height and (a,b) not in seen_pixels and pixels[a,b] >= 128:
                        seen_pixels.add((a,b)); queue.append((a,b))
            components.append(component)
    ink = max(components, key=len)
    x_min, y_min = min(x for x,y in ink), min(y for x,y in ink)
    y_max = max(y for x,y in ink) + 1
    assert y_min < height * .1 and y_max < height * .65, 'A component must be isolated from P and ornaments'
    edges = {}
    def edge(start, end): edges.setdefault(start, []).append(end)
    for x,y in ink:
        if (x,y-1) not in ink: edge((x,y),(x+1,y))
        if (x+1,y) not in ink: edge((x+1,y),(x+1,y+1))
        if (x,y+1) not in ink: edge((x+1,y+1),(x,y+1))
        if (x-1,y) not in ink: edge((x,y+1),(x,y))
    loops=[]
    while edges:
        start=next(iter(edges)); current=start; points=[]
        while True:
            points.append(current)
            following=edges[current].pop()
            if not edges[current]: del edges[current]
            current=following
            if current == start: break
        if len(points)>8: loops.append(points)
    def rdp(points, epsilon=.55):
        if len(points)<3: return points
        (ax,ay),(bx,by)=points[0],points[-1]
        length=((bx-ax)**2+(by-ay)**2)**.5 or 1
        distances=[abs((by-ay)*x-(bx-ax)*y+bx*ay-by*ax)/length for x,y in points[1:-1]]
        largest=max(distances,default=0)
        if largest<=epsilon:return [points[0],points[-1]]
        split=distances.index(largest)+1
        return rdp(points[:split+1],epsilon)[:-1]+rdp(points[split:],epsilon)
    pen=TTGlyphPen(None)
    scale=font['OS/2'].sCapHeight/(y_max-y_min)
    def point(p): return ((p[0]-x_min)*scale+32,(y_max-p[1])*scale)
    for loop in loops:
        split=max(range(len(loop)),key=lambda i:(loop[i][0]-loop[0][0])**2+(loop[i][1]-loop[0][1])**2)
        clean=rdp(loop[:split+1])[:-1]+rdp(loop[split:]+[loop[0]])[:-1]
        pts=[point(p) for p in clean]
        if len(pts)<3:continue
        middle=lambda a,b:((a[0]+b[0])/2,(a[1]+b[1])/2)
        pen.moveTo(middle(pts[-1],pts[0]))
        for index, control in enumerate(pts): pen.qCurveTo(control,middle(control,pts[(index+1)%len(pts)]))
        pen.closePath()
    return pen.glyph()

# Replace the actual uppercase A outline with the monogram's A, rather than
# using the different A construction from the roundhand base font.
old_a_right=font['glyf']['A'].xMax
font['glyf']['A']=monogram_a()
font['glyf']['A'].recalcBounds(font['glyf'])
a_advance=font['glyf']['A'].xMax+32
font['hmtx']['A']=(a_advance,font['glyf']['A'].xMin)
accent_shift=font['glyf']['A'].xMax-old_a_right
for name, components in source_components.items():
    if not any(base=='A' for base,transform in components):continue
    pen=TTGlyphPen(None)
    font['glyf']['A'].draw(pen,font['glyf'])
    for base,transform in components:
        if base=='A':continue
        a,b,c,d,dx,dy=transform
        assert (a,b,c,d)==(1,0,0,1)
        font['glyf'][base].draw(TransformPen(pen,Transform(1,0,0,1,dx+shear*dy+accent_shift,dy)),font['glyf'])
    font['glyf'][name]=pen.glyph()
    font['glyf'][name].recalcBounds(font['glyf'])
    font['hmtx'][name]=(a_advance,font['glyf'][name].xMin)

# The base ampersand has large empty sidebearings. Tighten those independently
# of regular word spaces, preserving the other letters' spacing.
amp_name=font.getBestCmap()[ord('&')]
amp=font['glyf'][amp_name]
pen=TTGlyphPen(None)
amp.draw(TransformPen(pen,Transform(1,0,0,1,32-amp.xMin,0)),font['glyf'])
font['glyf'][amp_name]=pen.glyph()
font['glyf'][amp_name].recalcBounds(font['glyf'])
font['hmtx'][amp_name]=(font['glyf'][amp_name].xMax+32,32)

# Apply the same shear to attachment anchors for all Latin diacritics.
seen = set()
def transform_anchors(value):
    if value is None or id(value) in seen:
        return
    seen.add(id(value))
    if isinstance(value, (list, tuple)):
        for item in value: transform_anchors(item)
    elif isinstance(value, dict):
        for item in value.values(): transform_anchors(item)
    elif hasattr(value, '__dict__'):
        if hasattr(value, 'XCoordinate') and hasattr(value, 'YCoordinate'):
            value.XCoordinate = round(value.XCoordinate + shear * value.YCoordinate)
        for item in vars(value).values(): transform_anchors(item)
if 'GPOS' in font: transform_anchors(font['GPOS'].table)

names = font['name']
replacements = {
    1: 'AP Olive Script', 2: 'Regular',
    3: 'APOliveScript-Regular-1.100', 4: 'AP Olive Script Regular',
    5: 'Version 1.100', 6: 'APOliveScript-Regular',
    10: 'A wedding display derivative of Pinyon Script with a custom uppercase A traced from the AP monogram and tighter ampersand spacing. Base outlines by The PinyonScript Project Authors; adapted for Alwi and Pipit in 2026.',
    16: 'AP Olive Script', 17: 'Regular',
}
for record in list(names.names):
    if record.nameID in replacements:
        names.removeNames(nameID=record.nameID, platformID=record.platformID,
                          platEncID=record.platEncID, langID=record.langID)
for name_id, value in replacements.items():
    names.setName(value, name_id, 3, 1, 0x409)
    names.setName(value, name_id, 1, 0, 0)
font['head'].fontRevision = 1.1
font['post'].italicAngle = -18
if 'DSIG' in font: del font['DSIG']
# Old TrueType instructions do not apply to transformed outlines.
for table in ('fpgm', 'prep', 'cvt '):
    if table in font: del font[table]
ttf = out / 'APOliveScript-Regular.ttf'
font.save(ttf)
font.flavor = 'woff2'
font.save(out / 'APOliveScript-Regular.woff2')

license_url = 'https://raw.githubusercontent.com/SorkinType/Pinyon/91d502f9b3a98c210c54916c356caa534cdc4d70/OFL.txt'
with urllib.request.urlopen(license_url) as response:
    license_text = response.read()
(out / 'OFL.txt').write_bytes(license_text)

checked = TTFont(ttf)
chars = checked.getBestCmap()
required = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 &.,:;!?@#%+-/()\'"'
missing = [char for char in required if ord(char) not in chars]
assert not missing, missing
check_woff = TTFont(out / 'APOliveScript-Regular.woff2')
assert check_woff.getBestCmap() == chars
for name in ['Alwi & Pipit', 'Fahrezi Alwi Muhammad', 'Nur Rachma Puspitasari', 'Éléonore & João']:
    assert all(ord(c) in chars for c in name)
report = {'family': 'AP Olive Script', 'version': '1.100', 'encodedCharacters': len(chars),
          'glyphs': checked['maxp'].numGlyphs, 'missingRequiredCharacters': missing,
          'formats': ['TTF', 'WOFF2'], 'base': 'Pinyon Script (SIL Open Font License 1.1)',
          'changes': 'Uppercase A traced from the isolated monogram A; A accents rebuilt; ampersand sidebearings tightened; slant reduced; legacy hinting removed.',
          'scope': 'Latin alphabet, accented Latin, digits and punctuation; not an all-writing-systems font.'}
(out / 'font-validation.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
readme = '''# AP Olive Script

Font display kaligrafi untuk nama pasangan, terinspirasi monogram AP. Ini adalah font turunan Pinyon Script, bukan rekonstruksi persis atau alfabet baru yang digambar seluruhnya dari gambar AP.

Versi 1.100: A kapital dibentuk dari kontur A pada logo monogram, termasuk sapuan atas dan lengkungan bawah; huruf A beraksen dibangun ulang. Ruang kosong di kiri-kanan ampersand diperkecil. Kemiringan outline dasar dibuat lebih tegak, sidebearing dan titik penempatan aksen disesuaikan, hint lama dihapus. Kerning, ligature, dan seluruh karakter bawaan dipertahankan. Pada web, nama pasangan memakai word-spacing -0.1em.

- APOliveScript-Regular.ttf: instal di Windows/macOS atau aplikasi desain.
- APOliveScript-Regular.woff2: untuk web.
- specimen.html: pratinjau alfabet dan area mengetik; buka bersama file font pada folder ini.
- OFL.txt: lisensi SIL Open Font License 1.1, berlaku juga pada font turunan ini.
- font-validation.json: pemeriksaan cakupan dan format.

Mencakup A–Z, a–z, angka, tanda baca, serta Latin beraksen. Tidak mencakup semua aksara dunia. Daun dan hati tetap merupakan gambar logo, bukan bagian setiap huruf.

Dasar: https://github.com/SorkinType/Pinyon — Copyright 2022 The PinyonScript Project Authors. Outline asal bukan karya baru yang dibuat untuk proyek ini. Penyesuaian lokal untuk Alwi & Pipit, 2026.

Sumber aset dasar dalam proyek: public/assets/3683830e3bb3f1a2.ttf.
Sumber build: scripts/build-olive-font.py (dibundel terpisah dari dependensi runtime).
'''
(out / 'README.md').write_text(readme, encoding='utf-8')

specimen = '''<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AP Olive Script — Specimen</title><style>
@font-face{font-family:AP Olive Script;src:url('./APOliveScript-Regular.woff2') format('woff2');font-display:swap}*{box-sizing:border-box}body{margin:0;background:#f5f2e7;color:#35462b;font-family:Arial,sans-serif}.sheet{max-width:1100px;padding:48px 36px;margin:auto}header{border-bottom:1px solid #c9c7ab;padding-bottom:24px;margin-bottom:24px}h1{font-size:20px;letter-spacing:2px;margin:0 0 8px}p{font-size:13px;line-height:1.6;color:#6c765f}.script{font-family:AP Olive Script,cursive;font-weight:400;font-synthesis:none}.couple{font-size:clamp(66px,12vw,120px);line-height:1.6;text-align:center;margin:10px 0}.sample{font-size:55px;line-height:1.8;overflow-wrap:anywhere;white-space:pre-wrap}.label{font-size:11px;text-transform:uppercase;letter-spacing:2px;margin-top:30px}.name{font-size:clamp(35px,6vw,64px);line-height:1.8}textarea{width:100%;min-height:150px;padding:24px;background:#fffdf6;border:1px solid #c6c9b2;border-radius:16px;color:inherit;font-size:58px;line-height:1.5;resize:vertical}.note{border-top:1px solid #c9c7ab;margin-top:28px;padding-top:18px}@media(max-width:600px){.sheet{padding:24px 18px}.sample{font-size:36px}textarea{font-size:40px}}
</style><main class="sheet"><header><h1>AP OLIVE SCRIPT</h1><p>Regular · TTF + WOFF2 · Latin lengkap · Kemiringan disesuaikan untuk undangan</p></header><div class="couple script">Alwi &amp; Pipit</div><div class="label">Nama lengkap</div><div class="name script">Fahrezi Alwi Muhammad<br>Nur Rachma Puspitasari</div><div class="label">Huruf besar</div><div class="sample script">ABCDEFGHIJKLMNOPQRSTUVWXYZ</div><div class="label">Huruf kecil</div><div class="sample script">abcdefghijklmnopqrstuvwxyz</div><div class="label">Angka &amp; tanda baca</div><div class="sample script">0123456789 &amp; . , : ; ! ? @ # % + − / ( )</div><div class="label">Latin beraksen</div><div class="sample script">ÀÁÂÃÄÅ Ç ÉÈÊË ÍÌÎÏ Ñ ÓÒÔÕÖ ÚÙÛÜ Ý ÿ</div><div class="label">Coba ketik</div><textarea class="script" aria-label="Coba font nama pasangan">Alwi &amp; Pipit</textarea><p class="note">Turunan Pinyon Script di bawah SIL OFL 1.1. Gaya mendekati monogram; bukan salinan persis seluruh alfabet dari gambar dua huruf.</p></main></html>'''
(out / 'specimen.html').write_text(specimen, encoding='utf-8')
for filename in ('APOliveScript-Regular.ttf', 'APOliveScript-Regular.woff2', 'OFL.txt', 'README.md', 'specimen.html', 'font-validation.json'):
    shutil.copy2(out / filename, web / filename)

# Standalone preview of the font, rendered from the actual TTF.
im = Image.new('RGB', (1500, 1390), '#fcf9ef')
draw = ImageDraw.Draw(im)
draw.text((60, 30), 'AP OLIVE SCRIPT', font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 27), fill='#536142')
y = 105
for string, size in [('Alwi & Pipit',190),('Fahrezi Alwi Muhammad',105),('Nur Rachma Puspitasari',105),('ABCDEFGHIJKLMNOPQRSTUVWXYZ',72),('abcdefghijklmnopqrstuvwxyz',92),('0123456789 & . , : ; ! ? @ # + /',75),('Éléonore & João',100)]:
    face = ImageFont.truetype(str(ttf), size)
    draw.text((70,y), string, font=face, fill='#304329')
    y += round(size*1.6)
im.save(out / 'font-preview.png')
print(json.dumps(report, indent=2))
