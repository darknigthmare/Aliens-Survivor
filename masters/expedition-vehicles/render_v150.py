"""Original Cheyenne volume with a true aft cargo opening; moving ramp and doors remain separate.

blender -b -P masters/expedition-vehicles/render_v150.py -- assets/vehicles/expedition/v150
Append --quick to inspect the first body before rendering the complete set. No photograph is sampled.
"""
import argparse
import json
import math
import random
import sys
from pathlib import Path
import bpy
from PIL import Image
from hashlib import sha256
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("output", type=Path)
parser.add_argument("--quick", action="store_true")
parser.add_argument("--png-output", type=Path, default=Path("build/transport150-png"))
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
args.output.mkdir(parents=True, exist_ok=True)
HEADINGS = tuple(f"h{i:02}" for i in range(16))
ELEVATION = math.radians(55)
materials = {}

def mat(name, rgb, rough=.62, metallic=.35, noise=True, emission=0):
    m = bpy.data.materials.new(name);m.use_nodes=True
    n=m.node_tree.nodes;links=m.node_tree.links;p=n.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*rgb,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metallic
    if emission:
        p.inputs['Emission Color'].default_value=(*rgb,1);p.inputs['Emission Strength'].default_value=emission
    if noise:
        tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=5;tex.inputs['Detail'].default_value=3
        coord=n.new('ShaderNodeTexCoord');links.new(coord.outputs['Object'],tex.inputs['Vector'])
        ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.2;ramp.color_ramp.elements[0].color=tuple(v*.72 for v in rgb)+(1,)
        ramp.color_ramp.elements[1].position=.8;ramp.color_ramp.elements[1].color=tuple(min(1,v*1.17+.007) for v in rgb)+(1,)
        links.new(tex.outputs['Fac'],ramp.inputs[0]);links.new(ramp.outputs[0],p.inputs['Base Color'])
        fine=n.new('ShaderNodeTexNoise');fine.inputs['Scale'].default_value=120;links.new(coord.outputs['Object'],fine.inputs['Vector'])
        bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.15;bump.inputs['Distance'].default_value=.004;links.new(fine.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs[0],p.inputs['Normal'])
    materials[name]=m;return m

def palette():
    materials.clear()
    mat('paint',(.082,.074,.054));mat('upper',(.112,.101,.072));mat('edge',(.25,.23,.17),.54,.6)
    mat('turret',(.112,.101,.072))
    mat('panel',(.107,.12,.099));mat('rubber',(.032,.039,.034),.86,.02);mat('hub',(.20,.20,.153),.6,.5)
    mat('black',(.018,.029,.029),.58,.2);mat('glass',(.025,.072,.077),.18,.72,False)
    mat('cream',(.57,.53,.33),.62,.25);mat('red',(.32,.048,.035),.6,.2)
    mat('amber',(.8,.36,.075),.24,.15,False,1.1);mat('white',(.72,.79,.69),.3,.1,False,.65)

def finish(obj, material, bevel=0):
    obj.data.materials.append(materials[material])
    if bevel:
        mod=obj.modifiers.new('Machined edges','BEVEL');mod.width=bevel;mod.segments=2
        mod=obj.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return obj

def box(name,xyz,size,material='paint',bevel=.035):
    bpy.ops.mesh.primitive_cube_add(size=1,location=xyz);o=bpy.context.object;o.name=name;o.dimensions=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return finish(o,material,bevel)

def cyl(name,xyz,r,depth,material='paint',axis='Z',vertices=32):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=r,depth=depth,location=xyz)
    o=bpy.context.object;o.name=name
    if axis=='Y':o.rotation_euler.x=math.pi/2
    if axis=='X':o.rotation_euler.y=math.pi/2
    return finish(o,material,.016)

def pipe(name,points,r,material='edge'):
    curve=bpy.data.curves.new(name,'CURVE');curve.dimensions='3D';curve.resolution_u=1;curve.bevel_depth=r;curve.bevel_resolution=2
    s=curve.splines.new('POLY');s.points.add(len(points)-1)
    for p,v in zip(s.points,points):p.co=(*v,1)
    obj=bpy.data.objects.new(name,curve);bpy.context.collection.objects.link(obj);obj.data.materials.append(materials[material]);return obj

def hull(name,rings,material='paint'):
    # Each ring runs around the same eight bevelled corners in the XY plane.
    vs=[]
    for xmin,xmax,ymin,ymax,z,corner in rings:
        vs.extend([(xmin+corner,ymin,z),(xmax-corner,ymin,z),(xmax,ymin+corner,z),(xmax,ymax-corner,z),(xmax-corner,ymax,z),(xmin+corner,ymax,z),(xmin,ymax-corner,z),(xmin,ymin+corner,z)])
    faces=[tuple(range(7,-1,-1))]
    for k in range(len(rings)-1):
        for i in range(8):faces.append((k*8+i,k*8+(i+1)%8,(k+1)*8+(i+1)%8,(k+1)*8+i))
    faces.append(tuple((len(rings)-1)*8+i for i in range(8)))
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vs,[],faces);mesh.update();o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);return finish(o,material,.025)

def prism(name,xy,low,high,material='paint'):
    n=len(xy);vs=[(x,y,z) for z in [low,high] for x,y in xy]
    faces=[tuple(range(n-1,-1,-1)),tuple(n+i for i in range(n))]
    faces.extend((i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n))
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vs,[],faces);mesh.update();o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);return finish(o,material,.035)

def apc():
    # Lower frame is depth-composed with the running gear at runtime.
    shell=hull('Low armoured hull',[(-4.48,4.55,-1.69,1.69,.67,.2),(-4.40,4.48,-1.82,1.82,1.30,.17),(-4.10,2.65,-1.65,1.65,2.18,.18)],'paint')
    # Real wheel arches leave visible air around the four independent wheels.
    for x in [-2.95,2.85]:
        cutter=cyl('Wheel arch cutter',(x,0,.86),1.015,4.5,'black','Y',48)
        bpy.context.view_layer.objects.active=shell
        mod=shell.modifiers.new('Wheel arch','BOOLEAN');mod.object=cutter;mod.operation='DIFFERENCE'
        bpy.ops.object.modifier_apply(modifier=mod.name);bpy.data.objects.remove(cutter,do_unlink=True)
    cutter=box('Front recess cutter',(3.53,0,2.1),(2.55,2.53,1.55),'black',0)
    bpy.context.view_layer.objects.active=shell
    mod=shell.modifiers.new('Recessed front turret bay','BOOLEAN');mod.object=cutter;mod.operation='DIFFERENCE'
    bpy.ops.object.modifier_apply(modifier=mod.name);bpy.data.objects.remove(cutter,do_unlink=True)
    # Tires and hubs are projected as rotating 3D meshes by world-apc-running.mjs.
    # The hull retains the actual cut-outs, so its alpha masks the far wheels.
    for x in [-2.95,2.85]:
        for s in [-1,1]:
            box('Suspension bracket',(x,s*1.35,1.28),(.42,.28,.25),'black',.025)
    # Flared front cheeks surround the recessed secondary turret.
    for s in [-1,1]:
        prism('Nose cheek',[(2.15,s*1.32),(4.46,s*1.46),(4.48,s*1.64),(2.35,s*1.81)],1.26,1.72,'upper')
        box('Front light',(4.49,s*1.12,.97),(.045,.31,.15),'amber',.015)
        box('Driver periscope',(1.26,s*1.61,1.91),(.7,.055,.17),'glass',.02)
        box('Side sliding door',(-.1,s*1.79,1.27),(1.87,.065,1.57),'upper',.06)
        pipe('Door hinge',[(-1.02,s*1.84,.59),(-1.02,s*1.84,1.98)],.027,'edge')
        box('Side door handle',(.52,s*1.84,1.5),(.29,.055,.055),'edge',.01)
        for j in range(5):box('Engine vent',(-3.91+j*.13,s*1.66,1.71),(.045,.055,.27),'black',.008)
    cyl('Front turret ring',(3.46,0,1.34),.67,.17,'edge')
    cyl('Front twin gun turret',(3.46,0,1.57),.63,.37,'turret')
    for side in [-.24,.24]:
        cyl('Front barrel',(4.12,side,1.59),.105,.69,'panel','X')
        cyl('Front bore',(4.475,side,1.59),.076,.016,'black','X')
    cyl('Rear turret base',(-2.39,0,2.24),.83,.18,'edge')
    hull('Rear turret',[(-3.27,-1.55,-.77,.77,2.36,.18),(-3.05,-1.52,-.65,.65,2.86,.2)],'turret')
    box('Turret inspection hatch',(-2.45,0,2.88),(.7,.82,.055),'panel',.07)
    pipe('Turret hatch handle',[(-2.64,-.17,2.92),(-2.64,-.17,3.0),(-2.3,-.17,3.0),(-2.3,-.17,2.92)],.026)
    for side in [-.3,.3]:
        cyl('Rear main gun',(-1.23,side,2.65),.14,1.28,'panel','X')
        cyl('Main bore',(-.578,side,2.65),.1,.018,'black','X')
        for i in range(4):box('Main gun cooler',(-1.6+i*.16,side,2.79),(.065,.14,.025),'black',.009)
    for x in [-1.25,2.25]:
        for s in [-1,1]:pipe('Roof lifting eye',[(x-.1,s*1.22,2.18),(x-.08,s*1.22,2.28),(x+.08,s*1.22,2.28),(x+.1,s*1.22,2.18)],.023)
    for x in [-3.88,-3.3,-1.2,.6,1.6]:
        box('Roof panel joint',(x,0,2.194),(.018,2.75,.012),'panel',0)
    for s in [-1,1]:
        pipe('Exhaust stack',[(-3.8,s*1.26,2.2),(-3.38,s*1.26,2.2),(-3.22,s*1.26,2.3)],.11,'panel')
        box('Rear lamp',(-4.40,s*1.27,1.52),(.045,.16,.13),'red',.02)
    for j in range(10):box('Roof cooling slat',(-3.73+j*.105,0,2.21),(.045,1.5,.025),'panel',.006)
    for x in [-1.23,.55,1.58]:
        for y in [-1.4,1.4]:cyl('Flush roof bolt',(x,y,2.21),.029,.025,'edge','Z',12)

def dropship():
    hull('Main fuselage',[(-7.3,11.0,-1.2,1.2,.85,.7),(-7.0,12.4,-1.8,1.8,2.1,.9),(-5.4,10.4,-1.55,1.55,3.8,.7),(-4.4,7.8,-1.15,1.15,4.1,.6)],'paint')
    hull('Cargo shell',[(-4.5,6.6,-2.45,2.45,.65,.45),(-4.8,7.8,-2.75,2.75,1.65,.55),(-4.3,7.2,-2.5,2.5,3.1,.5)],'upper')
    hull('Cockpit nose',[(7.2,12.6,-.65,.65,1.2,.35),(7.1,12.3,-1.24,1.24,2.3,.4),(7.4,10.9,-1.18,1.18,3.45,.4)],'paint')
    for s in [-1,1]:
        # Side windows and cockpit top panes, original shapes from observed geometry.
        prism('Pilot glazing',[(8.45,s*.15),(10.55,s*.19),(10.25,s*1.02),(8.48,s*1.05)],3.83,3.91,'glass')
        pipe('Cockpit windshield rim',[(8.45,s*.15,3.93),(10.55,s*.19,3.93),(10.25,s*1.02,3.93),(8.48,s*1.05,3.93),(8.45,s*.15,3.93)],.04,'edge')
        pipe('Cockpit windshield divider',[(9.5,s*.16,3.94),(9.45,s*1.03,3.94)],.045,'paint')
        box('Cargo side hatch',(.6,s*2.7,1.79),(5.4,.07,1.65),'paint',.09)
        for x in [-1.65,2.85]:pipe('Cargo latch',[(x,s*2.76,1.3),(x,s*2.76,2.36)],.04)
        # Bulged dorsal engine nacelles with rear-facing exhausts.
        hull('Engine nacelle',[(-3.3,6.2,s*1.63-.68,s*1.63+.68,2.5,.4),(-3.4,6.7,s*1.63-.86,s*1.63+.86,3.55,.55),(-2.7,5.0,s*1.63-.55,s*1.63+.55,4.4,.4)],'paint')
        cyl('Engine bronze rim',(-2.77,s*2.15,3.45),.43,.2,'edge','X')
        cyl('Engine exhaust',(-2.90,s*2.15,3.45),.34,.04,'black','X')
        for i in range(10):
            a=i*math.tau/10
            pipe('Exhaust fan',[(-2.925,s*2.15+.09*math.cos(a),3.45+.09*math.sin(a)),(-2.93,s*2.15+.3*math.cos(a+.22),3.45+.3*math.sin(a+.22))],.018,'edge')
        frontwing=[(1.7,s*2.2),(4.4,s*5.2),(8.4,s*5.2),(9.1,s*2.0)]
        prism('Forward wing',frontwing,2.45,2.73,'upper')
        hull('Missile pod',[(4.0,8.35,s*4.18-.7,s*4.18+.7,1.28,.25),(3.8,8.5,s*4.18-.82,s*4.18+.82,2.35,.3),(4.0,8.2,s*4.18-.65,s*4.18+.65,2.72,.25)],'paint')
        box('Missile rack mouth',(8.48,s*4.18,1.93),(.055,1.15,.84),'black',.05)
        for dy in [-.34,0,.34]:
            for dz in [-.22,.22]:cyl('Stored missile',(8.52,s*4.18+dy,1.93+dz),.115,.08,'cream','X',16)
        box('Red pod identification',(6.33,s*4.18,2.76),(2.7,.45,.025),'red',.045)
        box('Cream pod line',(6.33,s*4.18+.17,2.78),(2.6,.025,.02),'cream',0)
        for x in [-2.6,-1.95,-1.3]:box('Louvered side intake',(x,s*2.53,2.55),(.39,.09,.65),'black',.05)
        # Tapered rear booms and swept tail fins.
        hull('Tail boom',[(-12.2,-3.1,s*.88-.32,s*.88+.32,1.55,.2),(-12.0,-3.7,s*.88-.55,s*.88+.55,3.15,.3)],'paint')
        prism('Tailplane',[(-12.6,s*1.0),(-11.1,s*5.05),(-8.1,s*4.7),(-7.9,s*1.0)],2.3,2.52,'upper')
        pipe('Tail cream edge',[(-12.35,s*1.1,2.55),(-10.93,s*4.76,2.55),(-8.48,s*4.5,2.55)],.055,'cream')
        # True upright fins expose their opposite faces at other headings.
        mesh=bpy.data.meshes.new('Tail fin');mesh.from_pydata([(-11.75,s*2.1,2.5),(-11.1,s*3.0,4.45),(-9.0,s*2.8,4.1),(-8.75,s*1.95,2.5)],[],[(0,1,2,3)]);mesh.update()
        obj=bpy.data.objects.new('Tail vertical fin',mesh);bpy.context.collection.objects.link(obj);finish(obj,'paint')
        mod=obj.modifiers.new('Fin thickness','SOLIDIFY');mod.thickness=.12
        pipe('Fin painted line',[(-11.45,s*2.4,2.8),(-10.93,s*2.87,4.12),(-9.32,s*2.7,3.9)],.038,'cream')
        # Landing legs and pads are articulated by world-dropship-gear.mjs.
        box('Red fuselage stripe',(3.1,s*1.33,4.11),(2.8,.04,.025),'red',0)
        for x in [-3.0,-1.0,1.0,3.0,5.0]:
            box('Cargo panel seam',(x,s*2.75,1.92),(.025,.025,1.14),'panel',0)
            for z in [1.32,2.52]:cyl('Cargo panel fastener',(x,s*2.78,z),.035,.035,'edge','Y',12)
        for x in [-1.7,-.3,1.1,2.5,3.9]:
            box('Engine dorsal service panel',(x,s*1.63,4.415),(1.15,.85,.025),'panel',.04)
            box('Engine panel inset',(x,s*1.63,4.44),(1.02,.72,.01),'upper',.03)
        pipe('Dorsal nacelle red stripe',[(-1.9,s*1.35,4.46),(3.8,s*1.35,4.46),(4.5,s*1.62,4.32)],.04,'red')
    for dy in [-.15,.15]:cyl('Chin gun',(12.1,dy,.98),.095,.65,'panel','X')
    # Engine service panels and structural joints stay in the model texture.
    for x in [-5.7,-3.8,-.4,3.8,6.4]:box('Fuselage seam',(x,0,4.14),(.023,1.7,.01),'panel',0)

    # Open a real passage in the original cargo/fuselage volumes. The upper
    # spine and both tail booms stay intact. No image mask or cutout is used.
    bpy.ops.mesh.primitive_cube_add(size=1,location=(-5.75,0,1.79))
    cutter=bpy.context.object;cutter.name='Aft cargo opening cutter';cutter.dimensions=(3.8,3.04,2.1)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    for name in ['Main fuselage','Cargo shell']:
        obj=bpy.data.objects[name]
        bpy.context.view_layer.objects.active=obj
        cut=obj.modifiers.new('Aft loading passage','BOOLEAN');cut.operation='DIFFERENCE';cut.solver='EXACT';cut.object=cutter
        while obj.modifiers.find(cut.name)>0:bpy.ops.object.modifier_move_up(modifier=cut.name)
        bpy.ops.object.modifier_apply(modifier=cut.name)
    bpy.data.objects.remove(cutter,do_unlink=True)
    box('Aft cargo floor',(-5.65,0,.745),(3.25,2.92,.1),'panel',.025)
    box('Aft cargo dark bulkhead',(-3.98,0,1.68),(.07,2.92,1.82),'black',.025)
    for side in [-1,1]:
        box('Aft opening jamb',(-7.3,side*1.52,1.72),(.18,.12,2.08),'edge',.025)
        pipe('Aft floor guide rail',[(-7.2,side*1.21,.82),(-4.2,side*1.21,.82)],.035,'edge')
    for i in range(8):box('Aft floor nonslip strip',(-7.1+i*.36,0,.804),(.038,2.5,.018),'black',0)

def aim(obj,target):obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()

report=[]
for kind,build,span in [('dropship',dropship,33.2)]:
    bpy.ops.wm.read_factory_settings(use_empty=True);palette();build()
    scene=bpy.context.scene
    scene.world=bpy.data.worlds.new('Transport ambient');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.20,.24,.22,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.26
    scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=False;scene.render.threads=4
    scene.render.resolution_x=768;scene.render.resolution_y=768;scene.render.resolution_percentage=100
    scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.image_settings.compression=85
    scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
    for name,position,power,size in [('Large softbox',(-5,-8,14),1900,8),('Cool rim',(4,7,10),1600,7),('Front fill',(9,-2,7),800,6)]:
        data=bpy.data.lights.new(name,'AREA');data.energy=power*(2 if kind=='dropship' else 1);data.shape='DISK';data.size=size*(2 if kind=='dropship' else 1)
        obj=bpy.data.objects.new(name,data);scene.collection.objects.link(obj);obj.location=position if kind=='apc' else tuple(v*2 for v in position);aim(obj,(0,0,1))
    data=bpy.data.cameras.new('Fixed world camera');data.type='ORTHO';data.ortho_scale=span
    camera=bpy.data.objects.new('Fixed world camera',data);scene.collection.objects.link(camera);scene.camera=camera
    camera.location=(0,-40,40*math.tan(ELEVATION));aim(camera,(0,0,0))
    # All geometry turns under the same world camera, preserving front/back
    # occlusion, relief and lighting. The ground origin stays at the image centre.
    root=bpy.data.objects.new('Transport heading',None);scene.collection.objects.link(root)
    for o in list(scene.objects):
        if o.type in ('MESH','CURVE'):o.parent=root
    # The existing original dorsal painting supplies colour on upward-facing
    # real surfaces. Side faces, occlusion, wheels and lighting stay volumetric.
    painting=bpy.data.images.load(str(ROOT/'assets/vehicles/expedition'/('m577.png' if kind=='apc' else 'ud4l.png')))
    for name in ['paint','upper']:
        material=materials[name];nodes=material.node_tree.nodes;links=material.node_tree.links;p=nodes.get('Principled BSDF')
        old=p.inputs['Base Color'].links[0].from_socket
        coord=nodes.new('ShaderNodeTexCoord');coord.object=root
        mult=nodes.new('ShaderNodeVectorMath');mult.operation='MULTIPLY';mult.inputs[1].default_value=(1/(9.2 if kind=='apc' else 25.2),1/(3.65 if kind=='apc' else 10.4),1)
        links.new(coord.outputs['Object'],mult.inputs[0]);add=nodes.new('ShaderNodeVectorMath');add.operation='ADD';add.inputs[1].default_value=(.5,.5,0);links.new(mult.outputs[0],add.inputs[0])
        texture=nodes.new('ShaderNodeTexImage');texture.image=painting;texture.extension='CLIP';links.new(add.outputs[0],texture.inputs['Vector'])
        geometry=nodes.new('ShaderNodeNewGeometry');separate=nodes.new('ShaderNodeSeparateXYZ');links.new(geometry.outputs['Normal'],separate.inputs[0])
        ramp=nodes.new('ShaderNodeMapRange');ramp.clamp=True;ramp.inputs['From Min'].default_value=.55;ramp.inputs['From Max'].default_value=.9;ramp.inputs['To Max'].default_value=.82;links.new(separate.outputs['Z'],ramp.inputs['Value'])
        factor=nodes.new('ShaderNodeMath');factor.operation='MULTIPLY';links.new(texture.outputs['Alpha'],factor.inputs[0]);links.new(ramp.outputs[0],factor.inputs[1]);paint_factor=factor.outputs[0]
        if kind=='apc':
            split=nodes.new('ShaderNodeSeparateXYZ');links.new(coord.outputs['Object'],split.inputs[0])
            left=nodes.new('ShaderNodeMath');left.operation='GREATER_THAN';left.inputs[1].default_value=-3.3;links.new(split.outputs['X'],left.inputs[0])
            right=nodes.new('ShaderNodeMath');right.operation='LESS_THAN';right.inputs[1].default_value=-.4;links.new(split.outputs['X'],right.inputs[0])
            ay=nodes.new('ShaderNodeMath');ay.operation='ABSOLUTE';links.new(split.outputs['Y'],ay.inputs[0])
            inside=nodes.new('ShaderNodeMath');inside.operation='LESS_THAN';inside.inputs[1].default_value=.95;links.new(ay.outputs[0],inside.inputs[0])
            region=nodes.new('ShaderNodeMath');region.operation='MULTIPLY';links.new(left.outputs[0],region.inputs[0]);links.new(right.outputs[0],region.inputs[1])
            region2=nodes.new('ShaderNodeMath');region2.operation='MULTIPLY';links.new(region.outputs[0],region2.inputs[0]);links.new(inside.outputs[0],region2.inputs[1])
            allow=nodes.new('ShaderNodeMath');allow.operation='SUBTRACT';allow.inputs[0].default_value=1;links.new(region2.outputs[0],allow.inputs[1])
            masked=nodes.new('ShaderNodeMath');masked.operation='MULTIPLY';links.new(paint_factor,masked.inputs[0]);links.new(allow.outputs[0],masked.inputs[1]);paint_factor=masked.outputs[0]
        mix=nodes.new('ShaderNodeMixRGB');links.new(paint_factor,mix.inputs[0]);links.new(old,mix.inputs[1]);links.new(texture.outputs['Color'],mix.inputs[2]);links.new(mix.outputs[0],p.inputs['Base Color'])
    for i,direction in enumerate(HEADINGS[:1] if args.quick else HEADINGS):
        root.rotation_euler.z=-i*math.pi/8
        target=args.png_output/kind/(direction+'.png');target.parent.mkdir(parents=True,exist_ok=True)
        scene.render.filepath=str(target);bpy.ops.render.render(write_still=True)
        runtime=args.output/kind/(direction+'.webp');runtime.parent.mkdir(parents=True,exist_ok=True)
        with Image.open(target) as source:
            source.save(runtime,format='WEBP',lossless=True,method=6,exact=True)
            with Image.open(runtime) as decoded:
                assert source.convert('RGBA').tobytes()==decoded.convert('RGBA').tobytes()
            pixel_hash=sha256(source.convert('RGBA').tobytes()).hexdigest()
            bounds=list(source.getchannel('A').getbbox())
        report.append({'kind':kind,'direction':direction,'sizePx':[768,768],'spanMetres':span,'pivotXY':[.5,.5],
                       'pngSha256':sha256(target.read_bytes()).hexdigest(),'sha256':sha256(runtime.read_bytes()).hexdigest(),
                       'pixelSha256':pixel_hash,'alphaBounds':bounds,'bytes':runtime.stat().st_size})
(args.output/'render.json').write_text(json.dumps({'method':'original_cheyenne_volume_sixteen_headings_real_aft_cargo_opening','elevationDegrees':55,'views':report},indent=2)+'\n')
