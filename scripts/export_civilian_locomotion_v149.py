"""Encode original Blender footwork as lossless WebP (Pillow: authoring only)."""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('masters',type=Path)
args=parser.parse_args()
render=json.loads((args.masters/'render.json').read_text())
assert len(render['records'])==192
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
sprites=[]
for source in render['records']:
    png=Path(source['path']);relative=png.relative_to(args.masters).with_suffix('.webp')
    target=ROOT/'assets/characters/nostromo_civilians/v149'/relative
    target.parent.mkdir(parents=True,exist_ok=True)
    with Image.open(png) as master:
        rgba=master.convert('RGBA');rgba.save(target,format='WEBP',lossless=True,exact=True,method=6)
        with Image.open(target) as encoded:
            assert encoded.convert('RGBA').tobytes()==rgba.tobytes(),target
        sprites.append({'pose':source['pose'],'direction':source['direction'],
            'path':target.relative_to(ROOT).as_posix(),'sha256':sha(target),'bytes':target.stat().st_size,
            'dimensions':list(rgba.size),'pngMaster':relative.with_suffix('.png').as_posix(),
            'pngMasterSha256':sha(png),'decodedRgbaSha256':hashlib.sha256(rgba.tobytes()).hexdigest(),
            'decodedPixelsIdentical':True,'alphaBounds':list(rgba.getchannel('A').getbbox())})
sources=['masters/nostromo-civilians/render_v149.py','masters/nostromo-civilians/render_v148.py','data/civilian-views.v148.json']
data={'version':'v1.49','classification':'original_3d_lateral_and_backward_footwork',
    'productionReady':False,'artisticApproval':False,'balanceChanged':False,'saveFormatChanged':False,
    'sourceImageFilesChanged':False,'sources':[{'path':p,'sha256':sha(ROOT/p)} for p in sources],
    'references':'Frozen F79 clothing references described in data/civilian-carried-art.v147.json; the footwork is an original mechanical interpretation, not a sampled film animation.',
    'camera':render['camera'],'costumes':['nostromo_dallas','nostromo_brett','nostromo_parker','nostromo_lambert'],
    'motions':render['motions'],'headings':['east','southeast','south','southwest','west','northwest','north','northeast'],
    'frames':8,'torsoViews':'Existing v148 independent costume views, hands and carried fittings preserved.',
    'runtime':{'source':'prototype/civilian-views.mjs','selection':'prototype/marine.mjs',
        'frameDurationTravelUnits':5,'lateralSectorDegrees':[45,135],'backwardSectorDegrees':[135,180],
        'imageLimit':24,'tintSurfaceLimit':16,'tintDimensions':[256,256],'retainedDecodedBytesLimitEstimate':18350080},
    'rig':{'upperLegLength':.47,'lowerLegLength':.43,'plantedFraction':.625,
        'minimumLateralAnkleSeparation':.18,'stanceSoleBottomMetres':.0075,
        'contacts':render['contacts']},
    'masters':'Original geometry generator and frozen v148 material definitions tracked. Reproducible intermediate PNGs remain outside the game package.',
    'losslessProof':'Every WebP was decoded to RGBA and compared byte-for-byte against its PNG immediately after encoding; 192/192 identical.',
    'limits':['Eight discrete camera headings and eight appuis per cycle; diagonal travel selects one of three authored cycles with a separately oriented pelvis.',
        'Original generic anatomy and shared trousers; actor likeness and absolute 1:1 motion fidelity are not certified.',
        'Foot contacts are validated against the rig support plane; no terrain IK or absolute world-space foot locking is implemented.',
        'Counters bound application-retained references, not browser/GPU-managed memory.'],
    'sprites':sprites}
(ROOT/'data/civilian-locomotion.v149.json').write_text(json.dumps(data,indent=2)+'\n')
print(f'Exported {len(sprites)} views; {sum(s["bytes"] for s in sprites):,} bytes; 192/192 RGBA-identical.')
