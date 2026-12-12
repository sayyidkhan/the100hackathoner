"""Native Blender rebuild: anatomical chef with an attributed artist portrait.
The PrintedReality head keeps its sculpted volume and source UV texture.
Coordinates are Y up while authoring; saved Blender scene is Z up.
"""
import bpy, bmesh, math, json, random, gzip, shutil, tempfile, sys, runpy
from pathlib import Path
from mathutils import Vector, Matrix, Quaternion
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'output/elunch-musk/rebuild';OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
M={};parts=[];rng=random.Random(86)
def material(name,hexcode,rough=.6,metal=0):
    rgb=[int(hexcode[i:i+2],16)/255 for i in (0,2,4)]
    rgb=[((c+.055)/1.055)**2.4 if c>.04045 else c/12.92 for c in rgb]
    m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*rgb,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    if name in ('skin','portrait'):
        b.inputs['Subsurface Weight'].default_value=.035
        b.inputs['Specular IOR Level'].default_value=.22
    M[name]=m
# Median sRGB of the fitted portrait's forehead and both cheeks. The neck
# transition and painted anatomy share this single linearized base colour.
skin_tone='D99677'
for args in [('skin',skin_tone,.70),('enamel','E6D9BD',.38),('lip','B77464',.76),('crease','794C3A',.9),('hair','655043',.8),('white','F4EEDF',.72),('apron','303130',.90),('shirt','D8C8A8',.92),('shirt-seam','C4B596',.93),('stitch','8C9B89',.8),('eye','E5DED0',.30),('iris','6F7B77',.35),('pupil','202B2A',.25),('wall','E9DFC9',.87),('tile','DBBF9D',.43),('oak','BF864D',.45),('counter','F4E5D1',.36),('cabinet','9F653C',.52),('metal','D3BA92',.26,.72),('black','171918',.4),('glass','374244',.14,.32),('rice','F5EDD8',.85),('chicken','DDA05B',.55),('chicken-cut','E7D1AA',.82),('sear','9B6036',.8),('green','477A3F',.8),('stem','86A75A',.8)]:material(*args)
# Roasted surface albedo is carried by the actual sliced geometry.
paint=M['chicken'].node_tree.nodes.new('ShaderNodeVertexColor');paint.layer_name='Albedo'
M['chicken'].node_tree.links.new(paint.outputs['Color'],M['chicken'].node_tree.nodes['Principled BSDF'].inputs['Base Color'])
# Fine cloth and limestone relief, kept physically small.
for name,distance,frequency in [('skin',.0015,260),('shirt',.002,220),('apron',.002,220),('white',.0008,100),('counter',.001,80)]:
    nodes=M[name].node_tree.nodes;links=M[name].node_tree.links
    noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=frequency
    bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.18;bump.inputs['Distance'].default_value=distance
    links.new(noise.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],nodes.get('Principled BSDF').inputs['Normal'])
def finish(o,name,mat,head=False):
    o.name=name;o.data.materials.clear();o.data.materials.append(M[mat]);o['head']=head
    for p in o.data.polygons:p.use_smooth=True
    parts.append(o);return o
def uv(name,loc,scale,mat,head=False,segments=32,rings=20):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,location=loc);o=bpy.context.object;o.scale=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return finish(o,name,mat,head)
def box(name,loc,size,mat,bevel=.04,head=False):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.scale=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        mod=o.modifiers.new('Soft manufactured edges','BEVEL');mod.width=bevel;mod.segments=2 if bevel >= .014 else 1
        bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=mod.name)
    mod=o.modifiers.new('Weighted corner normals','WEIGHTED_NORMAL');mod.keep_sharp=True;o['planar']=True
    bpy.ops.object.modifier_apply(modifier=mod.name);return finish(o,name,mat,head)
def mesh(name,v,f,mat,head=False):
    d=bpy.data.meshes.new(name);d.from_pydata(v,[],f);d.update();o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);return finish(o,name,mat,head)
def tube(name,points,radius,mat,head=False):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.resolution_u=5 if radius>.01 else 2;c.bevel_depth=radius;c.bevel_resolution=2 if radius>.01 else 1
    s=c.splines.new('BEZIER');s.bezier_points.add(len(points)-1)
    for p,co in zip(s.bezier_points,points):p.co=co;p.handle_left_type=p.handle_right_type='AUTO'
    o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');o=bpy.context.object;o.select_set(False);return finish(o,name,mat,head)
def cylinder(name,loc,radius,height,mat):
    bpy.ops.mesh.primitive_cylinder_add(vertices=40,radius=radius,depth=height,location=loc,rotation=(math.pi/2,0,0));return finish(bpy.context.object,name,mat)
def g(x,y,a,b,c,d):return math.exp(-((x-a)/c)**2-((y-b)/d)**2)
# Realistic chef: a single anatomical body and neck, posed with the source rig weights.
import importlib.util, numpy as np
spec=importlib.util.spec_from_file_location('elunch_human',ROOT/'scripts/assets/elunch-human.py');human=importlib.util.module_from_spec(spec);spec.loader.exec_module(human)
body,source_vertices,groups=human.create_base(M['skin']);parts.append(body);body['head']=False
scale=.35;offset=Vector((0,.70,-1.0));HC=Vector((0,3.43,-.60))
fitted=source_vertices
def joint(name):return human.joint(source_vertices,groups,name)
def transform_between(a,b,newa,newb):
    axis=(b-a).normalized();ratio=(newb-newa).length/(b-a).length
    stretch=Matrix.Identity(3)
    for i in range(3):
        for j in range(3):stretch[i][j]+=(ratio-1)*axis[i]*axis[j]
    r=((b-a).rotation_difference(newb-newa).to_matrix()@stretch).to_4x4()
    return Matrix.Translation(newa)@r@Matrix.Translation(-a)
twists={}
transforms={};rig=json.loads((human.DATA/'rigs/default.mhskel').read_text());skinweights=json.loads((human.DATA/'rigs/default_weights.mhw').read_text())['weights']
def bone_endpoint(name,key):
    ids=rig['joints'][rig['bones'][name][key]]
    return sum((source_vertices[i] for i in ids),Vector())/len(ids)

for side,tag in [(1,'l'),(-1,'r')]:
    suf='.L' if side>0 else '.R';s=joint('joint-'+tag+'-shoulder');e=joint('joint-'+tag+'-elbow');w=joint('joint-'+tag+'-hand')
    ne=Vector((side*2.70,3.82,1.19))
    # Move the wrist toward the rounded corner as the palm shortens.
    # Keep the elbow fixed so the upper arm and the sleeve stay aligned.
    nw=(Vector((side*.733,2.191,.481))-offset)/scale
    upper=transform_between(s,e,s,ne);lower=transform_between(e,w,ne,nw)
    forward=(joint('joint-'+tag+'-finger-3-1')-w).normalized();across=(joint('joint-'+tag+'-finger-2-1')-joint('joint-'+tag+'-finger-5-1')).normalized();normal=forward.cross(across).normalized();across=normal.cross(forward).normalized()
    # The thumb side of the palm rises along the front corner of the dish.
    desired=Vector((-side*.76,-.28,.59)).normalized()
    da=Vector((side*.42,.42,.80)).normalized()
    dn=desired.cross(da).normalized();da=dn.cross(desired).normalized()
    rotation=Matrix((da,dn,desired)).transposed()@Matrix((across,normal,forward))
    hand=Matrix.Translation(nw)@rotation.to_4x4()@Matrix.Scale(.72,4)@Matrix.Translation(-w)
    # Distribute pronation along the radius. Interpolating the whole twist
    # at a single joint collapses the wrist when the palm turns upwards.
    axis=(nw-ne).normalized()
    delta=rotation.to_quaternion()@lower.to_quaternion().inverted()
    tangent=axis*Vector((delta.x,delta.y,delta.z)).dot(axis)
    twist=Quaternion((delta.w,*tangent)).normalized()
    if twist.w<0:twist.negate()
    twists[suf]=(ne,axis,(nw-ne).length,twist)
    for bone in skinweights:
        if not bone.endswith(suf):continue
        if bone.startswith('upperarm'):transforms[bone]=upper
        elif bone.startswith('lowerarm'):transforms[bone]=lower
        elif bone.startswith(('wrist','finger','metacarpal')):transforms[bone]=hand
    # Lay the four fingers in parallel along the inclined underside. Aim
    # each phalanx in turn so the distal joints cannot curl back into the palm.
    for digit in range(2,6):
        parent=hand
        for j in (1,2,3):
            name=f'finger{digit}-{j}{suf}'
            start=parent@bone_endpoint(name,'head')
            end=parent@bone_endpoint(name,'tail')
            pos=start*scale+offset
            if digit==2:
                # Curl the index pad up over the rolled front edge.
                dz=(.777,.79,.794)[j-1]-pos.z
                height=(2.16,2.196,2.255)[j-1]
            else:
                dz=(.661,.591,.524)[digit-3]-pos.z
                height=2.21-math.tan(.20)*(pos.z+dz-.32)-.024
            direction=Vector((-side*(4-j)*.062,height-pos.y,dz))
            turn=(end-start).rotation_difference(direction)
            parent=Matrix.Translation(start)@turn.to_matrix().to_4x4()@Matrix.Translation(-start)@parent
            transforms[name]=parent

    # Position the thumb on the tray rim with a short constrained CCD solve.
    thumb_names=[f'finger1-{j}{suf}' for j in (1,2,3)]
    thumb_matrices=[hand.copy() for _ in thumb_names]
    heads=[bone_endpoint(name,'head') for name in thumb_names]
    tip=bone_endpoint(thumb_names[-1],'tail')
    goal=(Vector((side*.616/1.03,2.356,.658))-offset)/scale
    for iteration in range(10):
        for j in (2,1,0):
            pivot=thumb_matrices[j]@heads[j];end=thumb_matrices[-1]@tip
            if (end-pivot).length<1e-5 or (goal-pivot).length<1e-5:continue
            q=(end-pivot).rotation_difference(goal-pivot)
            q=Quaternion(q.axis,min(.20,q.angle))
            correction=Matrix.Translation(pivot)@q.to_matrix().to_4x4()@Matrix.Translation(-pivot)
            for k in range(j,3):thumb_matrices[k]=correction@thumb_matrices[k]
    for name,matrix in zip(thumb_names,thumb_matrices):transforms[name]=matrix

# Blend transforms on the original shared skin weights, so elbows are continuous.
posed=[Vector() for v in fitted];totals=[0]*len(fitted)
for bone,entries in skinweights.items():
    matrix=transforms.get(bone,Matrix.Identity(4))
    for vi,weight in entries:
        point=matrix@fitted[vi]
        if bone.startswith('lowerarm'):
            pivot,axis,length,twist=twists[bone[-2:]]
            t=max(0,min(1,(point-pivot).dot(axis)/length))
            point=pivot+Quaternion().slerp(twist,t*t*(3-2*t))@(point-pivot)
        posed[vi]+=point*weight;totals[vi]+=weight
for i in range(len(posed)):
    posed[i]=(posed[i]/totals[i] if totals[i] else fitted[i])*scale+offset
    # Keep the fleshy heel of the palm and the distal forearm at full volume.
    p=posed[i]
    if abs(p.x)>.56 and p.z>-.52:
        t=min(1,max(0,(p.z+.584)/1.065))
        axis_x=math.copysign(.945-.212*t,p.x)
        # Taper toward the smaller wrist and keep the underside of the
        # forearm clear of the worktop without shifting the grip.
        taper=math.exp(-((p.z-.045)/.245)**2)
        bulge=.12*math.exp(-((p.z-.36)/.19)**2)+.08*math.exp(-((p.z+.27)/.24)**2)-.08*taper
        p.x+=bulge*(p.x-axis_x)
        p.y+=bulge*(p.y-(2.04+.151*t))+.016*taper
    posed[i].x*=1+.03*max(0,min(1,(3.35-posed[i].y)/.35))
    posed[i].y-=.055*math.exp(-((abs(posed[i].x)-.70)/.35)**2-((posed[i].y-2.88)/.25)**2)
# Dress the lower body on the same posed MakeHuman topology as the shirt.
# Keep the knees and hips, ease the cloth away from the skin, and cut the
# openings at level planes so both trouser cuffs meet the work shoes cleanly.
material('trousers','41474A',.91)
material('clogs','343436',.66)
material('outsole','232428',.86)
def garment_height(y): return 1.68 + (y-1.68)*.82
sole_y=garment_height(-2.18)
legfaces=[list(p.vertices) for p in body.data.polygons
          if all(posed[i].y < 1.90 and abs(posed[i].x)<1.0 for i in p.vertices)]
pants=mesh('Chef trousers',posed,legfaces,'trousers')
bm=bmesh.new();bm.from_mesh(pants.data)
bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
for height,top in [(1.71,True),(-1.89,False)]:
    bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),
        dist=.00001,plane_co=(0,height,0),plane_no=(0,1,0),clear_outer=top,clear_inner=not top)
bm.normal_update()
for v in bm.verts:
    x,y,z=v.co
    ease=min(1,max(0,(1.69-y)*5))
    ankle=min(1,max(0,(-.6-y)/1.2))
    # Open the legs from calf to cuff, with a little fabric gathering at the ankle.
    v.co+=v.normal*(.021+ease*(.025+.065*ankle+.009*math.sin(24*y+5*x)))
    v.co.y=garment_height(y)
bm.to_mesh(pants.data);bm.free()
sub=pants.modifiers.new('Soft workwear','SUBSURF');sub.levels=1
# Rounded kitchen clogs with a flat contact patch, raised instep and rubber sole.
def shoe_shell(name,side,rings,mat):
    v=[];f=[];n=32
    for k,(h,w,heel,toe) in enumerate(rings):
        for j in range(n):
            a=2*math.pi*j/n;c=math.cos(a);t=math.sin(a)
            x=w*math.copysign(abs(c)**.82,c)*(1+.08*t)
            z=(toe if t>0 else heel)*math.copysign(abs(t)**.82,t)
            v.append((side*.68+x+side*.07*z,sole_y+h,-.98+z))
            if k:
                b=k*n+j;d=k*n+(j+1)%n;f.append((b-n,b,d,d-n))
    f.extend([tuple(range(n)),tuple(reversed(range((len(rings)-1)*n,len(rings)*n)))])
    return mesh(name,v,f,mat)
for side,label in [(-1,'right'),(1,'left')]:
    shoe_shell('Kitchen clog sole '+label,side,[(0,.191,.232,.617),(.022,.205,.244,.635),(.069,.205,.244,.635),(.085,.198,.237,.626)],'outsole')
    shoe_shell('Kitchen clog upper '+label,side,[(.072,.197,.235,.626),(.125,.200,.236,.612),(.166,.19,.225,.566),(.202,.172,.205,.414),(.27,.155,.175,.258),(.32,.147,.163,.184)],'clogs')
# Fit a proper T-shirt to the unposed anatomical surface, then use the same pose.
shirt_faces=[]
for poly in body.data.polygons:
    ids=list(poly.vertices);c=sum((source_vertices[i] for i in ids),Vector())/len(ids)
    # Torso and upper half of the upper arms, with a real neck opening.
    if 2.6<c.y<7.05 and abs(c.x)<3.04 and not(abs(c.x)<.70 and c.y>(6.58 if c.z>.5 else 6.83)+.24*(abs(c.x)/.70)**2):shirt_faces.append(ids)
shirt=mesh('Tailored cotton T-shirt',[tuple(v) for v in posed],shirt_faces,'shirt')
# Relax the torso before adding ease. Cloth spans small anatomical features.
bm=bmesh.new();bm.from_mesh(shirt.data)
chest=[v for v in bm.verts if v.link_faces and .12<abs(v.co.x)<.5 and 2.22<v.co.y<2.75 and v.co.z>-.84]
for _ in range(8):
    bmesh.ops.smooth_vert(bm,verts=chest,factor=.55,use_axis_x=False,use_axis_y=False,use_axis_z=True)
bm.to_mesh(shirt.data);bm.free();shirt.data.update()
for v in shirt.data.vertices:
    p=v.co;p+=v.normal*.035;front=p.z>-.95
    p.x*=1.025
    p.z+=(.055 if front else -.035)+.006*math.sin(p.x*21+p.y*9)
# Subdivide both garments and anatomy. Remove skin concealed beneath the trousers and the separate portrait.
for v,p in zip(body.data.vertices,posed):v.co=p
bm=bmesh.new();bm.from_mesh(body.data);remove=[f for f in bm.faces if all(v.co.y<1.66 for v in f.verts) or any(v.co.y>3.10 for v in f.verts)];bmesh.ops.delete(bm,geom=remove,context='FACES');bm.to_mesh(body.data);bm.free()
for o in [body,shirt]:
    bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS');
    if o==shirt:
        # Round the inset under the arm and keep the sleeve edge above the
        # elbow on both sides of the bend.
        underarm=[v for v in bm.verts if .48<abs(v.co.x)<.72 and 2.29<v.co.y<2.61]
        for _ in range(4):
            bmesh.ops.smooth_vert(bm,verts=underarm,factor=.46,use_axis_x=True,use_axis_y=True,use_axis_z=True)
        boundary=[v for v in bm.verts if any(e.is_boundary for e in v.link_edges)]
        for v in boundary:
            if abs(v.co.x)>.62 and 1.94<v.co.y<2.55:
                v.co.y=.29*v.co.y+.71*(2.35+.23*(abs(v.co.x)-.87))
        for iteration in range(8):bmesh.ops.smooth_vert(bm,verts=boundary,factor=.45,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    bm.to_mesh(o.data);bm.free()
    bpy.context.view_layer.objects.active=o;sub=o.modifiers.new('Anatomical surface subdivision','SUBSURF');sub.levels=2;bpy.ops.object.modifier_apply(modifier=sub.name)
# The cloth pulls toward each armpit, bunches above the bent elbow and
# relaxes toward the shoulder. Offset ridges give the two sleeves distinct folds.
for v in shirt.data.vertices:
    x,y,z=v.co
    u=abs(x)
    side=1 if x>0 else -1
    gather=g(u,y,.68,2.59,.245,.32)
    phase=38*(u-.615)+11*(y-2.55)+side*.64+6*math.sin(3*y+u)
    fold=gather*(.015*math.sin(phase)+.007*math.sin(1.85*phase+.6))
    hem=y-2.40-.34*(u-.78)+.045*math.sin(13*u+side)
    fold+=g(u,hem,.844,.14,.195,.15)*(.010*math.sin(58*hem)+.003*math.cos(95*hem))
    if z>-.90:
        # Bring the front collar binding back toward the throat.
        v.co.z-=.019*g(x,y,0,2.94,.15,.065)
        fold+=.008*math.sin(28*x-17*y)*math.exp(-((y-1.90)/.25)**2)
        fold+=.007*math.sin(76*(y-2.92-.98*u*u))*g(u,y,.115,2.899,.21,.076)
        fold+=.008*math.sin(36*u-9*y+side)*g(u,y,.39,2.836,.175,.20)
    v.co+=v.normal*fold
shirt.data.update()
bm=bmesh.new();bm.from_mesh(shirt.data)
remaining={e for e in bm.edges if e.is_boundary}
while remaining:
    first=remaining.pop();path=[first.verts[0],first.verts[1]]
    while True:
        adjacent=[e for e in path[-1].link_edges if e in remaining]
        if not adjacent:break
        edge=adjacent[0];remaining.remove(edge);nxt=edge.other_vert(path[-1])
        if nxt==path[0]:break
        path.append(nxt)
    middle=sum((v.co for v in path),Vector())/len(path)
    if middle.y>2.92 and abs(middle.x)<.45:
        points=[tuple(v.co+v.normal*.006) for v in path[::max(1,len(path)//60)]]
        tube('Bound crew neckline',points+[points[0]],.009,'shirt-seam')
    elif abs(middle.x)>.5 and middle.y>2.0:
        points=[tuple(v.co+v.normal*.004) for v in path[::max(1,len(path)//30)]]
        tube('Cotton sleeve hem',points+[points[0]],.009,'shirt-seam')
bm.free()
solid=shirt.modifiers.new('Cotton thickness','SOLIDIFY');solid.thickness=.008

# Preserve the artist's volumetric sculpt and original UV portrait texture.
# Source: PrintedReality, Pinshape 50171, CC BY 4.0 (see source attribution).
skin=M['skin']
nodes=skin.node_tree.nodes;links=skin.node_tree.links
n=nodes.new('ShaderNodeVertexColor');n.layer_name='Albedo'
grain=nodes.new('ShaderNodeTexNoise')
grain.inputs['Scale'].default_value=52
grain.inputs['Detail'].default_value=3
links.new(nodes.new('ShaderNodeTexCoord').outputs['Object'],grain.inputs['Vector'])
tint=nodes.new('ShaderNodeMixRGB');tint.blend_type='MULTIPLY'
tint.inputs[0].default_value=.23
lift=nodes.new('ShaderNodeMath');lift.operation='MULTIPLY';lift.inputs[1].default_value=2
links.new(grain.outputs['Fac'],lift.inputs[0])
links.new(n.outputs['Color'],tint.inputs[1]);links.new(lift.outputs[0],tint.inputs[2])
links.new(tint.outputs[0],nodes['Principled BSDF'].inputs['Base Color'])
attr=body.data.color_attributes.new(name='Albedo',type='FLOAT_COLOR',domain='POINT')
# A little local variation on the arms keeps them from looking uniformly
# painted. Fade it to zero at the neck, where two skin surfaces meet.
for v,c in zip(body.data.vertices,attr.data):
    x,y,z=v.co
    arm=min(1,max(0,(abs(x)-.28)/.28))
    variation=.043*math.sin(34*x+11*z)*math.cos(41*y-14*z)+.029*math.cos(79*x+45*y+37*z)
    # A narrow warm crease across the inside elbow and the heel of the hand.
    crease=g(abs(x),y,.93,2.225-.32*(z+.46),.175,.018)*math.exp(-((z+.46)/.125)**2)
    crease+=g(abs(x),z,.744,.393+1.03*(y-2.19),.087,.018)
    variation-=.20*crease
    warmth=arm*(g(x,y,.96,2.16,.22,.18)+g(x,y,-.96,2.16,.22,.18))
    r,gc,b=skin.diffuse_color[:3]
    c.color=(r*(1+arm*variation),gc*(1+arm*variation-.06*warmth),b*(1+arm*variation-.05*warmth),1)
web=body.modifiers.new('Web surface budget','DECIMATE');web.ratio=.70
bpy.ops.object.select_all(action='DESELECT')
portrait_source=OUT/'source/printed-reality/Musk.obj'
if portrait_source.exists():
    bpy.ops.wm.obj_import(filepath=str(portrait_source),forward_axis='Y',up_axis='Z')
else:
    # The repository stores the original OBJ losslessly compressed. Extract
    # only for Blender's importer; texture nodes are assigned explicitly below.
    with tempfile.TemporaryDirectory(prefix='elunch-portrait-') as temp:
        obj_path=Path(temp)/'Musk.obj'
        with gzip.open(str(portrait_source)+'.gz','rb') as src,obj_path.open('wb') as dst:
            shutil.copyfileobj(src,dst)
        bpy.ops.wm.obj_import(filepath=str(obj_path),forward_axis='Y',up_axis='Z')
portrait=bpy.context.selected_objects[0];portrait.name='Elon portrait sculpt · PrintedReality CC BY 4.0'
# Remove the suit by its source UV albedo, only below the jaw region.
image=bpy.data.images.load(str(OUT/'source/printed-reality/Musk.png'));pixels=np.asarray(image.pixels[:]).reshape(image.size[1],image.size[0],4)
bm=bmesh.new();bm.from_mesh(portrait.data)
uvlayer=bm.loops.layers.uv.active;clothing=[]
for face in bm.faces:
    center=face.calc_center_median()
    if center.y>=-10 and not(center.y<-6 and center.z<0):continue
    uvco=sum((loop[uvlayer].uv for loop in face.loops),Vector((0,0)))/len(face.loops)
    r,green,b=pixels[min(image.size[1]-1,max(0,int(uvco.y*image.size[1]))),min(image.size[0]-1,max(0,int(uvco.x*image.size[0])))][:3]
    if not(r>green*1.07 and green>b*1.025):clothing.append(face)
bmesh.ops.delete(bm,geom=clothing,context='FACES')
bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=.0001,plane_co=(0,-12.8,0),plane_no=(0,1,0),clear_inner=True,clear_outer=False)
bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS');bm.to_mesh(portrait.data);bm.free()
# Uniform scale keeps the artist's facial proportions; the skull sits inside the toque.
# A restrained smile is sculpted into the lip corners and cheek volume.
# The original portrait UVs follow the deformation rather than projecting an image.
for v in portrait.data.vertices:
    x,y,z=v.co
    front=max(0,min(1,(z-5)/5))
    corner=math.exp(-((abs(x)-4.0)/1.9)**2-((y+6.0)/1.9)**2)*front
    cheek=math.exp(-((abs(x)-6)/2.5)**2-((y+1.5)/3.0)**2)*front
    v.co.y+=.65*corner+.22*cheek;v.co.z+=.18*cheek
    v.co=v.co*.0245+Vector((0,3.355,-.75))
material('portrait','FFFFFF',.70)
finish(portrait,portrait.name,'portrait')
image.pack()
node=M['portrait'].node_tree.nodes.new('ShaderNodeTexImage');node.image=image
M['portrait'].node_tree.links.new(node.outputs['Color'],M['portrait'].node_tree.nodes['Principled BSDF'].inputs['Base Color'])
# Curve the neck out to the collar and carry the nape up behind the
# sculpt's sloping cut. The last ring closes entirely inside the head.
neck_vertices=[];neck_faces=[]
profile=[(2.875,.177,.115),(2.94,.179,.144),(2.99,.185,.175),(3.04,.19,.189),
         (3.085,.194,.195),(3.12,.196,.198),(3.15,.198,.2),
         (3.175,.199,.201),(3.20,.198,.202),(3.235,.187,.191),(3.27,.151,.151)]
for ring,(y,rx,rz) in enumerate(profile):
    for j in range(64):
        a=j*math.tau/64
        u,d=math.cos(a),math.sin(a)
        # Paired tendons run from behind the ears toward the collarbones.
        tendon=.012*g(abs(u),y,.54+2.6*(y-2.99),3.04,.145,.136)*max(d,0)
        throat=.010*g(u,y,0,3.014,.29,.047)*max(d,0)
        neck_vertices.append(((rx+tendon)*u,y,-.811+(rz+tendon+throat)*d))
        if ring:
            q=ring*64+j;n=ring*64+(j+1)%64;neck_faces.append((q-64,q,n,n-64))
neck=mesh('Anatomical neck blend',neck_vertices,neck_faces,'skin')
# Blend the lower source neck into the body's skin albedo without changing the face texture.
blend=portrait.data.color_attributes.new(name='NeckBlend',type='FLOAT_COLOR',domain='POINT')
for v,c in zip(portrait.data.vertices,blend.data):
    w=max(0,min(1,(3.17-v.co.y)/.12));w=w*w*(3-2*w);c.color=(w,w,w,1)
nodes=M['portrait'].node_tree.nodes;links=M['portrait'].node_tree.links
attribute=nodes.new('ShaderNodeVertexColor');attribute.layer_name='NeckBlend'
mix=nodes.new('ShaderNodeMixRGB');mix.inputs[2].default_value=M['skin'].diffuse_color
links.new(attribute.outputs['Color'],mix.inputs[0]);links.new(node.outputs['Color'],mix.inputs[1]);links.new(mix.outputs[0],nodes['Principled BSDF'].inputs['Base Color'])
web=portrait.modifiers.new('Portrait web detail budget','DECIMATE');web.ratio=.16
# Tailored toque: measure the skull perimeter at the band's lower edge.
# The cloth has a small clearance, while its top flows into the pleated crown.
HC=Vector((0,3.43,-.60));hat_bottom=3.645;hat_top=3.795;hat_cz=-.75;N=96
skull=[v.co for v in portrait.data.vertices if abs(v.co.y-hat_bottom)<.012]
angles=np.array([math.atan2(v.z-hat_cz,v.x) for v in skull]);radii=np.array([math.hypot(v.x,v.z-hat_cz) for v in skull])
base=[]
for j in range(N):
    angle=j*2*math.pi/N;distance=np.abs(np.arctan2(np.sin(angles-angle),np.cos(angles-angle)))
    nearest=radii[distance<.065];base.append(float(max(nearest))+.006)
# Smooth the sewing line without shrinking it into the scalp.
base=[max(base[j],sum(base[(j+k)%N] for k in (-2,-1,0,1,2))/5) for j in range(N)]
v=[];f=[]
for k,(y,inset) in enumerate([(hat_bottom,0),(hat_bottom+.006,.002),(hat_top,0),(hat_top,-.009),(hat_bottom,-.009)]):
    for j in range(N):
        a=j*2*math.pi/N;r=base[j]+inset;v.append((r*math.cos(a),y,hat_cz+r*math.sin(a)))
        if k:q=k*N+j;n=k*N+(j+1)%N;f.append((q-N,n-N,n,q))
for j in range(N):f.append((4*N+j,4*N+(j+1)%N,(j+1)%N,j))
band=mesh('Cotton toque fitted band',v,f,'white')
bm=bmesh.new();bm.from_mesh(band.data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(band.data);bm.free()
points=[(base[j]*math.cos(j*2*math.pi/N),hat_bottom+.004,hat_cz+base[j]*math.sin(j*2*math.pi/N)) for j in range(N)]
tube('Cotton toque lower seam',points+[points[0]],.0025,'white')
v=[];f=[]
for i in range(41):
    t=i/40;y=hat_top+.30*t
    puff=1+.24*math.sin(min(t/.70,1)*math.pi/2)
    cap=1 if t<.70 else max(.002,math.cos((t-.70)/.30*math.pi/2))
    for j in range(N+1):
        a=j*2*math.pi/N;r=base[j%N]*puff*cap*(1+.035*math.cos(14*a)*math.sin(math.pi*t))
        v.append((r*math.cos(a),y,hat_cz+r*math.sin(a)))
        if i and j:q=i*(N+1)+j;f.append((q-N-2,q-N-1,q,q-1))
mesh('Pleated cotton crown',v,[tuple(reversed(face)) for face in f],'white')
# Fit the expression and cap together after measuring the neutral sculpt.
hat = [o for o in parts if 'toque' in o.name or 'crown' in o.name]
fit_portrait = runpy.run_path(str(ROOT/'scripts/assets/elunch-portrait.py'))['fit_portrait']
fit_portrait(portrait,hat,OUT,ROOT/'public/landing/assets/projects/086-elunch-musk-chef-light-v2.png')
# Ease the lower sculpt into the neck with a continuous radial slope.
# Near the join, follow the neck cylinder before rolling out to the jaw.
# Leave the chin, ears, face and all their UV coordinates intact.
for v,c in zip(portrait.data.vertices,portrait.data.color_attributes['NeckBlend'].data):
    x,y,z=v.co
    if y>3.30 or z>-.53:continue
    r=math.hypot(x,z+.811)
    if r<.10:continue
    depth=(z+.811)/r
    # Match the radius of the rings on the side and back of the neck.
    radius=.196+.002*depth*depth+.065*(y-3.12)
    delta=r-radius
    if abs(delta)>.066:continue
    ease=(1-(delta/.066)**2)**2
    weight=max(0,min(1,(3.30-y)/.055))*max(0,min(1,(-.53-z)/.06))
    smooth_r=r-.94*delta*ease*weight
    v.co.x=x*smooth_r/r
    v.co.z=-.811+(z+.811)*smooth_r/r
    fade=max(0,min(1,(.056-delta)/.05))*weight
    mix=max(c.color[0],fade*fade*(3-2*fade))
    c.color=(mix,mix,mix,1)
portrait.data.update()
# Match shading normals over the small overlap between the sculpt and the
# anatomical neck. Limit transfer to the join, leaving the jaw untouched.
def match_neck_normals():
    match=portrait.modifiers.new('Continuous neck shading','DATA_TRANSFER')
    match.object=neck
    match.use_loop_data=True
    match.data_types_loops={'CUSTOM_NORMAL'}
    match.loop_mapping='POLYINTERP_NEAREST'
    match.use_max_distance=True
    match.max_distance=.009
match_neck_normals()
# The original charcoal apron is wide and follows the torso, with cloth folds.
vv=[];ff=[]
for j in range(31):
    t=j/30;w=.61-.19*t**5
    for i in range(41):
        x=(i/40*2-1)*w
        y=1.50+1.15*t-.024*(1-(x/w)**2)*t**8
        hit,point,normal,index=shirt.ray_cast(Vector((x,y,2)),Vector((0,0,-1)))
        z=(point.z if hit else -.50-.12*(x/w)**2)+.033+.012*math.sin(x*21)*(1-t)
        z+=.009*math.sin(23*x+4*y)*math.sin(math.pi*t)
        vv.append((x,y,z))
        if i and j:q=j*41+i;ff.append((q-42,q-41,q,q-1))
mesh('Charcoal cotton apron',vv,ff,'apron')
straps=[]
for side in (-1,1):
    # Sample the shirt at each station so the bands rest on the chest.
    strap=[]
    for k in range(14):
        t=k/13
        x=side*(.387-.145*t)
        y=2.637+.436*t
        hit,point,normal,index=shirt.ray_cast(Vector((x,y,1)),Vector((0,0,-1)))
        if hit:strap.append((x,y,point.z+.015))
    strap.extend([(side*.223,3.095,-.832),(side*.187,3.107,-.947),(side*.116,3.123,-1.028)])
    straps.append(strap)
    tube('Apron stitching',[(side*.57,1.55,-.60),(side*.54,2.08,-.60),(side*.39,2.62,-.51)],.003,'stitch')
tube('Apron strap',straps[0]+[(0,3.129,-1.058)]+straps[1][::-1],.034,'apron')
buckle_z=straps[0][6][2]+.046
for dy in (-.032,.032):
    box('Apron buckle',(-.32,2.84+dy,buckle_z),(.103,.012,.013),'metal',.005)
for dx in (-.046,.046):
    box('Apron buckle',(-.32+dx,2.84,buckle_z),(.012,.066,.013),'metal',.005)
# Warm timber with fine grain following the length of the shelves and door stiles.
for name,stretch in [('oak',(1,16,16)),('cabinet',(18,1,18))]:
    tree=M[name].node_tree
    coords=tree.nodes.new('ShaderNodeTexCoord')
    scale_node=tree.nodes.new('ShaderNodeVectorMath');scale_node.operation='MULTIPLY'
    scale_node.inputs[1].default_value=stretch
    grain=tree.nodes.new('ShaderNodeTexNoise');grain.inputs['Scale'].default_value=4
    grain.inputs['Distortion'].default_value=.4
    tint=tree.nodes.new('ShaderNodeValToRGB')
    for point,level in zip(tint.color_ramp.elements,(.28,1.25)):
        point.color=(*(level*c for c in M[name].diffuse_color[:3]),1)
    tree.links.new(coords.outputs['Object'],scale_node.inputs[0])
    tree.links.new(scale_node.outputs[0],grain.inputs['Vector'])
    tree.links.new(grain.outputs[0],tint.inputs[0])
    tree.links.new(tint.outputs[0],tree.nodes['Principled BSDF'].inputs['Base Color'])
material('ceramic','EAD4AD',.28)
material('citrus','FFB517',.43)
material('herb','508441',.50)
material('lamp','FFF4D1',.34)
lamp=M['lamp'].node_tree.nodes['Principled BSDF']
lamp.inputs['Emission Color'].default_value=(1,.68,.32,1)
lamp.inputs['Emission Strength'].default_value=3

# Keep the serving pose fixed. Place the two furniture runs independently
# so the chef has a working aisle between the wall and the worktop lip.
rear_offset=-1.55
island_offset=.86
rear_run=[];island_run=[]
floor_back=-1.97+rear_offset
floor_front=1.73+island_offset
box('Diorama plinth',(0,sole_y-.10,(floor_back+floor_front)/2),(6.4,.20,floor_front-floor_back),'oak',.10)
def standing_panel(name,x,z,top,width,depth,mat,bevel,clearance=0):
    bottom=sole_y+clearance
    return box(name,(x,(bottom+top)/2,z),(width,top-bottom,depth),mat,bevel)
rear_run.append(standing_panel('Kitchen backdrop',0,-1.48,4.375,6.12,.16,'wall',.005))
first_island=len(parts)
standing_panel('Kitchen island',0,.64,1.67,5.95,1.74,'cabinet',.008)
box('Stone countertop',(0,1.74,.50),(6.16,.18,2.16),'counter',.023)
box('Island shadow reveal',(0,1.61,1.515),(5.89,.076,.03),'black',.004)
for i in range(5):
    x=-2.36+i*1.18
    standing_panel('Inset cupboard',x,1.525,1.55,1.10,.045,'cabinet',.006,.12)
    box('Brushed handle',(x,1.38,1.57),(.44,.036,.05),'metal',.008)
island_run.extend(parts[first_island:])
first_rear=len(parts)
# The original kitchen uses a continuous limestone backsplash.
box('Limestone backsplash',(-.545,2.30,-1.38),(4.89,1.00,.04),'tile',.008)
# The original light and dark artwork show the same sparse rear worktop:
# flat cabinet fronts, a kettle, a clasp jar, a mill and a small knife block.
material('rear-cabinet','E6DBC4',.73)
material('vessel-glass','ECEADF',.14)
glaze=M['vessel-glass'].node_tree.nodes.get('Principled BSDF')
glaze.inputs['Transmission Weight'].default_value=.94
glaze.inputs['IOR'].default_value=1.45
material('jar-fill','E5D6B7',.88)
material('kettle','252927',.29,.22)
def turned(name,x,y,z,profile,mat,n=24):
    # Profile runs from base to lip. Cap both ends and keep the silhouette
    # smooth without adding subdivision to each jar and appliance.
    vs=[];fs=[]
    for k,(h,r) in enumerate(profile):
        for j in range(n):
            a=2*math.pi*j/n;vs.append((x+r*math.cos(a),y+h,z+r*math.sin(a)))
            if k:
                i=k*n+j;t=k*n+(j+1)%n;fs.append((i-n,i,t,t-n))
    fs+=[tuple(range(n)),tuple(reversed(range((len(profile)-1)*n,len(profile)*n)))]
    return mesh(name,vs,fs,mat)

# Leave the rear of the aisle open below the slight worktop overhang.
box('Rear worktop',(-.545,1.77,-1.035),(4.89,.08,.73),'counter',.012)
box('Rear cabinet plinth',(-.545,sole_y+.08,-1.08),(4.75,.16,.52),'rear-cabinet',.015)
base=sole_y+.15;top=1.73
box('Rear cabinet carcass',(-.545,(base+top)/2,-1.07),(4.84,top-base,.63),'rear-cabinet',.008)
for j in range(5):
    box('Handleless rear door',(-2.47+j*.965,(base+top)/2,-.736),(.947,top-base-.035,.048),'rear-cabinet',.009)
for y in (2.97,3.69):
    box('Oak floating shelf',(-1.91,y,-1.24),(1.82,.082,.48),'oak',.014)
    box('Recessed shelf light',(-1.91,y-.042,-1.15),(1.67,.009,.026),'lamp',.003)
# A small basil plant. Folded blades catch light along each central rib.
botany=random.Random(42)
def leaf(x,y,z,a,length,rise,width):
    v=[];f=[]
    for i in range(5):
        t=i/4;w=width*(.025+math.sin(math.pi*t)**.8)
        for j in (-1,0,1):
            r=length*t
            v.append((x+r*math.cos(a)-j*w*math.sin(a),y+rise*t+.065*math.sin(math.pi*t)-abs(j)*w*.5,z+r*math.sin(a)+j*w*math.cos(a)))
        if i:
            k=i*3;f.extend([(k-3,k-2,k+1,k),(k-2,k-1,k+2,k+1)])
    mesh('Fresh basil leaf',v,f,'herb')
px,pz=-2.44,-1.19
turned('Stoneware herb pot',px,3.731,pz,[(0,.107),(.02,.116),(.221,.155),(.234,.16),(.245,.156),(.245,.137),(.206,.135)],'ceramic')
turned('Potting mix',px,3.935,pz,[(0,.132),(.014,.132)],'apron',16)
for i in range(28):
    a=i*2.4
    leaf(px,3.948,pz,a,botany.uniform(.135,.29),.31-.013*i,botany.uniform(.045,.084))

turned('Stoppered shelf bottle',-2.33,3.011,-1.21,[(0,.083),(.018,.092),(.23,.092),(.277,.052),(.37,.044),(.385,.053)],'vessel-glass')
turned('Bottle cork',-2.33,3.388,-1.21,[(0,.042),(.055,.052)],'oak')

worktop_y=1.81
kx,kz=-2.60,-1.04
turned('Electric kettle',kx,worktop_y,kz,[(0,.165),(.025,.193),(.065,.199),(.13,.191),(.34,.158),(.43,.128),(.46,.12)],'kettle')
turned('Kettle lid',kx,worktop_y,kz,[(.457,.123),(.473,.115),(.487,.072)],'black')
turned('Kettle lid knob',kx,worktop_y,kz,[(.485,.031),(.513,.041)],'black')
tube('Kettle loop handle',[(kx+.122,2.225,kz),(kx+.245,2.22,kz),(kx+.278,2.10,kz),(kx+.26,1.981,kz),(kx+.172,1.958,kz)],.029,'kettle')
# Spout rises from the shoulder on the opposite side of the handle.
spout=turned('Kettle pouring lip',0,0,0,[(0,.08),(.07,.071),(.14,.048)],'kettle')
spout.location=(kx-.11,2.114,kz);spout.rotation_euler.z=.70
turned('Kettle steel foot',kx,worktop_y,kz,[(.027,.195),(.042,.196)],'metal')

jx,jz=-1.62,-.94
turned('Clasp pantry jar',jx,worktop_y,jz,[(0,.12),(.02,.145),(.32,.145),(.35,.13),(.38,.129)],'vessel-glass')
turned('Dry pantry contents',jx,worktop_y,jz,[(.018,.119),(.038,.132),(.247,.132),(.26,.092)],'jar-fill')
turned('Jar glass lid',jx,worktop_y,jz,[(.374,.127),(.389,.143),(.411,.135),(.42,.108)],'vessel-glass')
turned('Jar retaining wire',jx,worktop_y,jz,[(.341,.137),(.355,.137)],'metal')
tube('Jar clasp',[(jx-.041,2.18,jz+.133),(jx-.040,2.112,jz+.158),(jx+.040,2.112,jz+.158),(jx+.041,2.18,jz+.133)],.007,'metal')

turned('Pepper mill',1.12,worktop_y,-1.01,[(0,.085),(.025,.099),(.15,.088),(.29,.066),(.34,.083),(.367,.088),(.40,.066),(.41,.035)],'black')
turned('Mill adjustment screw',1.12,worktop_y,-1.01,[(.41,.018),(.428,.019)],'metal')
box('Knife block', (1.53,2.0,-1.015),(.32,.38,.25),'kettle',.019)
for j in range(3):
    handle=box('Seated knife handle',(1.424+j*.101,2.26+j*.017,-1.015),(.047,.209+j*.033,.059),'black',.014)
    handle.rotation_euler.z=.12-.10*j
# A hollow bowl, with a visible interior and rolled lip.
bv=[];bf=[]
for k,(radius,y) in enumerate([(.10,3.005),(.15,3.02),(.23,3.12),(.235,3.14),(.215,3.14),(.20,3.12),(.08,3.035)]):
    for j in range(48):
        a=j*2*math.pi/48;bv.append((-1.71+radius*math.cos(a),y+.007,-1.20+radius*math.sin(a)))
        if k:q=k*48+j;n=k*48+(j+1)%48;bf.append((q-48,n-48,n,q))
bf.append(tuple(6*48+j for j in range(48)))
bowl=mesh('Hollow ceramic bowl',bv,bf,'apron');bm=bmesh.new();bm.from_mesh(bowl.data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(bowl.data);bm.free()
standing_panel('Oven tower',2.38,-1.07,4.255,.97,.70,'rear-cabinet',.012)
box('Upper oven door',(2.38,3.645,-.70),(.93,1.17,.055),'rear-cabinet',.009)
for y in (1.43,2.60):
    box('Oven fascia',(2.38,y,-.692),(.926,.89,.045),'black',.025)
    box('Oven glazing',(2.38,y-.06,-.66),(.796,.535,.025),'glass',.025)
    box('Oven handle',(2.38,y+.24,-.60),(.745,.045,.07),'metal',.011)
    for x in (2.05,2.71):
        box('Oven standoff',(x,y+.24,-.644),(.04,.045,.068),'metal',.005)
    for dy in (-.20,-.12,-.04):
        box('Oven rack',(2.38,y+dy,-.646),(.66,.012,.004),'kettle',.001)
    for x in (2.323,2.358,2.402,2.437):
        box('Timer segment',(x,y+.345,-.666),(.018,.035,.005),'lamp',.002)
    box('Oven trim',(2.38,y-.411,-.665),(.89,.019,.016),'metal',.002)
    for x in (2.12,2.64):uv('Oven dial',(x,y+.34,-.645),(.029,.029,.014),'metal',segments=16,rings=10)
rear_run.extend(parts[first_rear:])
first_props=len(parts)
# Induction glass with flush etched markings. Flat annuli avoid dense bevelled tubes.
box('Induction trim',(2.17,1.84,.64),(1.08,.017,1.10),'metal',.006)
box('Induction hob',(2.17,1.853,.64),(1.05,.016,1.07),'glass',.006)
def etching(x,z,r,width,n):
    v=[];f=[]
    for i in range(n):
        a=2*math.pi*i/n
        for d in (r-width,r):
            v.append((x+d*math.cos(a),1.862,z+d*math.sin(a)))
        k=i*2;j=(k+2)%(2*n);f.append((k,j,j+1,k+1))
    mesh('Hob ring',v,f,'metal')
for z in (.37,.85):
    etching(2.115,z,.213,.009,40)
    etching(2.115,z,.154,.004,36)
for z in (.49,.63,.77):etching(2.556,z,.035,.008,16)

# A small prep board balances the glass cooktop. Cut citrus exposes the pith and segments.
box('Maple prep board',(-2.19,1.875,.76),(1.02,.09,.78),'oak',.042)
for x,z,angle in [(-2.39,.65,.36),(-2.06,.58,-.5)]:
    fruit=uv('Whole lemon',(x,2.056,z),(.18,.138,.139),'citrus',segments=16,rings=10)
    fruit.rotation_euler.y=angle
    leaf(x,2.17,z,angle+2,.20,.04,.059)
for h,r,mat in [(0,.156,'citrus'),(.085,.149,'ceramic')]:
    turned('Sliced lemon',-2.12,1.92+h,.934,[(0,r*.86),(.009 if h else .085,r)],mat,24)
for i in range(9):
    arc=[i*math.tau/9+.04+j*(math.tau/9-.08)/4 for j in range(5)]
    points=[(-2.12+r*math.cos(a),2.015,.934+r*math.sin(a)) for a,r in [(arc[2],.019)]+[(a,.133) for a in arc]]
    mesh('Lemon segment',points,[(0,5,4,3,2,1)],'citrus')
island_run.extend(parts[first_props:])
# Four complete lunch boxes, modelled as hollow vessels, food inset below rim.
def meal(name,center,scale=1):
    cx,cy,cz=center
    def p(x,y,z):return (cx+x*scale,cy+y*scale,cz+z*scale)
    # Continuous tapered ceramic shell, with rounded corners and a rolled rim.
    def rounded_ring(w,d,r,y):
        ring=[]
        for sx,sz,start in [(1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)]:
            for j in range(12):
                a=math.radians(start+j*90/12)
                ring.append(p(sx*(w/2-r)+r*math.cos(a),y,sz*(d/2-r)+r*math.sin(a)))
        return ring
    rings=[(1.17,.75,.10,0),(1.21,.79,.11,.035),(1.30,.88,.13,.215),(1.29,.87,.13,.235),(1.19,.77,.11,.235),(1.17,.75,.105,.212),(1.10,.68,.09,.075)]
    v=[];f=[];N=48
    for w,d,r,y in rings:v+=rounded_ring(w,d,r,y)
    for k in range(len(rings)-1):
        for i in range(N):a=k*N+i;b=k*N+(i+1)%N;f.append((a,b,b+N,a+N))
    f+=[tuple(reversed(range(N))),tuple((len(rings)-1)*N+i for i in range(N))]
    tray=mesh(name+' base',v,f,'ceramic');bm=bmesh.new();bm.from_mesh(tray.data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(tray.data);bm.free()
    box(name+' rice bed',p(0,.115,0),(1.08*scale,.08*scale,.65*scale),'rice',.055*scale)
    for i in range(166):
        x=rng.uniform(-.50,.50);z=rng.uniform(-.28,.28)
        grain=uv('Rice grain',p(x,rng.uniform(.161,.18),z),(.025*scale,.011*scale,.01*scale),'rice',segments=8,rings=6)
        grain.rotation_euler.y=rng.random()*math.pi
    # Sliced breast: curved roasted exterior and flat, pale cut surfaces.
    chicken_start=len(parts)
    for i in range(5):
        lo=-.49+i*.128;hi=lo+.115;v=[];f=[];colors=[];N=48;R=14
        for row in range(R+1):
            x=lo+(hi-lo)*row/R;radius=math.sqrt(max(.03,1-((x+.20)/.36)**2))
            for j in range(N):
                a=2*math.pi*j/N;z=.25*math.sin(a)*radius;y=.19+.16*math.cos(a)*radius;y=max(.174,y)
                v.append(p(x,y,z))
                noise=.5+.5*math.sin(x*211+z*183+math.sin(z*79)*2)
                char=math.exp(-(math.sin(x*24-z*6+.12*noise)/.51)**2)*max(0,math.cos(a))
                shade=.76+.24*noise-.68*char
                colors.append((.67*shade,.28*shade**1.6,.065*shade**2))
                if row:q=row*N+j;b=row*N+(j+1)%N;f.append((q-N,b-N,b,q))
        roast=mesh('Roasted chicken slice',v,f,'chicken')
        ca=roast.data.color_attributes.new(name='Albedo',type='FLOAT_COLOR',domain='POINT')
        for value,color in zip(ca.data,colors):value.color=(*color,1)
        bm=bmesh.new();bm.from_mesh(roast.data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(roast.data);bm.free()
        for side,row in [(-1,0),(1,R)]:
            edge=v[row*N:(row+1)*N];center=tuple(sum(q[k] for q in edge)/N for k in range(3));faces=[(N,j,(j+1)%N) if side>0 else (N,(j+1)%N,j) for j in range(N)]
            mesh('Chicken cut face',edge+[center],faces,'chicken-cut')
    pivot=Vector(p(-.20,.19,0));diagonal=Matrix.Translation(pivot)@Matrix.Rotation(-.30,4,'Y')@Matrix.Translation(-pivot)
    for item in parts[chicken_start:]:item.matrix_world=diagonal@item.matrix_world
    for x,z in ((.34,-.21),(.45,-.08),(.30,.02),(.44,.14),(.30,.24)):
        cylinder('Broccoli stalk',p(x,.20,z),.022*scale,.10*scale,'stem')
        for j in range(16):
            a=j*2.4;r=.065*math.sqrt(j/16)
            uv('Broccoli floret',p(x+math.cos(a)*r,.25+.055*math.sqrt(max(0,1-(r/.07)**2)),z+math.sin(a)*r),(.033*scale,.030*scale,.033*scale),'green',segments=8,rings=6)
first_held=len(parts)
meal('Presented lunch',(0,2.21,.32),.95)
pivot=Vector((0,2.21,.32));tilt=Matrix.Translation(pivot)@Matrix.Rotation(.20,4,'X')@Matrix.Translation(-pivot)
for item in parts[first_held:]:item.matrix_world=tilt@item.matrix_world
first_prepared=len(parts)
for x in (-1.05,0,1.05):meal('Prepared lunch',(x,1.84,.79),.76)
island_run.extend(parts[first_prepared:])
bpy.context.view_layer.update()
for run,dz in [(rear_run,rear_offset),(island_run,island_offset)]:
    shift=Matrix.Translation((0,0,dz))
    for obj in run:obj.matrix_world=shift@obj.matrix_world
# Native scene: studio light and a shadow-catching floor for review renders.
world=bpy.data.worlds.new('Warm studio');bpy.context.scene.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.65,.65,.65,1);world.node_tree.nodes['Background'].inputs[1].default_value=.25
def area(name,loc,power,size):
    d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,2,0))-o.location).to_track_quat('-Z','Y').to_euler()
area('Large softbox',(-4,7,6),600,6);area('Broad fill',(4,5,3),300,5);area('Rim',(1,7,-4),220,4)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=40;scene.cycles.use_denoising=True;scene.view_settings.view_transform='AgX'
camdata=bpy.data.cameras.new('Review camera');cam=bpy.data.objects.new('Review camera',camdata);bpy.context.collection.objects.link(cam);scene.camera=cam;camdata.type='ORTHO'
def aim(loc,target,scale):
    cam.location=loc;forward=(Vector(target)-cam.location).normalized();right=forward.cross(Vector((0,1,0))).normalized();up=right.cross(forward).normalized();cam.rotation_euler=Matrix((right,up,-forward)).transposed().to_euler();camdata.ortho_scale=scale
scene.render.image_settings.file_format='PNG';scene.render.resolution_percentage=100
# Export evaluated world geometry into material batches; preserve the editable
# individual modelling objects in .blend. Head batches retain an animation pivot.
bpy.context.view_layer.update();deps=bpy.context.evaluated_depsgraph_get();batches={}
for obj in parts:
    if obj.data.materials[0].name=='skin' and not obj.data.color_attributes.get('Albedo'):
        ca=obj.data.color_attributes.new(name='Albedo',type='FLOAT_COLOR',domain='POINT')
        for c in ca.data:c.color=M['skin'].diffuse_color
    ev=obj.evaluated_get(deps);me=ev.to_mesh();me.calc_loop_triangles();key=(obj.data.materials[0].name,bool(obj.get('head')))
    if key not in batches:batches[key]={'name':key[0],'head':key[1],'positions':[],'normals':[],'indices':[],'colors':[],'uvs':[],'neckBlend':[]}
    data=batches[key];base=len(data['positions'])//3;mat=obj.matrix_world;normal=mat.to_3x3().inverted().transposed()
    if key[0]=='portrait':
        # Split UV seams explicitly; deduplicate matching corner tuples.
        lookup={};layer=me.uv_layers.active.data
        for tri in me.loop_triangles:
            for li in tri.loops:
                vi=me.loops[li].vertex_index;v=me.vertices[vi];uvco=layer[li].uv
                k=(vi,round(uvco.x,6),round(uvco.y,6))
                if k not in lookup:
                    lookup[k]=len(data['positions'])//3
                    data['positions'].extend(round(c,5) for c in mat@v.co)
                    shading=me.corner_normals[li].vector if v.co.y<3.27 else v.normal
                    data['normals'].extend(round(c,5) for c in (normal@shading).normalized())
                    data['uvs'].extend(round(c,6) for c in uvco)
                    data['neckBlend'].append(round(me.color_attributes['NeckBlend'].data[vi].color[0],5))
                data['indices'].append(lookup[k])
        data['texture']='/landing/assets/projects/086-elunch-portrait-printedreality.webp'
        data['neckColor']=list(M['skin'].diffuse_color[:3])
    else:
        for v in me.vertices:
            pos=mat@v.co
            if key[1]:pos-=HC
            direction=(normal@v.normal).normalized()
            # Vertex normals alone round the whole slab. Keep the six large
            # planes flat and let the bevels interpolate between their axes.
            if obj.get('planar') and max(map(abs,direction))>.85:
                direction=Vector([math.copysign(1,c) if abs(c)>.85 else 0 for c in direction])
            data['positions'].extend(round(c,5) for c in pos)
            data['normals'].extend(round(c,5) for c in direction)
        if me.color_attributes.get('Albedo'):
            data['colors'].extend(round(c,5) for value in me.color_attributes['Albedo'].data for c in value.color[:3])
        elif data['colors']:
            data['colors'].extend(list(M[key[0]].diffuse_color[:3])*len(me.vertices))
        data['indices'].extend(base+i for tri in me.loop_triangles for i in tri.vertices)
    ev.to_mesh_clear()
for (name,h),b in batches.items():
    m=M[name];bs=m.node_tree.nodes.get('Principled BSDF');b['color']=list(m.diffuse_color[:3]);b['roughness']=bs.inputs['Roughness'].default_value;b['metalness']=bs.inputs['Metallic'].default_value
payload={'headOrigin':list(HC),'parts':list(batches.values()),'source':'Native Blender anatomical chef; Elon portrait by PrintedReality (CC BY 4.0); body topology by MakeHuman (CC0)','mealCount':4,'objects':[o.name for o in parts]}
runpy.run_path(str(ROOT/'scripts/assets/elunch-occlusion.py'))['bake_contacts'](payload,OUT)
(OUT/'web-source.json').write_text(json.dumps(payload,separators=(',',':')))
if '--web-only' in sys.argv:
    bpy.ops.wm.quit_blender()
    sys.exit(0)
# Real renders, including an untextured head review.
scene.render.resolution_x=1376;scene.render.resolution_y=768
aim((.35,4.9,11),(0,3.0,0),6.5);scene.render.filepath=str(OUT/'scene.png');bpy.ops.render.render(write_still=True)
scene.render.resolution_x=800;scene.render.resolution_y=1000
for o in parts:o.hide_render=o.name not in [body.name,portrait.name,shirt.name,'Anatomical neck blend','Bound crew neckline'] and not any(s in o.name for s in ['eyeball','iris','Pupil','toque','crown','tooth'])
aim((0,3.72,5),(0,3.72,-.55),1.55);scene.render.filepath=str(OUT/'portrait.png');bpy.ops.render.render(write_still=True)
clay=bpy.data.materials.new('Clay review');clay.diffuse_color=(.4,.4,.4,1);scene.view_layers[0].material_override=clay
scene.render.filepath=str(OUT/'clay-portrait.png');bpy.ops.render.render(write_still=True)
scene.view_layers[0].material_override=None
aim((4.8,3.72,1.4),(0,3.72,-.55),1.55);scene.render.filepath=str(OUT/'profile.png');bpy.ops.render.render(write_still=True)
for o in parts:o.hide_render=False
scene.render.resolution_x=1376;scene.render.resolution_y=768;aim((.35,4.9,11),(0,3.0,0),6.5)
bpy.context.view_layer.update()
rotation=Matrix.Rotation(math.pi/2,4,'X')
for obj in scene.objects:obj.matrix_world=rotation@obj.matrix_world
bpy.ops.object.select_all(action='DESELECT')
for obj in parts:obj.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'elunch-chef-scene.glb'),export_format='GLB',use_selection=True)
bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'elunch-chef-scene.blend'))
print('EXPORT',len(parts),'native objects',len(batches),'web batches',sum(len(x['positions'])//3 for x in batches.values()),'vertices')
