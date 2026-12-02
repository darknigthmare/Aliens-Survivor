"""Render reusable USCM body layers around the pelvis on an east-facing 512px canvas.

Run from any directory with Python, Pillow and NumPy. Inputs are the original
Marine sprite PNGs and the painted leg-parts atlas next to this file.
"""
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
MARINE = ROOT / 'assets/characters/colonial_marine_original/aliens_1986'
LAYERS = MARINE / 'layers'
PARTS = Path(__file__).with_name('colonial_marine_leg_parts.png')
SIDE = 512

# Coordinates are relative to the 440x270 tracing window of the v1.11/1.12 art.
# The line follows the real lower edges of the pack, pouch, armor, cuff and glove.
BACK = [(0,143),(103,143),(112,140),(120,140),(119,147),(116,152),
        (112,156),(110,161),(110,167),(112,175),(112,183),(113,194),
        (117,199),(144,199),(149,196),(150,191),(161,194),(174,196),(182,199)]
M41A = BACK + [(192,204),(201,209),(213,213),(228,215),(238,214),
              (246,212),(254,206),(260,199),(264,190),(270,179),
              (276,172),(286,172),(299,169),(302,160),(312,157),
              (370,157),(440,144)]
UNARMED = BACK + [(191,205),(202,210),(215,213),(226,212),(234,207),
                 (239,199),(244,191),(252,188),(264,185),(274,181),
                 (281,178),(289,175),(302,152),(440,150)]
PACK_M240 = [(0,143),(83,143),(90,140),(99,140),(97,148),(94,152),
             (92,157),(92,173),(93,182),(94,194),(97,200),(121,200),
             (128,197),(130,192),(140,195),(152,196),(162,199)]
M240 = PACK_M240 + [(171,205),(183,211),(191,215),(204,215),(215,214),
                    (224,209),(233,203),(240,195),(247,187),(252,177),
                    (256,169),(270,167),(281,157),(292,144),
                    (296,142),(297,198),(440,198)]
BRACE = PACK_M240 + [(172,203),(184,207),(195,207),(205,205),(214,202),
                     (223,196),(231,187),(237,180),(245,177),(251,168),
                     (264,166),(276,156),(286,143),(293,139),(293,197),
                     (440,197)]
TRACK = [(0,202),(149,202),(154,198),(163,198),(175,200),(186,203),
         (198,204),(210,201),(223,196),(238,193),(250,191),
         (300,187),(330,166),(440,167)]
TRACK_SCAN = [(0,202),(149,202),(155,198),(165,198),(180,200),
              (193,201),(206,200),(219,196),(232,191),(244,185),
              (255,183),(300,178),(335,152),(390,135),(440,125)]
TORSOS = {
    'unarmed': ('unarmed_patrol_a', UNARMED, (151,136)),
    'm41a': ('m41a_patrol_a', M41A, (151,136)),
    'm41a_fire': ('m41a_patrol_a', M41A, (151,136)),
    'm240': ('m240_patrol_a', M240, (129,136)),
    'm240_brace': ('m240_brace', BRACE, (129,136)),
    'tracker_read': ('tracker_read', TRACK, (150,136)),
    'tracker_scan': ('tracker_scan', TRACK_SCAN, (150,136)),
}


def draw_torso(pose):
    source, edge, hip = TORSOS[pose]
    art = Image.open(MARINE / source / 'east_000.png').convert('RGBA')
    art = art.crop((70,125,510,395))
    factor = 4
    mask = Image.new('L',(art.width*factor,art.height*factor))
    polygon = [(0,0),(440,0),*reversed(edge)]
    ImageDraw.Draw(mask).polygon([(x*factor,y*factor) for x,y in polygon],fill=255)
    art.putalpha(ImageChops.multiply(art.getchannel('A'),
                                    mask.resize(art.size,Image.Resampling.LANCZOS)))
    # Preserve the belt anchor. Only the forearm/weapon end of the firing pose recoils.
    scale = .84
    recoil = .055 if pose == 'm41a_fire' else 0
    sx = scale * (1-recoil)
    dx = 256 - sx*hip[0]
    dy = 256 - scale*hip[1]
    shear = -.019 if recoil else 0
    transform = (1/sx, 0, -dx/sx, -shear/sx/scale, 1/scale, (shear*dx/sx-dy)/scale)
    art = art.transform((SIDE,SIDE),Image.Transform.AFFINE,transform,
                        Image.Resampling.BICUBIC)
    return clean(art)


def clean(image):
    pixels = np.array(image)
    pixels[pixels[:,:,3]<4] = 0
    return Image.fromarray(pixels)


def save_layer(part, pose, image):
    directory = LAYERS / part
    directory.mkdir(exist_ok=True, parents=True)
    image.save(directory / (pose + '.png'), optimize=True)


def render_torsos():
    for pose in TORSOS:
        save_layer('torso',pose,draw_torso(pose))

def warp_strip(texture, centers, radii):
    """Skin a painted strip along a hip-to-ankle or heel-to-toe centerline."""
    tangent = np.gradient(centers, axis=0)
    tangent /= np.linalg.norm(tangent,axis=1,keepdims=True).clip(.001)
    normal = np.column_stack((-tangent[:,1],tangent[:,0]))
    right = 2*(centers + normal*radii[:,None])
    left = 2*(centers - normal*radii[:,None])
    hx = np.linspace(0,texture.width-1,len(centers))
    tex = np.asarray(texture)
    result = np.zeros((2*SIDE,2*SIDE,4),dtype=np.uint8)
    for i in range(len(centers)-1):
        vertices = [left[i],right[i],left[i+1],right[i+1]]
        uv = np.array([[hx[i],0],[hx[i],texture.height-1],
                       [hx[i+1],0],[hx[i+1],texture.height-1]])
        for ix in ((0,1,2),(1,3,2)):
            a,b,c = [vertices[k] for k in ix]
            tx0,ty0 = np.floor(np.minimum(np.minimum(a,b),c)).astype(int)
            tx1,ty1 = np.ceil(np.maximum(np.maximum(a,b),c)).astype(int)+1
            yy,xx = np.mgrid[ty0:ty1,tx0:tx1]
            d1,d2 = b-a,c-a
            area = d1[0]*d2[1]-d1[1]*d2[0]
            if abs(area)<.001:
                continue
            x,y = xx+.5-a[0], yy+.5-a[1]
            u=(x*d2[1]-y*d2[0])/area
            v=(d1[0]*y-d1[1]*x)/area
            interior = (u>=-.0001)&(v>=-.0001)&(u+v<=1.0001)
            p,q,r=uv[list(ix)]
            uvpoint=p+(q-p)*u[interior,None]+(r-p)*v[interior,None]
            # A 2x raster plus Lanczos downsampling filters subpixel edges and seams.
            uvpoint=np.rint(uvpoint).astype(int)
            sampled=tex[uvpoint[:,1].clip(0,texture.height-1),uvpoint[:,0].clip(0,texture.width-1)]
            nonempty=sampled[:,3]>0
            result[yy[interior][nonempty],xx[interior][nonempty]]=sampled[nonempty]
    return Image.fromarray(result)


def smooth_path(points):
    """Two quadratic arcs, meeting at the knee with a common tangent."""
    hip,knee,ankle=points
    midpoint=(hip+ankle)/2
    control=2*knee-midpoint
    t=np.linspace(0,1,19)[:,None]
    return (1-t)**2*hip+2*(1-t)*t*control+t*t*ankle


def leg_pose(atlas, index, phase):
    side = -1 if index==0 else 1
    if phase is None:
        reach, swing, planted = side*12, 0, 0
    else:
        angle = phase*math.pi/4 + index*math.pi
        reach = 73*math.cos(angle)
        swing = max(0,-math.sin(angle))
        planted = max(0,math.sin(angle))
    hip=np.array([246.,256+side*18])
    knee=np.array([258+reach*.52+17*swing,256+side*(43+9*swing+3*planted)])
    ankle=np.array([246+reach,256+side*(69-8*swing+3*planted)])
    path=smooth_path((hip,knee,ankle))
    sock_t=np.linspace(0,1,len(path))
    cloth_radius=np.interp(sock_t,[0,.13,.34,.53,.67,.82,1],
                         [22,29,31,28,27,22,18])
    rear = max(0,-reach/73)
    toe_offset=np.array([42+5*swing-27*rear,side*(11+7*rear+3*swing)])
    toe=ankle+toe_offset
    heel=ankle-np.array([11.+25*rear,side*(2-5*rear)])
    shoe_t=np.linspace(0,1,13)
    shoe_path=heel+(toe-heel)*shoe_t[:,None]
    boot_radius=np.interp(shoe_t,[0,.11,.38,.58,.75,.86,.96,1],
                          [9,14,16,15,17,16,10,2])
    # The foot stays pointed along travel, even behind the hip during push-off.
    # Occlude its upper tongue with the trouser cuff.
    shoe=warp_strip(atlas[index+2],shoe_path,boot_radius)
    cloth=warp_strip(atlas[index],path,cloth_radius)
    shoe.alpha_composite(cloth)
    return shoe


def render():
    render_torsos()
    with Image.open(PARTS) as texture:
        atlas=[texture.crop((0,i*192,512,(i+1)*192)) for i in range(4)]
        hip_patch=texture.crop((0,768,170,943)).resize((138,130),Image.Resampling.LANCZOS)
    for pose,phase in [('idle',None)]+[(f'walk_{i}',i) for i in range(8)]:
        image=leg_pose(atlas,0,phase)
        image.alpha_composite(leg_pose(atlas,1,phase))
        image.alpha_composite(hip_patch,(2*246-69,2*256-65))
        save_layer('legs',pose,clean(image.resize((SIDE,SIDE),Image.Resampling.LANCZOS)))


if __name__=='__main__':
    render()
