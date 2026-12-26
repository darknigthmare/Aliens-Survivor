"""Crop original 384px interaction masters into lossless per-view atlases."""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image,ImageChops

ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('masters',type=Path);args=parser.parse_args()
render=json.loads((args.masters/'render.json').read_text());assert len(render['records'])==672
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
groups={}
for record in render['records']:groups.setdefault((record['costume'],record['action'],record['direction']),[]).append(record)
atlases={};sprites=[]
for (costume,action,direction),records in groups.items():
    frames=[];tiles=[];unique={};height=2;width=0
    for r in sorted(records,key=lambda r:r['frame']):
        png=Path(r['path'])
        with Image.open(png) as raw:
            rgba=raw.convert('RGBA');assert rgba.size==(384,384);bounds=rgba.getchannel('A').getbbox();crop=rgba.crop(bounds)
            blank=Image.new('RGBA',(384,384));blank.paste(crop,bounds[:2])
            alpha=rgba.getchannel('A');assert blank.getchannel('A').tobytes()==alpha.tobytes(),png
            difference=ImageChops.difference(blank,rgba);mask=alpha.point(lambda x:255 if x else 0)
            assert all(ImageChops.multiply(difference.getchannel(channel),mask).getbbox() is None for channel in 'RGB'),png
            pixels=hashlib.sha256(crop.tobytes()).hexdigest()
            key=(crop.size,pixels)
            if key not in unique:
                unique[key]=(2,height);tiles.append((crop.copy(),2,height));height+=crop.height+4;width=max(width,crop.width+4)
            sx,sy=unique[key]
            frames.append({'frame':r['frame'],'sx':sx,'sy':sy,'sw':crop.width,'sh':crop.height,'dx':bounds[0],'dy':bounds[1],
                'pngSha256':sha(png),'pngRgbaSha256':hashlib.sha256(rgba.tobytes()).hexdigest(),'cropRgbaSha256':pixels,
                'alphaSha256':hashlib.sha256(alpha.tobytes()).hexdigest(),'visiblePixelsIdentical':True})
    atlas=Image.new('RGBA',(width,height))
    for crop,x,y in tiles:atlas.paste(crop,(x,y))
    target=ROOT/'assets/characters/nostromo_civilians/v150'/costume/action/(direction+'.webp');target.parent.mkdir(parents=True,exist_ok=True)
    atlas.save(target,format='WEBP',lossless=True,exact=True,method=6)
    with Image.open(target) as encoded:assert encoded.convert('RGBA').tobytes()==atlas.tobytes()
    info={'width':width,'height':height,'frames':[{k:f[k] for k in ('frame','sx','sy','sw','sh','dx','dy')} for f in frames]};atlases.setdefault(costume,{}).setdefault(action,{})[direction]=info
    sprites.append({'path':target.relative_to(ROOT).as_posix(),'sha256':sha(target),'bytes':target.stat().st_size,
        'dimensions':[width,height],'decodedRgbaSha256':hashlib.sha256(atlas.tobytes()).hexdigest(),'pixelIdentical':True,'frames':frames})
(ROOT/'prototype/civilian-interaction-atlas.mjs').write_text('// Original full-body volumes. Crops preserve the common 384px waist plane.\nexport const CIVILIAN_INTERACTION_ATLAS='+json.dumps(atlases,separators=(',',':'))+';\n')
sources=['masters/nostromo-civilians/render_v150.py','masters/nostromo-civilians/render_v149.py','masters/nostromo-civilians/render_v148.py','scripts/export_civilian_interactions_v150.py','data/civilian-views.v148.json','data/civilian-locomotion.v149.json']
data={'version':'v1.50','classification':'original_full_body_interaction_volumes','productionReady':False,'artisticApproval':False,
    'balanceChanged':False,'saveFormatChanged':False,'sourceImageFilesChanged':False,
    'sources':[{'path':p,'sha256':sha(ROOT/p)} for p in sources],'camera':render['camera'],
    'costumes':list(atlases),'actions':render['actions'],'headings':list(next(iter(next(iter(atlases.values())).values()))),
    'frames':7,'renders':672,'atlases':96,'bytes':sum(s['bytes'] for s in sprites),
    'decodedBytesAllAtlases':sum(s['dimensions'][0]*s['dimensions'][1]*4 for s in sprites),
    'proofs':render['proofs'],'runtime':{'actions':'prototype/civilian-actions.mjs','source':'prototype/civilian-interactions.mjs','imageLimit':12,'byteLimit':16*1024*1024},
    'props':'Portable sas/relay control with grip/button, and blue archive cartridge. Original game interpretations, not certified film props.',
    'scope':'Three successful-action core hooks and a visual head cover derived from the actual F79 Big Chap stalker windup/charge, or existing Warrior windup/recover. No defensive bonus or interaction-radius change. Full-body source replaces old legs/torso once; moving or firing resumes the normal rig.',
    'pixelProof':'All 672 source alpha planes and every nontransparent source RGBA pixel reconstruct exactly from crops; hidden RGB outside the alpha bounds is not retained. WebP decoded atlas pixels equal packed master pixels. Repeated return poses share identical crop rectangles.',
    'limits':['The portable controller is held near the hands; it does not pretend to touch a door texture from the existing 48/88px activation radii.',
        'No weapon is baked into the interaction body; hands are free during the cosmetic gesture, then normal carried artwork resumes.',
        'WeakMap cues are transient: saves retain successful door/cache/relay results and restore a neutral cosmetic pose.',
        'Original generic anatomy and adapted costume materials; artistic 1:1 approval and actor likeness are not certified.',
        'Cache counters bound retained application Image references, not browser/GPU-managed memory.'],
    'sprites':sprites}
(ROOT/'data/civilian-interactions.v150.json').write_text(json.dumps(data,indent=2)+'\n')
print(f'Exported96 lossless atlases /672 frames, {data["bytes"]:,} bytes; repeated crops deduplicated; alpha/visible reconstruction and atlas RGBA exact.')
