from pathlib import Path
import shutil
import json
import zipfile
import skia
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.svgLib.path import parse_path
from PIL import Image, ImageDraw, ImageFont

project = Path(__file__).resolve().parents[1]
web = project / 'public/fonts/ap-olive-script'
out = Path('C:/Users/fahrezialwi/Documents/Codex/2026-11-04/kit/outputs/ap-olive-script')
font = TTFont(web / 'APOliveScript-Regular.ttf')

# A connected script z with an ordinary baseline, without the old long loop.
pen = TTGlyphPen(None)
parse_path('M -20 630 C 100 790 180 835 300 785 C 370 745 480 745 600 800 L 650 780 C 520 600 300 290 140 70 C 300 125 360 100 460 95 C 540 90 610 120 680 200 L 705 185 C 630 80 550 -5 425 -10 C 325 -15 230 25 170 20 C 100 15 60 -15 20 -30 L -10 0 C 180 250 400 550 500 705 C 390 665 290 690 220 715 C 140 745 80 695 0 610 Z', Cu2QuPen(pen, 1.0))
font['glyf']['z'] = pen.glyph()
font['glyf']['z'].recalcBounds(font['glyf'])
font['hmtx']['z'] = (725, font['glyf']['z'].xMin)

original = TTFont(project / 'public/assets/3683830e3bb3f1a2.ttf')
for name in ('zacute', 'zcaron', 'zdotaccent'):
    source = original['glyf'][name]
    if not source.isComposite(): continue
    pen = TTGlyphPen(None)
    font['glyf']['z'].draw(pen, font['glyf'])
    for component in source.components:
        base, (a,b,c,d,dx,dy) = component.getComponentInfo()
        if base == 'z': continue
        font['glyf'][base].draw(TransformPen(pen, (1,0,0,1,dx-.29*dy,dy)), font['glyf'])
    font['glyf'][name] = pen.glyph()
    font['glyf'][name].recalcBounds(font['glyf'])
    font['hmtx'][name] = (725, font['glyf'][name].xMin)

def rename(f, bold=False):
    style = 'Bold' if bold else 'Regular'
    values = {1:'AP Olive Script',2:style,3:f'APOliveScript-{style}-1.200',
              4:f'AP Olive Script {style}',5:'Version 1.200',6:f'APOliveScript-{style}',
              16:'AP Olive Script',17:style}
    for name_id, value in values.items():
        f['name'].removeNames(nameID=name_id)
        f['name'].setName(value,name_id,3,1,0x409)
        f['name'].setName(value,name_id,1,0,0)
    f['head'].fontRevision = 1.2
    f['OS/2'].usWeightClass = 700 if bold else 400
    f['OS/2'].fsSelection = (f['OS/2'].fsSelection & ~(32|64)) | (32 if bold else 64)
    f['head'].macStyle = (f['head'].macStyle & ~1) | int(bold)

def save(f, style):
    f.flavor = None
    f.save(out / f'APOliveScript-{style}.ttf')
    f.flavor = 'woff2'
    f.save(out / f'APOliveScript-{style}.woff2')
    for ext in ('ttf','woff2'):
        shutil.copy2(out / f'APOliveScript-{style}.{ext}',web / f'APOliveScript-{style}.{ext}')

rename(font)
save(font,'Regular')
bold = TTFont(out / 'APOliveScript-Regular.ttf')

class SkiaPen(BasePen):
    def __init__(self, glyphset): super().__init__(glyphset); self.path=skia.Path()
    def _moveTo(self,p): self.path.moveTo(*p)
    def _lineTo(self,p): self.path.lineTo(*p)
    def _qCurveToOne(self,a,b): self.path.quadTo(*a,*b)
    def _curveToOne(self,a,b,c): self.path.cubicTo(*a,*b,*c)
    def _closePath(self): self.path.close()
    def _endPath(self): pass

glyphset=bold.getGlyphSet()
paint=skia.Paint(Style=skia.Paint.kStrokeAndFill_Style,StrokeWidth=36,StrokeJoin=skia.Paint.kRound_Join)
newglyphs={}
for name in bold.getGlyphOrder():
    source=SkiaPen(glyphset); glyphset[name].draw(source)
    expanded=skia.Path();paint.getFillPath(source.path,expanded)
    if not expanded.isEmpty(): expanded=skia.AsWinding(skia.Simplify(expanded))
    pen=TTGlyphPen(None);quad=Cu2QuPen(pen,1.0)
    iterator=skia.Path.Iter(expanded, False)
    def point(p):return (p.x(),p.y())
    for verb,pts in iterator:
        if verb==skia.Path.kMove_Verb:quad.moveTo(point(pts[0]))
        elif verb==skia.Path.kLine_Verb:quad.lineTo(point(pts[1]))
        elif verb==skia.Path.kQuad_Verb:quad.qCurveTo(point(pts[1]),point(pts[2]))
        elif verb==skia.Path.kCubic_Verb:quad.curveTo(*[point(p) for p in pts[1:]])
        elif verb==skia.Path.kConic_Verb:
            points=skia.Path.ConvertConicToQuads(*pts,iterator.conicWeight(),3)
            for i in range(1,len(points),2):quad.qCurveTo(point(points[i]),point(points[i+1]))
        elif verb==skia.Path.kClose_Verb:quad.closePath()
    newglyphs[name]=pen.glyph()
for name,glyph in newglyphs.items():
    bold['glyf'][name]=glyph;glyph.recalcBounds(bold['glyf'])
    advance,_=bold['hmtx'][name];bold['hmtx'][name]=(advance,getattr(glyph,'xMin',0))
rename(bold,True)
save(bold,'Bold')

# Exercise every mapped character in both actual TTF files with FreeType.
for style in ('Regular','Bold'):
    ttf=TTFont(out/f'APOliveScript-{style}.ttf')
    face=ImageFont.truetype(str(out/f'APOliveScript-{style}.ttf'),48)
    for cp in ttf.getBestCmap():face.getmask(chr(cp))
    assert len(ttf.getBestCmap())==757

im=Image.new('RGB',(1400,780),'#fcf9ef');draw=ImageDraw.Draw(im)
label=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',23)
for y,text,size in ((90,'Pipit & Alwi',170),(340,'Fahrezi Alwi Muhammad',100),(540,'Nur Rachma Puspitasari',100)):
    face=ImageFont.truetype(str(out/'APOliveScript-Bold.ttf'),size)
    if '&' in text:
        parts=text.split(' ');gap=face.getlength(' ')-size*.1
        width=sum(face.getlength(p) for p in parts)+gap*(len(parts)-1);x=(1400-width)/2
        for part in parts:draw.text((x,y),part,font=face,fill='#304329');x+=face.getlength(part)+gap
    else:draw.text((700,y),text,font=face,fill='#304329',anchor='mt')
draw.text((700,28),'AP OLIVE SCRIPT BOLD - z tanpa ekor panjang',font=label,fill='#6e785c',anchor='mt')
im.save(out/'bold-preview.png')
report={'version':'1.200','styles':['Regular 400','Bold 700'],'charactersPerStyle':757,
        'lowercaseZ':'Baseline z with no long descending loop; accented z rebuilt.',
        'bold':'Real expanded vector outlines, 36 font units total stroke expansion; no browser faux bold.'}
(out/'font-validation.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
shutil.copy2(out/'font-validation.json',web/'font-validation.json')
shutil.copy2(Path(__file__),out/'refine-and-bold-font.py')
print(json.dumps(report,indent=2))

