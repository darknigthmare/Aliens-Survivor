"""Pack v152 contact reaches and frozen v151 neutral returns losslessly."""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image,ImageChops
ROOT=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser(description=__doc__);p.add_argument('renders',type=Path);p.add_argument('neutral',type=Path);args=p.parse_args()
render=json.loads((args.renders/'render.json').read_text());neutral=json.loads((args.neutral/'render.json').read_text())
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
new={(r['costume'],r['action'],r['direction'],r['frame']):r for r in render['records']};old={(r['costume'],r['action'],r['direction'],r['frame']):r for r in neutral['records']}
atlases={};sprites=[];anchors={};mapping=[0,1,3,3,3,1,0]
for costume in ('nostromo_dallas','nostromo_brett','nostromo_parker','nostromo_lambert'):
 for action in ('door','pickup'):
  for direction in ('east','southeast','south','southwest','west','northwest','north','northeast'):
   frames=[];tiles=[];unique={};height=2;width=0;source_proofs=[]
   for frame,source in enumerate(mapping):
    r=(old if source==0 else new)[costume,action,direction,source];source_path=Path(r['path'])
    with Image.open(source_path) as raw:
     rgba=raw.convert('RGBA');assert rgba.size==(384,384);bounds=rgba.getchannel('A').getbbox();crop=rgba.crop(bounds);pixels=hashlib.sha256(crop.tobytes()).hexdigest();key=(crop.size,pixels)
     blank=Image.new('RGBA',(384,384));blank.paste(crop,bounds[:2]);assert blank.getchannel('A').tobytes()==rgba.getchannel('A').tobytes()
     diff=ImageChops.difference(blank,rgba);mask=rgba.getchannel('A').point(lambda x:255 if x else 0);assert all(ImageChops.multiply(diff.getchannel(c),mask).getbbox() is None for c in 'RGB')
     if key not in unique:unique[key]=(2,height);tiles.append((crop.copy(),2,height));height+=crop.height+4;width=max(width,crop.width+4)
     sx,sy=unique[key];frames.append({'frame':frame,'sx':sx,'sy':sy,'sw':crop.width,'sh':crop.height,'dx':bounds[0],'dy':bounds[1]});source_proofs.append({'frame':frame,'sourceFrame':source,'sha256':sha(source_path),'alphaSha256':hashlib.sha256(rgba.getchannel('A').tobytes()).hexdigest(),'visiblePixelsIdentical':True})
   atlas=Image.new('RGBA',(width,height))
   for crop,x,y in tiles:atlas.paste(crop,(x,y))
   target=ROOT/'assets/characters/nostromo_civilians/v152/contacts'/costume/action/(direction+'.webp');target.parent.mkdir(parents=True,exist_ok=True);atlas.save(target,format='WEBP',lossless=True,exact=True,method=6)
   with Image.open(target) as encoded:assert encoded.convert('RGBA').tobytes()==atlas.tobytes()
   info={'width':width,'height':height,'frames':frames,'contactPixel':new[costume,action,direction,3]['contactPixel']};atlases.setdefault(costume,{}).setdefault(action,{})[direction]=info
   anchors.setdefault(action,{})[direction]=[(info['contactPixel'][0]-192)*56/384,(info['contactPixel'][1]-192)*56/(384*.9063077870366499)]
   sprites.append({'path':target.relative_to(ROOT).as_posix(),'sha256':sha(target),'bytes':target.stat().st_size,'dimensions':[width,height],'decodedRgbaSha256':hashlib.sha256(atlas.tobytes()).hexdigest(),'sources':source_proofs})
(ROOT/'prototype/civilian-contact-atlas-v152.mjs').write_text('// Original v152 contact volumes; frame 0/6 reuse the frozen v151 neutral pixels.\nexport const CIVILIAN_CONTACT_ATLAS='+json.dumps(atlases,separators=(',',':'))+';\nexport const CIVILIAN_CONTACT_OFFSETS='+json.dumps(anchors,separators=(',',':'))+';\n')
sources=['masters/nostromo-civilians/render_v152.py','masters/nostromo-civilians/render_v151.py','masters/nostromo-civilians/render_v150.py','masters/nostromo-civilians/render_v149.py','masters/nostromo-civilians/render_v148.py','scripts/export_civilian_contacts_v152.py']
data={'version':'v1.52','classification':'original_contact_poses_from_frozen_costumes','productionReady':False,'artisticApproval':False,'sources':[{'path':x,'sha256':sha(ROOT/x)} for x in sources],'camera':render['camera'],'skinSSS':render['skinSSS'],'costumes':list(atlases),'actions':['door','pickup'],'headings':list(anchors['door']),'frames':7,'newRenders':len(new),'atlases':len(sprites),'bytes':sum(s['bytes'] for s in sprites),'contactFrames':[2,3,4],'timingTicks':[0,5,11,18,26,34,41],'frameMapping':mapping,'anchorsAtNative56px':anchors,'proofs':render['proofs'],'runtime':{'source':'prototype/civilian-contacts.mjs','render':'prototype/civilian-interactions.mjs','maxApproachPixels':60,'maxApproachTicks':30,'commitAge':18,'contactTicks':42,'imageLimitShared':12,'byteLimitShared':16777216},'geometryChanges':'Portable props omitted from new contact renders only. Arms, trousers, torso, costume materials, camera and Cycles skin SSS reuse frozen sources. Frames 2/3/4 share a held contact pose.','limits':['Original game interpretation; no actor likeness or film fidelity certified.','Two-dimensional fingertip anchor uses rendered projection; no live 3D inverse kinematics.','Only the route to a reachable stand point is automated; no pathfinding or collision bypass.','Unreachable interactions retain their original immediate portable control.','Cache counters bound retained Image references, not browser or GPU memory.'],'sprites':sprites}
(ROOT/'data/civilian-contacts.v152.json').write_text(json.dumps(data,indent=2)+'\n');print('Exported',len(sprites),'lossless contact atlases;',data['bytes'],'bytes')
