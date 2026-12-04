"""Articulate the dorsal master around the thorax and export registered RGBA frames."""
from pathlib import Path
from math import cos, sin, radians
import numpy as np
from PIL import Image, ImageDraw
from scipy.interpolate import CubicSpline
from scipy.spatial import cKDTree
from scipy.ndimage import map_coordinates

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[2]/'assets/enemies/xeno_facehugger/romulus_2024'
OUT.mkdir(parents=True,exist_ok=True)
# Landmarks are measured in the half-scale working drawing. The input has only
# three finger pairs. Add two independently articulated inner digits from the
# same sculpt before rigging the eight-finger dorsal silhouette.
digits = [
    [(585,143),(618,63),(678,20),(748,29)],
    [(612,165),(668,99),(737,69),(827,78)],
    [(623,184),(694,149),(759,131),(871,141)],
    [(630,201),(714,185),(780,179),(875,198)],
    [(625,248),(692,264),(771,278),(875,250)],
    [(610,270),(677,326),(747,352),(852,331)],
    [(591,283),(643,346),(698,380),(795,378)],
    [(587,289),(619,379),(668,419),(746,415)],
]
tail = [(438,218),(365,227),(296,214),(231,187),(155,155),(89,168),
        (42,196),(17,245),(21,304),(48,351),(72,373)]

def extra_digit(image, outline, origin, pivot, degrees):
    alpha=Image.new('L',image.size)
    ImageDraw.Draw(alpha).polygon(outline,fill=255)
    piece=image.copy()
    piece.putalpha(Image.fromarray(np.minimum(np.asarray(alpha),np.asarray(image.getchannel('A')))))
    # PIL expects destination-to-source coefficients, including the new socket.
    angle=radians(degrees)
    ix,iy=origin
    ox,oy=pivot
    coeff=(cos(angle),sin(angle),ix-cos(angle)*ox-sin(angle)*oy,
           -sin(angle),cos(angle),iy+sin(angle)*ox-cos(angle)*oy)
    return piece.transform(image.size,Image.Transform.AFFINE,coeff,Image.Resampling.BICUBIC)

def dorsal():
    image=Image.open(HERE/'dorsal.webp').convert('RGBA').resize((890,445),Image.Resampling.LANCZOS)
    upper=extra_digit(image,[(607,161),(644,162),(685,135),(744,116),(820,110),(880,124),(889,152),
                             (832,155),(759,153),(698,173),(648,207),(613,211)],
                      (623,184),(629,202),11)
    lower=extra_digit(image,[(598,258),(625,272),(671,301),(711,322),(753,335),(825,337),
                             (864,315),(872,339),(835,365),(761,371),(701,363),(659,346),(604,300)],
                      (610,270),(596,283),10)
    upper.alpha_composite(lower)
    upper.alpha_composite(image)
    return upper


def curled():
    art=Image.open(HERE/'coiled.webp').convert('RGBA').resize((675,450),Image.Resampling.LANCZOS)
    # Fourth upper finger, laid beneath the three visible joints on the source.
    extra=extra_digit(art,[(392,130),(444,105),(508,99),(558,109),(601,133),(630,174),
                          (630,208),(608,188),(563,161),(522,147),(475,150),(443,185),(396,189)],
                      (416,156),(429,181),4)
    extra.alpha_composite(art)
    return extra

def curve(points, samples=600):
    pts=np.array(points)
    lengths=np.r_[0,np.hypot(*np.diff(pts,axis=0).T).cumsum()]
    return CubicSpline(lengths/lengths[-1],pts)(np.linspace(0,1,samples))

def straight_tail(stage):
    offset=np.array([155,172])
    # Resample the real sculpt around the centreline, depositing the original
    # transverse texture at the same fraction of the length of an extended tail.
    defined=curve(tail)
    u=np.linspace(0,1,len(defined))
    stretched=np.transpose([438-555*u,218+40*np.sin(np.pi*u)**2-18*np.sin(2*np.pi*u)*u])
    y,x=np.mgrid[0:810,0:1200]
    pts=np.array([x.ravel(),y.ravel()]).T-offset
    dist,j=cKDTree(stretched).query(pts)
    active=dist<42
    dest_tan=np.gradient(stretched,axis=0)
    src_tan=np.gradient(defined,axis=0)
    for tangent in [dest_tan,src_tan]:
        tangent/=np.linalg.norm(tangent,axis=1)[:,None]
    def normal(t): return np.c_[-t[:,1],t[:,0]]
    rel=pts[active]-stretched[j[active]]
    transverse=np.sum(rel*normal(dest_tan[j[active]]),axis=1)
    along=np.sum(rel*dest_tan[j[active]],axis=1)
    query=defined[j[active]]+transverse[:,None]*normal(src_tan[j[active]])+along[:,None]*src_tan[j[active]]+offset
    src=np.asarray(stage.convert('RGBa'))
    out=np.zeros_like(src)
    for c in range(4):
        values=map_coordinates(src[:,:,c],[query[:,1],query[:,0]],order=1,mode='constant')
        out[:,:,c].flat[np.flatnonzero(active)]=values
    layer=Image.frombytes('RGBa',stage.size,out.tobytes()).convert('RGBA')
    # At the tail socket the new texture extends behind the overlapping body.
    body=stage.copy()
    alpha=np.asarray(body.getchannel('A')).copy()
    alpha[:,:155+424]=0
    body.putalpha(Image.fromarray(alpha))
    layer.alpha_composite(body)
    return layer

def walk_pose(phase):
    art=dorsal()
    y,x=np.mgrid[0:445,0:890]
    # Assign one mask to each continuous articulated finger. Skin at their shared
    # sockets stays on the fixed thorax, covering the joins after rotation.
    points=np.array([x.ravel(),y.ravel()]).T
    paths=[curve(finger,samples=200) for finger in digits]
    distances=np.stack([cKDTree(path).query(points)[0] for path in paths],axis=1)
    owners=distances.argmin(axis=1).reshape(y.shape)
    move=np.asarray(art.getchannel('A'))
    angles={'feel':[-1,1,-1,1,0,-1,1,0], 'step':[6,-4,4,-3,3,-4,4,-5],
            'pass':[2,-2,2,-1,1,-2,2,-2], 'leap':[8,6,3,1,-1,-3,-5,-7]}[phase]
    stage=Image.new('RGBA',(1200,810))
    for i,(base,*rest) in enumerate(digits):
        mask=(owners==i)&(x>base[0]-12)
        limb=art.copy()
        limb.putalpha(Image.fromarray(np.where(mask,move,0).astype(np.uint8)))
        plane=Image.new('RGBA',stage.size)
        plane.alpha_composite(limb,(155,172))
        pivot=(base[0]+155,base[1]+172)
        stage.alpha_composite(plane.rotate(-angles[i],Image.Resampling.BICUBIC,center=pivot))
    fixed=art.copy()
    boundary=np.take([p[0][0] for p in digits],owners)
    # Preserve sockets and avoid hard vertical cuts at their bases.
    fade=np.clip((boundary+26-x)/18,0,1)
    fixed.putalpha(Image.fromarray((move*fade).astype('uint8')))
    stage.alpha_composite(fixed,(155,172))
    if phase=='leap': stage=straight_tail(stage)
    return stage

def pose(phase):
    if phase in ('brace','clasp'):
        source=curled()
        stage=Image.new('RGBA',(1200,810))
        if phase=='clasp':
            # Wrap the distal phalanges back around an oval head. The soft hand
            # folds further at the tips than at the unmoving dorsal joint.
            xx,yy=np.meshgrid(np.arange(source.width),np.arange(source.height))
            bend=np.clip((xx-398)/230,0,1)**1.6
            sx=xx+53*bend
            sy=218+(yy-218)*(1+.57*bend)
            src=np.asarray(source.convert('RGBa'))
            planes=[map_coordinates(src[:,:,i],[sy,sx],order=1,mode='constant') for i in range(4)]
            payload=np.stack(planes,axis=-1).astype('uint8').tobytes()
            source=Image.frombytes('RGBa',source.size,payload).convert('RGBA')
        size=(610,406) if phase=='brace' else (546,388)
        # Align the centre of the hand, separately from its compressed tail.
        stage.alpha_composite(source.resize(size,Image.Resampling.LANCZOS),
                              (750-round(398*size[0]/675),405-round(218*size[1]/450)))
    else:
        stage=walk_pose(phase)
    return stage.resize((480,324),Image.Resampling.LANCZOS)

for phase in ['feel','pass','step','brace','leap','clasp']:
    pose(phase).save(OUT/(phase+'.png'),optimize=True)
