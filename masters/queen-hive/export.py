"""Export the hive plates and catalogue them alongside the eight-way Queen renders.

With Python 3 + Pillow run this after render_queen.py (see the art notes).
The geometry source and every raster master travel inside the v1.17 art pack.
"""
from hashlib import sha256
import json
from pathlib import Path

from PIL import Image, ImageOps

SOURCE = Path(__file__).resolve().parent
ROOT = SOURCE.parents[1]
MATERIALS = ROOT / 'assets/environment/queen_hive'
PROPS = ROOT / 'assets/props/queen_hive'
VFX = ROOT / 'assets/vfx/queen_hive'
ACTORS = ROOT / 'assets/enemies/queen_1986'
FILTER = Image.Resampling.LANCZOS
DIRECTIONS = ('east','southeast','south','southwest','west','northwest','north','northeast')
POSES = ('guard','step','coil','lunge')
RECORDS = []


def relative(path):
    return path.relative_to(ROOT).as_posix()


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def record(asset_id, path, master, **extra):
    with Image.open(path) as im:
        size = list(im.size)
    RECORDS.append({
        'id': asset_id, 'path': relative(path), 'sizePx': size, 'pivotXY': [0.5, 0.5],
        'sha256': digest(path), 'master': relative(master), 'masterSha256': digest(master), **extra,
    })


def quadrants(sheet):
    width,height=sheet.size
    for top,bottom in [(0,height//2),(height//2,height)]:
        for left,right in [(0,width//2),(width//2,width)]:
            yield sheet.crop((left,top,right,bottom))


def feather_seam(image, width):
    end = image.width-width
    out = image.crop((0,0,end,image.height))
    for x in range(width):
        t=x/(width-1)
        t=t*t*(3-2*t)
        a=image.crop((end+x,0,end+x+1,image.height))
        b=image.crop((x,0,x+1,image.height))
        out.paste(Image.blend(a,b,t),(x,0))
    return out


def tile(image, name):
    tile=image.crop((4,4,image.width-4,image.height-4))
    if name=='deck':
        # Match the original plate spacing and keep the paint and bolts crisp.
        quarter=tile.resize((128,128),FILTER)
        strip=Image.new('RGB',(256,128))
        strip.paste(quarter);strip.paste(ImageOps.mirror(quarter),(128,0))
        out=Image.new('RGB',(256,256))
        out.paste(strip);out.paste(ImageOps.flip(strip),(0,128))
    else:
        transpose=Image.Transpose.TRANSPOSE
        tile=feather_seam(tile,60).transpose(transpose)
        out=feather_seam(tile,60).transpose(transpose).resize((256,256),FILTER)
        out.paste(out.crop((0,0,1,256)),(255,0))
        out.paste(out.crop((0,0,256,1)),(0,255))
    return out.convert('RGBA')


def cutout(image, max_size):
    # The source is already transparent. Trim the invisible padding without
    # clipping the semi-transparent jet or introducing an opaque matte.
    solid=image.getchannel('A').point(lambda a: 255 if a>=12 else 0)
    left,top,right,bottom=solid.getbbox()
    image=image.crop((max(0,left-4),max(0,top-4),min(image.width,right+4),min(image.height,bottom+4)))
    image.thumbnail(max_size,FILTER)
    return image


def export_plates():
    for path in (MATERIALS,PROPS,VFX,ACTORS):
        path.mkdir(parents=True,exist_ok=True)
    master=SOURCE/'materials.webp'
    for name,cell in zip(('resin','grating','deck','nest'),quadrants(Image.open(master).convert('RGB'))):
        path=MATERIALS/(name+'.png')
        tile(cell,name).save(path,optimize=True)
        record(name,path,master,repeat=True)
    master=SOURCE/'fixtures.webp'
    for name,cell in zip(('eggsClosed','eggsOpen','conduit','steam'),quadrants(Image.open(master).convert('RGBA'))):
        path=(VFX if name=='steam' else PROPS)/(name+'.png')
        result=cutout(cell,(300,300))
        if name.startswith('eggs'):
            # Both nest states share the same floor contact and swappable canvas.
            base=Image.new('RGBA',(320,320))
            base.alpha_composite(result,((320-result.width)//2,310-result.height))
            result=base
        result.save(path,optimize=True)
        record(name,path,master)
    master=SOURCE/'sac.webp'
    path=PROPS/'ovipositor.png'
    cutout(Image.open(master).convert('RGBA'),(512,256)).save(path,optimize=True)
    record('ovipositor',path,master)
    Image.open(SOURCE/'chamber.webp').save(ROOT/'assets/briefing/queen-hive.webp',quality=88,method=6)


def export_queen(renders):
    for pose in POSES:
        for direction in DIRECTIONS:
            stem=pose if direction=='east' else pose+'_'+direction
            src=renders/(stem+'.png')
            path=ACTORS/(stem+'.png')
            sprite=Image.open(src).convert('RGBA')
            # Blender includes the source path and render time in PNG metadata.
            invisible=sprite.getchannel('A').point(lambda value: 255 if value==0 else 0)
            sprite.paste((0,0,0,0),(0,0),invisible)
            sprite.info.clear()
            sprite.save(path,optimize=True)
            record(stem,path,SOURCE/'render_queen.py',facing=direction,pose=pose)


def write_manifest():
    manifest={
        'batch':'queen-hive',
        'status':'integrated_reconstruction',
        'reference':'docs/art/QUEEN_HIVE.md',
        'generator':relative(SOURCE/'export.py'),
        'generatorSha256':digest(SOURCE/'export.py'),
        'files':[
            'docs/art/QUEEN_HIVE.md','assets/briefing/queen-hive.webp','masters/queen-hive/chamber.webp',
            'assets/audio/hive-control.wav','masters/hive-audio/export.py','prototype/field-audio.mjs',
            'prototype/field-fx.mjs','prototype/field-cues.mjs','docs/art/FIELD_AUDIO_FX.md',
        ],
        'sprites':RECORDS,
    }
    (ROOT/'data/queen-hive.v117.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')


if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('renders',type=Path,help='Directory produced by render_queen.py')
    opts=parser.parse_args()
    export_plates()
    export_queen(opts.renders)
    write_manifest()
