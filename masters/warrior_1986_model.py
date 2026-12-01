"""Blender 4.3.2. Run: blender -b -P warrior_1986_model.py -- OUTPUT_DIRECTORY [quick | blend] [recovery]
Procedural sculpt, three gait poses and two claw poses of the Aliens (1986) Warrior for Aliens: Survivor.
X points toward the snout, Z is vertical. Eight azimuths are rendered with one orthographic camera.
The recovery flag selects the arm lift and three follow-through poses. The blend flag saves editable scenes and their cameras.
"""
import bpy, math, sys
from pathlib import Path
from collections import defaultdict
from mathutils import Vector as V
from math import sin, cos, pi, exp

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
output = Path(args[0]) if args else Path.cwd()
quick = 'quick' in args
pose_names = ('prowl_a', 'prowl_b', 'prowl_c', 'claw_ready', 'claw_strike',
              'claw_sweep', 'claw_retract', 'claw_settle', 'claw_lift')
# Offset of the pelvis, swing of the near forelimb, ankle/toe heights are in model units.
steps = (
    dict(bob=0., legs=((.10,.83,.43,.13),(-.24,.80,-.40,.21)), arms=(-.15,.18)),
    dict(bob=-.055, legs=((.15,.77,-.02,.13),(.14,.90,-.15,.32)), arms=(.02,-.02)),
    dict(bob=.012, legs= ((-.25,.81,-.39,.21),(.13,.84,.43,.13)), arms=(.18,-.15)),
    dict(bob=-.080, legs= ((.20,.67,.33,.13),(-.21,.76,-.43,.17)), arms=(-.21,.05)),
    dict(bob=-.105, legs= ((.32,.65,.42,.13),(-.26,.77,-.5,.20)), arms=(.24,-.12)),
    # The striking arm travels across the body, recoils below the shoulder,
    # then folds back alongside the torso; the ankles stay planted.
    dict(bob=-.128, legs=((.35,.63,.42,.13),(-.23,.76,-.50,.20)), arms=(.22,-.16),
         elbow=(.36,-.32,1.53), wrist=(.71,-.08,1.39), twist=.14, lean=.09),
    dict(bob=-.082, legs=((.29,.70,.42,.13),(-.21,.79,-.50,.20)), arms=(.04,-.07),
         elbow=(.14,-.42,1.47), wrist=(.40,-.47,1.64), twist=-.10, lean=.035),
    dict(bob=-.030, legs=((.23,.77,.42,.13),(-.22,.81,-.50,.20)), arms=(-.09,.08),
         elbow=(-.13,-.37,1.46), wrist=(.06,-.42,1.19), twist=-.035, lean=.01),
    dict(bob=-.047, legs=((.17,.74,.33,.13),(-.22,.78,-.43,.17)), arms=(-.19,.10),
         elbow=(-.18,-.46,1.67), wrist=(.10,-.54,1.79), twist=-.065, lean=-.015),
)
materials = {}
def material(name, color, metal=.25, rough=.36):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
    nt=m.node_tree; p=nt.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Metallic'].default_value=metal; p.inputs['Roughness'].default_value=rough
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=68; n.inputs['Detail'].default_value=3
    b=nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.16; b.inputs['Distance'].default_value=.007
    nt.links.new(n.outputs['Fac'],b.inputs['Height']);
    pigmentation=nt.nodes.new('ShaderNodeTexNoise');pigmentation.inputs['Scale'].default_value=11; pigmentation.inputs['Detail'].default_value=4
    ramp=nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position=.27;ramp.color_ramp.elements[0].color=(*(v*.32 for v in color),1)
    ramp.color_ramp.elements[1].position=.73;ramp.color_ramp.elements[1].color=(*(v*1.15 for v in color),1)
    nt.links.new(pigmentation.outputs['Fac'],ramp.inputs['Fac']);nt.links.new(ramp.outputs['Color'],p.inputs['Base Color']); nt.links.new(b.outputs['Normal'],p.inputs['Normal'])
    materials[name]=m

def palette():
    material('Shell',(.055,.066,.068),.38,.32)
    material('Recess',(.016,.021,.024),.22,.36)
    material('Cord',(.105,.117,.104),.42,.33)
    material('Patina',(.103,.080,.056),.39,.35)
    material('Horn',(.064,.077,.083),.46,.29)
    material('Teeth',(.41,.40,.32),.70,.29)
    material('Rubber',(.032,.040,.039),.22,.47)

# A tube follows a variable-radius Catmull-Rom path. Ranges in width/depth allow
# oval plates and broad muscles in addition to tendons, piping and limb shells.
surfaces = defaultdict(lambda:([],[]))
def tube(name, points, radii, mat='Shell', sides=12, sub=3, pole=(0,1,0)):
    cp=[V(p) for p in points]
    rr=[V((r,r)) if isinstance(r,(int,float)) else V(r) for r in radii]
    def spline(a,b,c,d,t):
        return (2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)*.5
    def samples(vals):
        result=[]
        for i in range(len(vals)-1):
            a,b,c,d=(vals[max(0,min(len(vals)-1,k))] for k in (i-1,i,i+1,i+2))
            result.extend(spline(a,b,c,d,j/sub) for j in range(sub))
        return result+[vals[-1]]
    spine,widths=samples(cp),samples(rr)
    vertices,faces=surfaces[(name,mat)]; start=len(vertices)
    for k,(p,w) in enumerate(zip(spine,widths)):
        axis=(spine[min(k+1,len(spine)-1)]-spine[max(k-1,0)]).normalized()
        tangent=V(pole)-axis*axis.dot(V(pole))
        if tangent.length < .05: tangent=axis.cross(V((1,0,0)))
        tangent.normalize(); perp=axis.cross(tangent).normalized()
        for j in range(sides):
            a=2*pi*j/sides
            vertices.append(tuple(p+tangent*(max(.001,w.x)*cos(a))+perp*(max(.001,w.y)*sin(a))))
        if k:
            for j in range(sides):
                prev=start+(k-1)*sides; cur=prev+sides; nj=(j+1)%sides
                faces.append((prev+j,prev+nj,cur+nj,cur+j))
    faces.append(tuple(start+j for j in reversed(range(sides))))
    end=start+(len(spine)-1)*sides; faces.append(tuple(end+j for j in range(sides)))

def band(name, center, tangent, width, height, radius, mat='Cord'):
    ax=V(tangent).normalized(); u=(V((0,1,0))-ax*ax.y).normalized(); v=ax.cross(u)
    pts=[V(center)+u*(width*cos(t))+v*(height*sin(t)) for t in [2*pi*j/16 for j in range(17)]]
    tube(name,pts,[radius]*len(pts),mat,6,1,pole=tangent)

def bulb(name,c,scale,mat='Shell'):
    x,y,z=c; w,d,h=scale
    ts=(-.99,-.86,-.50,0,.5,.86,.99)
    tube(name,[(x,y,z+h*t) for t in ts],[(d*math.sqrt(1-t*t),w*math.sqrt(1-t*t)) for t in ts],mat,16,2)

def shape(phase):
    st=steps[phase]; dz=st['bob']
    def p(x,y,z):return (x,y,z+dz)
    # A flattened comma-shaped head: downturned muzzle and the rounded occipital end.
    hx=[-.70,-.68,-.56,-.36,-.12,.12,.36,.55,.69,.75,.77]
    hz=[2.16,2.18,2.24,2.31,2.35,2.36,2.34,2.29,2.21,2.16,2.14]
    hw=[.025,.10,.155,.18,.183,.18,.17,.156,.128,.085,.018]
    hh=[.04,.105,.142,.146,.144,.14,.145,.155,.14,.09,.03]
    tube('Crown', [p(x,0,z) for x,z in zip(hx,hz)],list(zip(hw,hh)),'Shell',30,5)
    def interp(x,values):
        for j in range(len(hx)-1):
            if hx[j]<=x<=hx[j+1]: return values[j]+(values[j+1]-values[j])*(x-hx[j])/(hx[j+1]-hx[j])
        return values[0] if x<hx[0] else values[-1]
    def surface(x,yfrac,side=1):
        return p(x,side*yfrac*interp(x,hw),interp(x,hz)+interp(x,hh)*math.sqrt(max(0,1-yfrac*yfrac)))
    # Oblique ribs taper before the smoother leading forehead. Twin longitudinal
    # rails border the fan-shaped lateral depressions.
    for s in (-1,1):
        for i in range(10):
            x=-.60+.106*i
            pts=[surface(x+.08*(1-t),t,s) for t in (.025,.28,.53,.79,.96)]
            pts += [p(x-.012,s*(interp(x,hw)+.005),interp(x,hz)+.022)]
            tube('Cranial lamellae',pts,[.004,.019,.020,.018,.014,.006],'Patina',8,3)
        xs=[-.665,-.58,-.38,-.13,.11,.30,.50,.65,.72]
        tube('Temporal rail',[surface(x,.95,s) for x in xs],[.006,.018,.020,.018,.015,.016,.013,.012,.004],'Cord',9,3)
        tract=[p(-.60,s*.105,2.14),p(-.49,s*.16,2.16),p(-.26,s*.172,2.19),p(-.02,s*.17,2.20),p(.19,s*.14,2.18),p(.35,s*.13,2.14)]
        tube('Temporal cavities',tract,[.008,.051,.05,.06,.038,.006],'Recess')
        for i in range(11):
            x=-.49+i*.047; z=2.185+.038*(1-abs((x+.22)/.37))
            tube('Temporal bellows',[p(x,s*.170,z-.032),p(x+.012,s*.200,z),p(x+.007,s*.177,z+.038)],[.004,.011,.005],'Cord',7,2)
        tube('Cheek cord',[p(.05,s*.155,2.17),p(.28,s*.171,2.14),p(.42,s*.177,2.055),p(.60,s*.141,2.03),p(.70,s*.095,2.075)],[.007,.023,.023,.017,.004],'Patina',8)
        # Broader underside rails cradle a recessed temple at the rear of the head.
        tube('Temple casings',[p(-.66,s*.086,2.174),p(-.55,s*.125,2.099),p(-.35,s*.159,2.096),p(-.13,s*.155,2.13),p(.08,s*.148,2.15),p(.23,s*.142,2.12)],[.012,.039,.044,.025,.022,.012],'Shell',12)
        tube('Zygomatic flanges',[p(.10,s*.137,2.185),p(.23,s*.162,2.177),p(.36,s*.170,2.143),p(.44,s*.163,2.075),p(.52,s*.131,2.048)],[.035,.048,.060,.044,.016],'Shell',12)
        tube('Cheek filaments',[p(-.13,s*.176,2.181),p(.05,s*.179,2.178),p(.23,s*.184,2.15),p(.31,s*.191,2.115),p(.39,s*.165,2.074),p(.47,s*.14,2.035)],[.007,.012,.019,.017,.010,.003],'Patina',8)
        for i in range(5):
            f=i/4
            tube('Jaw ligaments',[p(.39+f*.115,s*(.154-.012*f),2.13+f*.014),p(.44+f*.11,s*(.155-.012*f),2.077),p(.47+f*.12,s*(.128-.008*f),2.006)],[.018,.012,.009],'Rubber',8)
    for i in range(15):
        x=-.65+i*.060; z=interp(x,hz)+interp(x,hh)
        tube('Axial crown ridge',[p(x-.024,0,z-.002),p(x+.006,0,z+.020),p(x+.028,0,z+.002)],[(.011,.007),(.016,.011),(.007,.004)],'Patina',8)
    tube('Mandible',[p(.35,0,2.08),p(.42,0,1.985),p(.53,0,1.945),p(.67,0,1.975),p(.736,0,2.022)],[.065,(.126,.091),(.139,.064),(.115,.067),(.073,.043)],'Shell',18)
    tube('Mouth cavity',[p(.515,0,2.041),p(.64,0,2.043),p(.728,0,2.072)],[.065,(.125,.045),(.09,.028)],'Recess',14)
    for s in (-1,1):
        for i in range(6):
            x=.512+i*.039; y=s*(.128-.049*(i/5)**2); z=2.085+.013*(i/5)**2
            tube('Upper teeth',[p(x,y,z+.015),p(x+.008,y,z-.020),p(x+.005,y,z-.041-(.013 if i==4 else 0))],[.019,.011,.0015],'Teeth',8)
            tube('Lower teeth',[p(x+.014,y*.96,z-.073),p(x+.011,y*.98,z-.046)],[.013,.0015],'Teeth',7)
    tube('Neck',[p(.03,0,1.77),p(.16,0,1.93),p(.28,0,2.11),p(.36,0,2.20)],[.137,.118,.13,.12],'Recess',18)
    for s in (-1,1):
        for j in range(4):
            tube('Neck tendons',[p(-.04+j*.032,s*(.084+.009*j),1.82),p(.12+j*.030,s*.13,1.95),p(.28+j*.041,s*.13,2.12)],[.027,.012,.016],('Cord','Patina')[j%2],8)
    # Abdomen, rib cage, shoulder and pelvis.
    tube('Torso',[p(-.13,0,1.08),p(-.15,0,1.19),p(-.13,0,1.33),p(-.08,0,1.52),p(-.02,0,1.69),p(.07,0,1.82),p(.11,0,1.89)],[(.15,.12),(.186,.15),(.141,.116),(.174,.16),(.235,.185),(.235,.162),(.122,.105)],'Recess',24)
    for s in (-1,1):
        for k in range(7):
            f=k/6; z=1.45+f*.37; x=-.10+f*.14; w=.145+.065*f
            tube('Thoracic ribs',[p(x-.12,s*w*.52,z+.008),p(x-.065,s*w*.96,z+.023),p(x+.046,s*(w+.015),z-.006),p(x+.13,s*w*.66,z-.039),p(x+.155,s*.035,z-.020)],[.013,.025,.033,.025,.012],'Cord' if k%3 else 'Patina',10)
        for j in range(4):
            y=s*(.05+j*.031)
            tube('Abdominal cables',[p(.015-j*.022,y,1.17),p(.00-j*.019,y*1.13,1.29),p(.047-j*.018,y*1.1,1.41),p(.080-j*.01,y*1.02,1.48)],[.015,.018,.013,.021],'Rubber' if j%2 else 'Patina',8)
        tube('Hip shell',[p(-.23,s*.11,1.23),p(-.19,s*.152,1.21),p(-.11,s*.179,1.16),p(-.05,s*.132,1.09)],[.055,.072,.055,.021],'Shell')
        # Four exhaust tubes (two on each flank) with raised lips around hollow ends.
        for k in range(2):
            end=p(-.45-.12*k,s*(.18+.09*k),1.95-.105*k)
            pts=[p(-.11-.03*k,s*(.085+.06*k),1.55-.10*k),p(-.26-.03*k,s*(.115+.083*k),1.64-.11*k),p(-.37-.07*k,s*(.15+.09*k),1.76-.09*k),end]
            tube('Dorsal tubes',pts,[.063,.075,.061,.074],'Shell',18)
            ax=V(end)-V(pts[-2]);band('Exhaust lips',end,ax,.073,.073,.014,'Cord')
            tube('Exhaust bores',[V(end),V(end)+ax.normalized()*.005],[.060,.057],'Recess',18)
            for i in range(6):
                frac=.22+i*.095; q=V(pts[1]).lerp(V(pts[-2]),frac);band('Dorsal ribs',q,V(pts[-2])-V(pts[1]),.065,.065,.005,'Patina')
    tube('Dorsal spine',[p(-.19,0,1.63),p(-.33,0,1.76),p(-.45,0,1.93),p(-.465,0,2.02)],[.098,.065,.025,.002],'Horn')
    # Arm and hand articulation.
    for n,s in enumerate((-1,1)):
        sw=st['arms'][n]; y=s*.24
        shoulder=V(p(.04,y,1.76)); elbow=V(p(-.025+sw*1.45,s*.35,1.395)); wrist=V(p(.28+sw*1.9,s*.41,1.15+sw*.54)); palm=wrist+V((.078,s*.012,-.056))
        if phase==3 and n==0:
            elbow=V(p(-.15,-.43,1.89)); wrist=V(p(.075,-.51,2.12))
        if phase==4 and n==0:
            elbow=V(p(.43,-.40,1.75)); wrist=V(p(.85,-.38,1.65))
        if n==0 and 'wrist' in st:
            elbow=V(p(*st['elbow'])); wrist=V(p(*st['wrist']))
        palm=wrist+V((.074,s*.012,.013 if phase==3 and n==0 else -.046))
        tube('Upper arms',[shoulder,shoulder.lerp(elbow,.2)+V((.025,0,.008)),shoulder.lerp(elbow,.60),elbow],[.096,.108,.072,.058],'Rubber',15)
        bulb('Deltoid plates',shoulder,(.105,.086,.10),'Shell')
        tube('Forearms',[elbow,elbow.lerp(wrist,.27),elbow.lerp(wrist,.72),wrist],[.069,.085,.05,.037],'Shell',13)
        for k in range(3):
            off=V((-.014+k*.015,s*.046,0))
            tube('Arm tendons',[shoulder+off,shoulder.lerp(elbow,.55)+off+V((.014,s*.025,0)),elbow+off,elbow.lerp(wrist,.44)+off,wrist+off*.55],[.006,.017,.012,.014,.005],'Patina' if k==0 else 'Cord',7)
        tube('Elbow blades',[elbow.lerp(wrist,.55),elbow.lerp(wrist,.25)+V((-.045,s*.038,.039)),elbow+V((-.16,s*.05,.10))],[(.03,.028),(.026,.055),(.001,.001)],'Horn',10)
        bulb('Palms',palm,(.085,.053,.045),'Shell')
        for k in range(4):
            d=(k-1.5); start=palm+V((.039,s*d*.025,-.004-d*.003))
            a=start+V((.115-.013*abs(d),s*d*.011,-.017))
            b=a+V((.080-.009*abs(d),s*d*.012,-.071))
            tip=b+V((-.001,s*d*.004,-.053))
            tube('Fingers',[start,a,b],[.022,.016,.009],'Cord',8);tube('Finger claws',[b,tip],[.012,.001],'Horn',8)
        tube('Opposing thumb',[palm,palm+V((.038,-s*.067,-.042)),palm+V((.086,-s*.071,-.092))],[.027,.017,.002],'Cord',9)
    # Two long, human-jointed legs; sculpted raised rails overlap the exposed ribbed shins.
    for n,s in enumerate((-1,1)):
        kx,kz,ax,az=st['legs'][n]; y=s*.115
        hip=V(p(-.12,y,1.12)); knee=V((kx,y+s*.035,kz+dz*.42)); ankle=V((ax,y+s*.05,az)); foot=ankle+V((.108,0,-.082))
        tube('Thighs',[hip,hip.lerp(knee,.2)+V((.02,0,0)),hip.lerp(knee,.6),knee],[.112,.129,.089,.074],'Shell',17)
        bulb('Kneecaps',knee+V((.036,0,.008)),(.072,.08,.078),'Horn')
        tube('Calves',[knee,knee.lerp(ankle,.26)-V((.029,0,0)),knee.lerp(ankle,.60),ankle],[.079,.098,.069,.051],'Recess',15)
        for limb0,limb1,rad in [(hip,knee,.09),(knee,ankle,.067)]:
            for i in range(9):
                f=.15+i*.070; center=limb0.lerp(limb1,f); r=rad*(1.34-.23*f)
                tube('Limb fluting',[center+V((-.69*r,s*.52*r,-.020)),center+V((0,s*1.14*r,0)),center+V((.72*r,s*.54*r,.030))],[.003,.012,.004],'Patina' if i%3==1 else 'Cord',6,2)
            off=V((rad*.80,s*rad*.85,0))
            tube('Limb rail',[limb0+off*.6,limb0.lerp(limb1,.3)+off*1.21,limb0.lerp(limb1,.7)+off*.89,limb1+off*.65],[.010,.023,.017,.009],'Horn',9)
        for j in (-1,0,1):
            def tendon(a,b,t,rad):
                return a.lerp(b,t)+V((rad*(.12+j*.46),s*rad*(1.08-.08*abs(j)),0))
            tube('Thigh sinews',[tendon(hip,knee,.04,.11),tendon(hip,knee,.29,.131),tendon(hip,knee,.70,.098),tendon(hip,knee,.93,.074)],[.007,.016,.012,.004],'Cord' if j==0 else 'Rubber',8)
            tube('Shin sinews',[tendon(knee,ankle,.05,.075),tendon(knee,ankle,.34,.097),tendon(knee,ankle,.67,.065),tendon(knee,ankle,.92,.055)],[.007,.017,.012,.005],'Patina' if j==0 else 'Cord',8)
        tube('Foot',[ankle,ankle.lerp(foot,.6),foot,foot+V((.064,0,-.004))],[.057,(.068,.055),(.071,.043),(.050,.031)],'Shell')
        for k in range(3):
            q=k-1; root=foot+V((.02,s*q*.035,-.002)); mid=root+V((.093,s*q*.032,-.009)); tip=mid+V((.053,s*q*.016,-.012))
            tube('Toes',[root,mid,tip],[.026,.021,.003],'Cord',9)
    # Vertebrae, acutely tapering side spurs and a narrow blade at the tip.
    a=(0,.078,-.05,.22,-.15,-.21,.09,.035,.14)[phase]
    path=[V(p(-.18,0,1.17)),V(p(-.39,.02,1.11)),V(p(-.65,.06,1.15+a)),V(p(-.92,.08,1.29+a)),V(p(-1.22,.065,1.46+a)),V(p(-1.49,.02,1.48+a)),V(p(-1.66,-.04,1.37+a)),V(p(-1.75,-.08,1.28+a))]
    if 'twist' in st:
        # Tail counterbalances the shoulders with a smooth sweep from the sacrum.
        for i, knot in enumerate(path):
            knot.y -= st['twist'] * (i / (len(path)-1))**1.6 * 1.55
    rad=[.101,.104,.087,.071,.054,.039,.027,.009]
    tube('Tail sinew',path,rad,'Recess',15,6)
    for j in range(32):
        t=(j+.45)/32*(len(path)-1); k=int(t); f=t-k; base=path[k].lerp(path[k+1],f); tangent=path[k+1]-path[k]; r=rad[k]*(1-f)+rad[k+1]*f
        band('Vertebral rings',base,tangent,r*.99,r*.99,r*.18,'Cord' if j%3 else 'Patina')
        sz=1-j/37
        tube('Tail spinules',[base+V((0,0,r*.62)),base+V((-.022*sz,0,r*1.20)),base+V((-.067*sz,0,r*1.64))],[r*.44,r*.28,.001],'Horn',8)
    tube('Tail blade',[path[-3].lerp(path[-2],.7),path[-2],path[-1],path[-1]+V((-.103,-.012,-.082))],[(.011,.022),(.014,.042),(.010,.030),(.001,.002)],'Horn',10)
    head_parts={'Crown','Cranial lamellae','Temporal rail','Temporal cavities','Temporal bellows','Cheek cord','Mandible','Mouth cavity','Lower teeth','Upper teeth','Temple casings','Zygomatic flanges','Cheek filaments','Jaw ligaments','Axial crown ridge'}
    torso_parts={'Torso','Thoracic ribs','Abdominal cables'}
    for (name,mat),(vertices,faces) in surfaces.items():
        new=[]
        for x,y,z in vertices:
            if name in head_parts:
                # A downturned forehead and muzzle, raised parietal arch and hooked occiput.
                z -= .145+.155*max(0,x+.10)**1.3+.105*max(0,-x-.12)**1.35
                if name in {'Temporal cavities','Temporal bellows','Temple casings','Cheek filaments'}:
                    y *= 1.24
                z += .070*exp(-((x+.10)/.35)**2)
                x = .11+(x-.11)*.91+.115
            elif name in torso_parts:
                bulge=max(0,min(1,(z-1.24)/.36))
                x=-.11+(x+.11)*(1+.36*bulge)+.080*bulge; y*=1+.14*bulge
                z+=.035*bulge
            elif name in {'Neck','Neck tendons'}:
                x+=.105
                z=1.85+(z-1.85)*.72
            elif name in {'Tail sinew','Vertebral rings','Tail spinules','Tail blade'}:
                x*=1.035; z+=max(0,-x-.4)*.065
            elif name in {'Dorsal tubes','Dorsal ribs','Exhaust lips','Exhaust bores','Dorsal spine'}:
                z-=.045
            if 'twist' in st:
                weight=max(0,min(1,(z-1.08)/.56))
                if name not in {'Tail sinew','Vertebral rings','Tail spinules','Tail blade'}:
                    turn=st['twist']*weight
                    x,y=x*cos(turn)-y*sin(turn)+st['lean']*weight,x*sin(turn)+y*cos(turn)
            new.append((x,y,z))
        vertices=new
        mesh=bpy.data.meshes.new(name); mesh.from_pydata(vertices,[],faces);mesh.update()
        mesh.materials.append(materials[mat]); obj=bpy.data.objects.new(name,mesh); bpy.context.collection.objects.link(obj)
        for face in mesh.polygons: face.use_smooth=True

def aim(obj,target):obj.rotation_euler=(V(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def configure():
    scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=18 if quick else 32
    scene.cycles.use_denoising=False;scene.view_layers[0].cycles.use_denoising=False;scene.render.threads_mode='FIXED';scene.render.threads=6
    scene.render.resolution_x=512 if quick else 1024;scene.render.resolution_y=scene.render.resolution_x;scene.render.resolution_percentage=100
    scene.render.film_transparent=True;scene.render.image_settings.color_mode='RGBA'; scene.world.color=(.17,.17,.17)
    scene.view_settings.view_transform='AgX'
    for name,loc,color,energy,size in [('Broad silver',(.9,-4,5),(.81,.91,1),570,4),('Cool rim',(-1.8,2.9,3.5),(.63,.80,1),940,3),('Warm fill',(1.5,2,2.7),(1,.72,.48),335,3),('Low fill',(-1,-3,1),(.68,.77,.84),68,3)]:
        l=bpy.data.lights.new(name,'AREA');l.energy=energy;l.color=color;l.shape='DISK';l.size=size; o=bpy.data.objects.new(name,l);bpy.context.collection.objects.link(o);o.location=loc;aim(o,(-.14,0,1.35))
    cam=bpy.data.cameras.new('Orthographic gameplay');cam.type='ORTHO'; cam.ortho_scale=3.98
    o=bpy.data.objects.new('Camera',cam);bpy.context.collection.objects.link(o);scene.camera=o
    return scene,o
native='blend' in args
bpy.ops.wm.read_factory_settings(use_empty=True)
selected = pose_names[5:] if 'recovery' in args else pose_names[:5]
if quick:
    selected = selected[:1]
for index,pose in enumerate(selected):
    phase = pose_names.index(pose)
    if index and native:
        bpy.context.window.scene=bpy.data.scenes.new(pose)
    elif index:
        bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.name=pose
    bpy.context.scene.world=bpy.data.worlds.new('Soft ambient');surfaces.clear();materials.clear();palette();shape(phase);scene,camera=configure()
    directions={'east':0,'southeast':45,'south':90,'southwest':135,'west':180,'northwest':225,'north':270,'northeast':315}
    for side in (('east',) if quick else directions):
        yaw=math.radians(directions[side]+6)
        # At z=0, the centre of the ground plane projects to y=430/512.
        angle=math.radians(12); target=(0,0,3.98*(430/512-.5)/cos(angle))
        if native and side!='east':
            camera=camera.copy(); camera.data=camera.data.copy(); bpy.context.collection.objects.link(camera)
        camera.name='Camera '+side
        camera.location=(8*sin(yaw),-8*cos(yaw),target[2]+8*math.tan(angle));aim(camera,target)
        dest=output/f'warrior_{pose}_{side}.png';dest.parent.mkdir(parents=True,exist_ok=True)
        if not native:
            scene.render.filepath=str(dest);bpy.ops.render.render(write_still=True)
if native:
    bpy.context.window.scene=bpy.data.scenes[selected[0]]
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D': area.spaces.active.region_3d.view_perspective='CAMERA'
    bpy.ops.wm.save_as_mainfile(filepath=str(output/('warrior_recovery_1986.blend' if 'recovery' in args else 'warrior_1986.blend')),compress=True)
