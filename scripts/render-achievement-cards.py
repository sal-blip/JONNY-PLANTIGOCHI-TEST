"""Render portrait sharing cards using Plantigochi art and the achievement catalog."""
import argparse
import io
import json
import math
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--fonts', type=Path, default=Path('/usr/share/fonts/truetype/dejavu'))
args = parser.parse_args()
data = json.loads(subprocess.check_output(['node', 'scripts/render-achievement-art.mjs'], cwd=ROOT))
output = ROOT / 'public/social/achievements'
output.mkdir(exist_ok=True)

def source(path):
    return Image.open(ROOT / path).convert('RGBA')

def resize_image(image, size, pixel=False):
    result = image.copy()
    result.thumbnail(size, Image.Resampling.NEAREST if pixel else Image.Resampling.LANCZOS)
    if pixel and result.size == image.size:
        scale = min(size[0] / image.width, size[1] / image.height)
        result = image.resize((round(image.width*scale), round(image.height*scale)), Image.Resampling.NEAREST)
    return result

def center_image(card, image, box):
    left, top, right, bottom = box
    card.alpha_composite(image, (left+(right-left-image.width)//2, top+(bottom-top-image.height)//2))

def render_svg(svg, width):
    with TemporaryDirectory() as folder:
        path = Path(folder) / 'art.png'
        subprocess.run(
            ['inkscape', '--pipe', '--export-type=png', f'--export-width={width}', f'--export-filename={path}'],
            input=svg.encode(), stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, check=True,
        )
        return Image.open(io.BytesIO(path.read_bytes())).convert('RGBA')

def font(size, bold=False):
    suffix = '-Bold' if bold else ''
    return ImageFont.truetype(str(args.fonts / f'DejaVuSans{suffix}.ttf'), size)

def wrap(text, size, width):
    lines = ['']
    for word in text.split():
        candidate = ' '.join(filter(None, (lines[-1], word)))
        if lines[-1] and size.getlength(candidate)>width:
            lines.append(word)
        else:
            lines[-1] = candidate
    return '\n'.join(lines)

def star(draw, x, y, radius, color):
    points = [(x+math.cos(-math.pi/2+i*math.pi/5)*r, y+math.sin(-math.pi/2+i*math.pi/5)*r)
              for i, r in enumerate((radius, radius*.43)*5)]
    draw.polygon(points, fill=color)

def rounded_paste(card, image, box, radius):
    x, y, width, height = box
    fitted = ImageOps.fit(image, (width, height), Image.Resampling.NEAREST)
    mask = Image.new('L', (width,height))
    ImageDraw.Draw(mask).rounded_rectangle((0,0,width-1,height-1),radius,fill=255)
    card.paste(fitted, (x,y), mask)

keychain=source('public/art/welcome-device.webp')
keychain=resize_image(keychain.crop(keychain.getbbox()), (205,218))
camera=resize_image(source('src/art/iseed-share-camera.png'), (136,136), pixel=True)
sill=source('public/art/welcome-apartment.webp').crop((188,26,625,261))
photos=source('public/art/welcome-apartment.webp').crop((32,26,660,404))
specimens={}
for name,svg in data['specimens'].items():
    rendered=render_svg(svg,144)
    specimens[name]=rendered.crop(rendered.getbbox())

def feature(card, paint, achievement):
    artwork=(102,802,978,1220)
    paint.rounded_rectangle(artwork, 26, fill='#e4ebc6', outline='#98ac79', width=2)
    key=achievement['id']
    if key in data['boards']:
        paint.rounded_rectangle((175,813,905,1209), 20, fill='#c8d9a5', outline='#80946a', width=3)
        board=render_svg(data['boards'][key],113)
        center_image(card,resize_image(board,(676,376),pixel=True),(175,813,905,1209))
    elif key=='first-new-leaf':
        paint.ellipse((347,1158,733,1197),fill='#c4d2a8')
        center_image(card,resize_image(specimens['leaf'],(415,348),pixel=True),artwork)
    elif key=='first-plant-home':
        rounded_paste(card,sill,(109,809,862,404),20)
    elif key=='seed-collection':
        for index,name in enumerate(('monstera','prayer','cactus')):
            x=122+index*280
            paint.rounded_rectangle((x,844,x+276,1180),14,fill='#f8f4da',outline='#a6b78c',width=2)
            center_image(card,resize_image(specimens[name],(238,285),pixel=True),(x,840,x+276,1170))
    elif key=='windowsill-ribbons':
        rounded_paste(card,photos,(109,809,862,404),20)
        paint.polygon([(162,1045),(219,1045),(216,1184),(189,1164),(162,1184)], fill='#a97833')
        paint.polygon([(219,1045),(273,1045),(273,1184),(247,1164),(219,1184)], fill='#dba849')
        paint.ellipse((151,924,284,1057), fill='#f1d481', outline='#80572d', width=5)
        star(paint,217,991,37,'#8a5825')
        card.alpha_composite(camera,(815,1048))

for achievement in data['catalog'].values():
    card=Image.new('RGBA',(1080,1920),'#203e33')
    paint=ImageDraw.Draw(card)
    for y in range(card.height):
        shade=y/card.height
        paint.line((0,y,1080,y),fill=(30+int(shade*7),58+int(shade*11),49+int(shade*8)))
    for y in range(170,1830,76):
        for x in range(40+(y//76)%2*37,1080,76):
            paint.polygon([(x,y-3),(x+3,y),(x,y+3),(x-3,y)],fill='#4a6655')
    paint.rounded_rectangle((36,36,1044,1884),34,outline='#aa8c56',width=2)
    paint.text((77,140),'Plantigochi',font=font(54,True),fill='#f9efd4')
    card.alpha_composite(keychain,(811,84))
    paint.rounded_rectangle((74,510,1006,1452),32,fill='#f5e5b3',outline='#e6bd65',width=4)
    star(paint,126,580,18,'#8a5825')
    paint.text((156,560),'ACHIEVEMENT EARNED',font=font(28,True),fill='#694817')
    title=font(56,True)
    heading=wrap(achievement['title'],title,825)
    paint.multiline_text((107,666),heading,font=title,fill='#302e1d',spacing=0)
    feature(card,paint,achievement)
    caption=font(33)
    paint.multiline_text((111,1286),wrap(achievement['caption'],caption,818),font=caption,fill='#403724',spacing=9)
    paint.rounded_rectangle((74,1555,1006,1729),26,fill='#d6e6c5')
    paint.text((119,1592),'Play Plantigochi',font=font(45,True),fill='#233d2e')
    paint.text((120,1657),'Raise a plant and grow your own garden.',font=font(25),fill='#365440')
    card.convert('RGB').quantize(colors=160).save(output/(achievement['id']+'.png'),optimize=True)
