"""CC0 MakeHuman anatomical base, local shape fitting and Blender helpers."""
import bpy,bmesh,json,math
from pathlib import Path
from mathutils import Vector, Matrix
ROOT=Path(__file__).resolve().parents[2];DATA=ROOT/'output/elunch-musk/rebuild/source/makehuman/data'
def source_human():
    verts=[];uvs=[];faces=[];fuv=[];groups={};group=''
    for line in (DATA/'3dobjs/base.obj').read_text().splitlines():
        a=line.split()
        if not a:continue
        if a[0]=='v':verts.append(Vector(tuple(map(float,a[1:4]))))
        elif a[0]=='vt':uvs.append(tuple(map(float,a[1:3])))
        elif a[0]=='g':group=a[1]
        elif a[0]=='f':
            ids=[int(v.split('/')[0])-1 for v in a[1:]];groups.setdefault(group,set()).update(ids)
            if group=='body':faces.append(ids);fuv.append([int(v.split('/')[1])-1 for v in a[1:]])
    targets={'macrodetails/caucasian-male-young':.72,'macrodetails/caucasian-male-old':.28,'macrodetails/universal-male-young-averagemuscle-averageweight':.72,'macrodetails/universal-male-old-averagemuscle-averageweight':.28,'head/head-fat-incr':.22,'head/head-round':.12,'chin/chin-width-incr':.18,'mouth/mouth-angles-up':.35,'mouth/mouth-laugh-lines-in':.20,'cheek/l-cheek-volume-incr':.16,'cheek/r-cheek-volume-incr':.16}
    for name,amount in targets.items():
        for line in (DATA/'targets'/f'{name}.target').read_text().splitlines():
            a=line.split()
            if len(a)==4 and not a[0].startswith('#'):verts[int(a[0])]+=Vector(tuple(map(float,a[1:])))*amount
    return verts,faces,uvs,fuv,groups

def create_base(material):
    verts,faces,uvs,fuv,groups=source_human();me=bpy.data.meshes.new('Anatomical human topology');me.from_pydata(verts,[],faces);me.update()
    o=bpy.data.objects.new('Anatomical chef · editable body cage',me);bpy.context.collection.objects.link(o);me.materials.append(material)
    uv=me.uv_layers.new(name='MakeHuman UV')
    for poly,indices in zip(me.polygons,fuv):
        for li,ui in zip(poly.loop_indices,indices):uv.data[li].uv=uvs[ui]
    for p in me.polygons:p.use_smooth=True
    return o,verts,groups

def joint(verts,groups,name):return sum((verts[i] for i in groups[name]),Vector())/len(groups[name])

def review_base():
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    m=bpy.data.materials.new('Neutral skin');m.diffuse_color=(.54,.32,.21,1);m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=m.diffuse_color;m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.65
    o,v,groups=create_base(m);bpy.context.view_layer.objects.active=o;mod=o.modifiers.new('Anatomical subdivision','SUBSURF');mod.levels=2
    for side in ['l','r']:
        c=joint(v,groups,'joint-'+side+'-eye');print('EYE',side,list(c))
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,radius=.14,location=c);eye=bpy.context.object
        em=bpy.data.materials.get('Eye') or bpy.data.materials.new('Eye');em.diffuse_color=(.65,.64,.60,1);eye.data.materials.append(em)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,location=c+Vector((0,0,.139)));iris=bpy.context.object;iris.scale=(.057,.057,.01)
        im=bpy.data.materials.get('Iris') or bpy.data.materials.new('Iris');im.diffuse_color=(.045,.06,.055,1);iris.data.materials.append(im)
    scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=True;scene.world.color=(.5,.5,.5)
    for loc,power in [((-4,11,7),900),((4,9,5),650)]:
        d=bpy.data.lights.new('Softbox','AREA');d.energy=power;d.size=5;l=bpy.data.objects.new('Softbox',d);bpy.context.collection.objects.link(l);l.location=loc;l.rotation_euler=(Vector((0,7,0))-l.location).to_track_quat('-Z','Y').to_euler()
    cd=bpy.data.cameras.new('Face fitting camera');cam=bpy.data.objects.new('Face fitting camera',cd);bpy.context.collection.objects.link(cam);cam.location=(0,7.2,15);cam.rotation_euler=(0,0,0);cd.type='ORTHO';cd.ortho_scale=3.3;scene.camera=cam
    scene.render.resolution_x=800;scene.render.resolution_y=1000;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.filepath=str(ROOT/'output/elunch-musk/rebuild/base-portrait.png');bpy.ops.render.render(write_still=True)
    (ROOT/'output/elunch-musk/rebuild/base-coordinates.json').write_text(json.dumps({'vertices':[list(x) for x in v],'groups':{k:list(x) for k,x in groups.items()},'camera':{'centerY':7.2,'scale':3.3,'width':800,'height':1000}}))
if __name__=='__main__':review_base()
