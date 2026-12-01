"""Render the four transparent floor effects: blender -b -P this_file.py -- OUTPUT."""
from math import cos, exp, hypot, pi, sin
from pathlib import Path
import sys
import bpy
from mathutils import Vector

OUT = Path(sys.argv[sys.argv.index("--") + 1])
OUT.mkdir(parents=True, exist_ok=True)
POSES = ("rise", "swell", "burst", "ripple")
# Fixed positions on the puddle. Staggered ages prevent a uniform pulse.
BUBBLES = [(-.20,.16,.175,0),(.22,-.12,.117,.48),(.30,.31,.081,.72),
           (-.36,-.26,.098,.22),(-.55,.07,.044,.57),(.03,.45,.042,.14),
           (.41,-.33,.045,.70),(.02,-.41,.048,.41),(-.38,.41,.053,.23),
           (.01,.07,.044,.74)]
RAYS, RINGS = 150, 74

def surface_edges(angle):
    return (.70 + .090*sin(3*angle+.3)+.066*cos(5*angle-.77)+
            .045*sin(8*angle+.86)+.032*cos(13*angle-.70)+.019*sin(19*angle+.41))

def liquid_height(x,y,t,fraction):
    # Broad shallow folds catch the off-axis dressing lights.
    waves = .014*sin(x*17+y*13+.9*sin(7*y)-t) + .009*cos(y*26-x*10+t)
    h = .047 + waves
    for cx,cy,radius,lag in BUBBLES:
        age = (t+lag) % 1
        d = hypot(x-cx,(y-cy)*1.08) / radius
        if d>2.4:
            continue
        if age < .50:
            inflation = age*2.
            size = .52+.46*inflation
            h += radius*(.48+.55*inflation)*max(0,1-(d/size)**2)**.57
        else:
            decay = (age-.50)*2.
            ring = .65+.98*decay
            h += radius*(1-decay)*(.42*exp(-((d-ring)/.17)**2)-.35*exp(-(d/.53)**2))
    return max(.011,h) * min(1,max(0,(1-fraction)/.08))**.58

def floor_mesh(name, material, t, underside=False):
    vertices = [(0,0,0 if underside else liquid_height(0,0,t,0))]
    faces = []
    for ring in range(1,RINGS+1):
        u = ring/RINGS
        for ray in range(RAYS):
            a = 2*pi*ray/RAYS
            radius = surface_edges(a)
            if underside:
                radius += .021 + .011*cos(9*a)
            x,y=u*radius*cos(a),u*radius*sin(a)
            z= -.004 if underside else liquid_height(x,y,t,u)
            vertices.append((x,y,z))
    def index(ring,ray):
        return 1+(ring-1)*RAYS+ray%RAYS
    for ray in range(RAYS):
        faces.append((0,index(1,ray),index(1,ray+1)))
    for ring in range(2,RINGS+1):
        for ray in range(RAYS):
            faces.append((index(ring-1,ray),index(ring,ray),index(ring,ray+1),index(ring-1,ray+1)))
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    mesh.materials.append(material)
    for face in mesh.polygons: face.use_smooth=True

def shader(name, colors, rough, metal, scale, bump_strength):
    m=bpy.data.materials.new(name);m.use_nodes=True
    tree=m.node_tree;nodes,links=tree.nodes,tree.links
    p=nodes.get("Principled BSDF")
    p.inputs["Metallic"].default_value=metal
    p.inputs["Roughness"].default_value=rough
    p.inputs["Coat Weight"].default_value=.4
    p.inputs["Coat Roughness"].default_value=.12
    tex=nodes.new("ShaderNodeTexCoord")
    noise=nodes.new("ShaderNodeTexNoise")
    links.new(tex.outputs["Object"],noise.inputs["Vector"])
    noise.inputs["Scale"].default_value=scale
    noise.inputs["Detail"].default_value=3.5
    noise.inputs["Distortion"].default_value=.52
    ramp=nodes.new("ShaderNodeValToRGB")
    palette=ramp.color_ramp
    palette.elements[0].position=.23;palette.elements[0].color=(*colors[0],1)
    palette.elements[1].position=.78;palette.elements[1].color=(*colors[2],1)
    mid=palette.elements.new(.49);mid.color=(*colors[1],1)
    links.new(noise.outputs["Fac"],ramp.inputs["Fac"])
    links.new(ramp.outputs["Color"],p.inputs["Base Color"])
    micro=nodes.new("ShaderNodeTexNoise")
    links.new(tex.outputs["Object"],micro.inputs["Vector"])
    micro.inputs["Scale"].default_value=34.;micro.inputs["Detail"].default_value=2.
    bump=nodes.new("ShaderNodeBump");bump.inputs["Strength"].default_value=bump_strength
    bump.inputs["Distance"].default_value=.012
    links.new(micro.outputs["Fac"],bump.inputs["Height"]);links.new(bump.outputs[0],p.inputs["Normal"])
    return m

def point_at(o,target):
    o.rotation_euler=(Vector(target)-o.location).to_track_quat("-Z","Y").to_euler()

for phase,pose in enumerate(POSES):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene;scene.name=pose;scene.world=bpy.data.worlds.new("Ambient steel")
    scene.world.color=(.12,.14,.16)
    liquid=shader("Sulphur-coloured fluid",[(.062,.042,.004),(.29,.235,.015),(.72,.55,.06)],.30,.12,3.4,.10)
    burned=shader("Perimeter stain",[(.007,.006,.003),(.020,.019,.011),(.060,.055,.015)],.48,.15,13,.28)
    floor_mesh("Contact stain",burned,0,True)
    floor_mesh("Bubbling surface",liquid,phase/4,False)
    # Attached and detached beads reinforce the uneven outline on a metal floor.
    droplets=[(.79,.16,.054,.028),(.79,.27,.019,.016),(.74,-.32,.030,.053),
              (-.71,-.32,.032,.043),(-.72,-.44,.020,.019),(.25,.79,.038,.022),
              (.37,.75,.017,.017),(.28,-.78,.023,.017),(-.57,.58,.042,.025)]
    for x,y,a,b in droplets:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=(x,y,.002))
        bead=bpy.context.object;bead.scale=(a,b,.018);bead.data.materials.append(liquid)
        for face in bead.data.polygons:face.use_smooth=True
    for label,loc,color,power,width,height in [
        ("Linear reflection",(-1.8,2.5,3.0),(.76,.87,1),220,2.0,.32),
        ("Cold panel",(1.4,1.2,3.4),(.73,.89,1),112,1.1,.5),
        ("Warm edge",(2,-2.2,1.6),(1,.78,.32),85,2.4,.6)]:
        light=bpy.data.lights.new(label,'AREA');light.energy=power;light.color=color
        light.shape='RECTANGLE';light.size=width;light.size_y=height
        obj=bpy.data.objects.new(label,light);bpy.context.collection.objects.link(obj);obj.location=loc;point_at(obj,(0,0,0))
    cam=bpy.data.cameras.new("Floor camera");cam.type="ORTHO";cam.ortho_scale=2.
    obj=bpy.data.objects.new("Floor camera",cam);bpy.context.collection.objects.link(obj);obj.location=(0,0,3);obj.rotation_euler=(0,0,0);scene.camera=obj
    scene.render.engine="CYCLES";scene.cycles.samples=24;scene.cycles.use_denoising=False
    scene.render.threads_mode="FIXED";scene.render.threads=5
    scene.render.resolution_x=scene.render.resolution_y=1024;scene.render.resolution_percentage=100
    scene.render.film_transparent=True;scene.render.image_settings.color_mode="RGBA"
    scene.view_settings.view_transform="AgX";scene.render.filepath=str(OUT/f"xeno_acid_pool_{pose}.png")
    bpy.ops.render.render(write_still=True)
