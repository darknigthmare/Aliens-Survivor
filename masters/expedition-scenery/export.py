"""Export original material sheets and orthographic props for the expedition maps."""
from pathlib import Path
import hashlib,json
import numpy as np
from scipy import ndimage
from PIL import Image,ImageOps

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
BASE=ROOT/'assets/worlds/expedition'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
sheets={'installations':['roof','processor','derelict',None,'rib','tank','rock','ruin','furnace'],
        'furniture':['bed','bunk','table','console','pod','generator','tree','wheat','statue'],
        'pilot':['pilot'],'terrain':['basalt','fossil','meadow','slag']}
records=[]
for sheet,names in sheets.items():
    src=HERE/(sheet+'.png')
    original=Image.open(src).convert('RGBA')
    cols=int(len(names)**0.5)
    for i,name in enumerate(names):
        if not name:continue
        x,y=i%cols,i//cols
        box=(round(x*original.width/cols),round(y*original.height/cols),
             round((x+1)*original.width/cols),round((y+1)*original.height/cols))
        tile=original.crop(box)
        if sheet=='terrain':
            # Trim the dividing line. Alternating mirror edges keep the four repeats continuous.
            tile=ImageOps.crop(tile,border=4).resize((192,192),Image.Resampling.LANCZOS)
            out=Image.new('RGBA',(384,384));out.paste(tile,(0,0));out.paste(ImageOps.mirror(tile),(192,0))
            out.paste(ImageOps.flip(out.crop((0,0,384,192))),(0,192));typ='terrain'
        else:
            a=np.array(tile.getchannel('A'));labels,num=ndimage.label(a>16)
            sizes=np.bincount(labels.ravel());sizes[0]=0
            keep=np.nonzero(sizes>=max(280,sizes.max()*.035))[0]
            a[~np.isin(labels,keep)]=0
            tile.putalpha(Image.fromarray(a))
            bounds=tile.getbbox()
            tile=tile.crop(bounds);tile.thumbnail((432,432),Image.Resampling.LANCZOS)
            out=ImageOps.expand(tile,border=2,fill=(0,0,0,0));typ='props'
        path=BASE/typ/(name+'.png');path.parent.mkdir(parents=True,exist_ok=True);out.save(path,optimize=True)
        records.append({'pose':name,'path':str(path.relative_to(ROOT)),'sizePx':list(out.size),'pivotXY':[.5,.5],
                        'sha256':sha(path),'master':str(src.relative_to(ROOT)),'masterSha256':sha(src)})
manifest={'version':'1.14','entity':'expedition_scenery','generator':str(Path(__file__).resolve().relative_to(ROOT)),
          'artStatus':'Original game reconstructions. Geometry and prop projection are interpolated; colors and wear are artistic choices.',
          'references':['https://propstore.com/product/alien-1979/space-jockey-plaster-maquette/','https://freeleaguepublishing.com/games/alien/','docs/art/HADLEY_WORLD.md','docs/art/WORLD_SITES.md'],'sprites':records}
(ROOT/'data/expedition-scenery.v114.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n')
