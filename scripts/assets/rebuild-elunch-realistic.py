"""Native Blender rebuild: anatomical chef with an attributed artist portrait.
The PrintedReality head keeps its sculpted volume and source UV texture.
Coordinates are Y up while authoring; saved Blender scene is Z up.
"""
import bpy, bmesh, math, json, random, gzip, shutil, tempfile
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
    if name=='skin':b.inputs['Subsurface Weight'].default_value=.08
    M[name]=m
for args in [('skin','D0AA99',.69),('enamel','E6D9BD',.38),('lip','B77464',.76),('crease','794C3A',.9),('hair','655043',.8),('white','F4EEDF',.72),('apron','303130',.90),('shirt','D8C8A8',.92),('shirt-seam','C4B596',.93),('stitch','8C9B89',.8),('eye','E5DED0',.30),('iris','6F7B77',.35),('pupil','202B2A',.25),('wall','E9DFC9',.87),('tile','E9DFC9',.8),('oak','B78B5B',.6),('counter','F1E5CF',.62),('cabinet','EEE6D5',.75),('metal','A6A9A2',.32,.65),('black','171918',.4),('glass','202524',.23,.2),('rice','F5EDD8',.85),('chicken','DDA05B',.55),('chicken-cut','E7D1AA',.82),('sear','9B6036',.8),('green','477A3F',.8),('stem','86A75A',.8)]:material(*args)
# Roasted surface albedo is carried by the actual sliced geometry.
paint=M['chicken'].node_tree.nodes.new('ShaderNodeVertexColor');paint.layer_name='Albedo'
M['chicken'].node_tree.links.new(paint.outputs['Color'],M['chicken'].node_tree.nodes['Principled BSDF'].inputs['Base Color'])
# Fine cloth and limestone relief, kept physically small.
for name,distance,frequency in [('shirt',.002,220),('apron',.002,220),('white',.0008,100),('counter',.001,80)]:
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
        mod=o.modifiers.new('Soft manufactured edges','BEVEL');mod.width=bevel;mod.segments=3
        bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=mod.name)
    mod=o.modifiers.new('Weighted corner normals','WEIGHTED_NORMAL');mod.keep_sharp=True
    bpy.ops.object.modifier_apply(modifier=mod.name);return finish(o,name,mat,head)
def mesh(name,v,f,mat,head=False):
    d=bpy.data.meshes.new(name);d.from_pydata(v,[],f);d.update();o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);return finish(o,name,mat,head)
def tube(name,points,radius,mat,head=False):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.resolution_u=12;c.bevel_depth=radius;c.bevel_resolution=3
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
transforms={};rig=json.loads((human.DATA/'rigs/default.mhskel').read_text());skinweights=json.loads((human.DATA/'rigs/default_weights.mhw').read_text())['weights']
for side,tag in [(1,'l'),(-1,'r')]:
    suf='.L' if side>0 else '.R';s=joint('joint-'+tag+'-shoulder');e=joint('joint-'+tag+'-elbow');w=joint('joint-'+tag+'-hand')
    ne=Vector((side*2.55,3.95,1.15));nw=Vector((side*2.05,4.22,4.15))
    upper=transform_between(s,e,s,ne);lower=transform_between(e,w,ne,nw)
    forward=(joint('joint-'+tag+'-finger-3-1')-w).normalized();across=(joint('joint-'+tag+'-finger-2-1')-joint('joint-'+tag+'-finger-5-1')).normalized();normal=forward.cross(across).normalized();across=normal.cross(forward).normalized()
    desired=Vector((-side*.65,.10,.75)).normalized();dn=Vector((0,side,.08)).normalized();da=dn.cross(desired).normalized();dn=desired.cross(da).normalized()
    rotation=Matrix((da,dn,desired)).transposed()@Matrix((across,normal,forward))
    hand=Matrix.Translation(nw)@rotation.to_4x4()@Matrix.Scale(.78,4)@Matrix.Translation(-w)
    for bone in skinweights:
        if not bone.endswith(suf):continue
        if bone.startswith('upperarm'):transforms[bone]=upper
        elif bone.startswith('lowerarm'):transforms[bone]=lower
        elif bone.startswith(('wrist','finger','metacarpal')):transforms[bone]=hand
    # Bend each finger's actual phalanges around the tray rim, instead of
    # stretching a straight hand into a serving pose.
    for digit in range(2,6):
        parent=hand
        for segment,angle in [(1,-.12),(2,-.38),(3,-.30)]:
            name=f'finger{digit}-{segment}{suf}'
            ids=rig['joints'][rig['bones'][name]['head']]
            pivot=sum((source_vertices[i] for i in ids),Vector())/len(ids)
            bend=Matrix.Translation(pivot)@Matrix.Rotation(-side*angle,4,across)@Matrix.Translation(-pivot)
            parent=parent@bend;transforms[name]=parent

    # Contact targets follow the tilted vessel's underside. Each digit keeps
    # its own phalange chain and converges to a different support point.
    for digit in range(2,6):
        names=[f'finger{digit}-{j}{suf}' for j in (1,2,3)]
        matrices=[transforms[name].copy() for name in names]
        heads=[]
        for name in names:
            ids=rig['joints'][rig['bones'][name]['head']]
            heads.append(sum((source_vertices[i] for i in ids),Vector())/len(ids))
        ids=rig['joints'][rig['bones'][names[-1]]['tail']]
        tip=sum((source_vertices[i] for i in ids),Vector())/len(ids)
        x=.40+.04*(digit-2);z=.63-.04*(digit-2)
        y=2.21-math.tan(.20)*(z-.32)-.014
        goal=(Vector((side*x/1.03,y,z))-offset)/scale
        for iteration in range(16):
            for j in (2,1,0):
                pivot=matrices[j]@heads[j];end=matrices[-1]@tip
                if (end-pivot).length<1e-5 or (goal-pivot).length<1e-5:continue
                q=(end-pivot).rotation_difference(goal-pivot);q=Quaternion(q.axis,min(.12,q.angle))
                correction=Matrix.Translation(pivot)@q.to_matrix().to_4x4()@Matrix.Translation(-pivot)
                for k in range(j,3):matrices[k]=correction@matrices[k]
        for name,matrix in zip(names,matrices):transforms[name]=matrix
        print('GRIP',tag,digit,'target error',round((matrices[-1]@tip-goal).length*scale,4))

    # Position the thumb on the tray rim with a short constrained CCD solve.
    thumb_names=[f'finger1-{j}{suf}' for j in (1,2,3)]
    thumb_matrices=[hand.copy() for _ in thumb_names]
    heads=[]
    for name in thumb_names:
        ids=rig['joints'][rig['bones'][name]['head']]
        heads.append(sum((source_vertices[i] for i in ids),Vector())/len(ids))
    ids=rig['joints'][rig['bones'][thumb_names[-1]]['tail']]
    tip=sum((source_vertices[i] for i in ids),Vector())/len(ids)
    goal=(Vector((side*.622/1.03,2.390,.520))-offset)/scale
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
        posed[vi]+=(matrix@fitted[vi])*weight;totals[vi]+=weight
for i in range(len(posed)):
    posed[i]=(posed[i]/totals[i] if totals[i] else fitted[i])*scale+offset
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
    if 2.6<c.y<7.05 and abs(c.x)<3.3 and not(abs(c.x)<.70 and c.y>(6.58 if c.z>.5 else 6.83)+.24*(abs(c.x)/.70)**2):shirt_faces.append(ids)
shirt=mesh('Tailored cotton T-shirt',[tuple(v) for v in posed],shirt_faces,'shirt')
# Displace the garment outwards from the skin, with very restrained cloth folds.
for v in shirt.data.vertices:
    p=v.co;p+=v.normal*.035;front=p.z>-.95
    p.x*=1.045
    p.z+=(.050 if front else -.035)+.006*math.sin(p.x*21+p.y*9)
# Subdivide both garments and anatomy. Remove skin concealed beneath the trousers and the separate portrait.
for v,p in zip(body.data.vertices,posed):v.co=p
bm=bmesh.new();bm.from_mesh(body.data);remove=[f for f in bm.faces if all(v.co.y<1.66 for v in f.verts) or any(v.co.y>3.10 for v in f.verts)];bmesh.ops.delete(bm,geom=remove,context='FACES');bm.to_mesh(body.data);bm.free()
for o in [body,shirt]:
    bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS');
    if o==shirt:
        boundary=[v for v in bm.verts if any(e.is_boundary for e in v.link_edges)]
        for iteration in range(8):bmesh.ops.smooth_vert(bm,verts=boundary,factor=.45,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    bm.to_mesh(o.data);bm.free()
    bpy.context.view_layer.objects.active=o;sub=o.modifiers.new('Anatomical surface subdivision','SUBSURF');sub.levels=2;bpy.ops.object.modifier_apply(modifier=sub.name)
# Gentle folds follow the armpits and waist, then a bound crew neckline.
for v in shirt.data.vertices:
    x,y,z=v.co
    if z>-.90:
        fold=.010*math.sin(33*x+13*y)*math.exp(-((abs(x)-.55)/.22)**2-((y-2.47)/.38)**2)
        fold+=.006*math.sin(28*x-17*y)*math.exp(-((y-1.90)/.25)**2)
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
    elif abs(middle.x)>.5 and middle.y>2.20:
        points=[tuple(v.co+v.normal*.004) for v in path[::max(1,len(path)//48)]]
        tube('Cotton sleeve hem',points+[points[0]],.010,'shirt')
bm.free()
solid=shirt.modifiers.new('Cotton thickness','SOLIDIFY');solid.thickness=.008

# Preserve the artist's volumetric sculpt and original UV portrait texture.
# Source: PrintedReality, Pinshape 50171, CC BY 4.0 (see source attribution).
skin=M['skin'];n=skin.node_tree.nodes.new('ShaderNodeVertexColor');n.layer_name='Albedo';skin.node_tree.links.new(n.outputs['Color'],skin.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
attr=body.data.color_attributes.new(name='Albedo',type='FLOAT_COLOR',domain='POINT')
for c in attr.data:c.color=skin.diffuse_color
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
    r,g,b=pixels[min(image.size[1]-1,max(0,int(uvco.y*image.size[1]))),min(image.size[0]-1,max(0,int(uvco.x*image.size[0])))][:3]
    if not(r>g*1.07 and g>b*1.025):clothing.append(face)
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
M['portrait'].node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value=.035
M['portrait'].node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.22
# A tapered cervical surface connects the head to the shirt opening.
neck_vertices=[];neck_faces=[]
for ring,(y,rx,rz,cz) in enumerate([(2.90,.17,.10,-.80),(2.99,.18,.17,-.80),(3.06,.185,.20,-.80),(3.16,.19,.20,-.80)]):
    for j in range(64):
        a=j*2*math.pi/64;neck_vertices.append((rx*math.cos(a),y,cz+rz*math.sin(a)))
        if ring:
            q=ring*64+j;n=ring*64+(j+1)%64;neck_faces.append((q-64,q,n,n-64))
neck=mesh('Anatomical neck blend',neck_vertices,neck_faces,'skin')
bm=bmesh.new();bm.from_mesh(neck.data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(neck.data);bm.free()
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
# The original charcoal apron is wide and follows the torso, with cloth folds.
vv=[];ff=[]
for j in range(31):
    t=j/30;y=1.50+1.15*t;w=.61-.19*t**5
    for i in range(41):
        x=(i/40*2-1)*w
        hit,point,normal,index=shirt.ray_cast(Vector((x,y,2)),Vector((0,0,-1)))
        z=(point.z if hit else -.50-.12*(x/w)**2)+.026+.008*math.sin(x*21)*(1-t)
        vv.append((x,y,z))
        if i and j:q=j*41+i;ff.append((q-42,q-41,q,q-1))
mesh('Charcoal cotton apron',vv,ff,'apron')
for side in (-1,1):
    tube('Apron strap',[(side*.39,2.65,-.51),(side*.30,2.94,-.61),(side*.23,3.12,-.86)],.033,'apron')
    tube('Apron stitching',[(side*.57,1.55,-.60),(side*.54,2.08,-.60),(side*.39,2.62,-.51)],.003,'stitch')
box('Apron buckle',(-.33,2.84,-.56),(.085,.065,.018),'metal',.008)
# A fresh open miniature kitchen in sage, warm stone and oak.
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
box('Stone countertop',(0,1.74,.50),(6.16,.18,2.16),'counter',.008)
for i in range(5):
    x=-2.36+i*1.18
    standing_panel('Inset cupboard',x,1.525,1.55,1.10,.045,'cabinet',.006,.12)
    box('Brushed handle',(x,1.38,1.57),(.25,.025,.035),'metal',.008)
island_run.extend(parts[first_island:])
first_rear=len(parts)
# The original kitchen uses a continuous limestone backsplash.
box('Limestone backsplash',(0,2.20,-1.37),(5.75,.80,.025),'tile',.01)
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
    box('Oak floating shelf',(-1.91,y,-1.24),(1.62,.065,.39),'oak',.018)
turned('Stoppered shelf bottle',-2.33,3.003,-1.21,[(0,.083),(.018,.092),(.23,.092),(.277,.052),(.37,.044),(.385,.053)],'vessel-glass')
turned('Bottle cork',-2.33,3.38,-1.21,[(0,.042),(.055,.052)],'oak')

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
        a=j*2*math.pi/48;bv.append((-1.71+radius*math.cos(a),y,-1.20+radius*math.sin(a)))
        if k:q=k*48+j;n=k*48+(j+1)%48;bf.append((q-48,n-48,n,q))
bf.append(tuple(6*48+j for j in range(48)))
bowl=mesh('Hollow ceramic bowl',bv,bf,'apron');bm=bmesh.new();bm.from_mesh(bowl.data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(bowl.data);bm.free()
standing_panel('Oven tower',2.38,-1.07,4.255,.97,.70,'counter',.008)
for y in (1.43,2.60):
    box('Oven fascia',(2.38,y,-.692),(.82,.86,.045),'black',.025)
    box('Oven glazing',(2.38,y-.06,-.66),(.67,.54,.025),'glass',.025)
    box('Oven handle',(2.38,y+.24,-.60),(.55,.03,.06),'metal',.009)
    for x in (2.12,2.64):uv('Oven dial',(x,y+.34,-.645),(.029,.029,.014),'metal',segments=16,rings=10)
rear_run.extend(parts[first_rear:])
first_props=len(parts)
# Compact induction top and utensils.
box('Induction hob',(2.17,1.845,.64),(1.05,.028,1.06),'black',.025)
for z in (.34,.91):
    pts=[(2.17+.20*math.cos(i*math.pi/16),1.865,z+.20*math.sin(i*math.pi/16)) for i in range(33)]
    tube('Hob ring',pts,.003,'metal')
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
    tray=mesh(name+' base',v,f,'white');bm=bmesh.new();bm.from_mesh(tray.data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(tray.data);bm.free()
    box(name+' rice bed',p(0,.115,0),(1.08*scale,.08*scale,.65*scale),'rice',.055*scale)
    for i in range(190):
        x=rng.uniform(-.50,.50);z=rng.uniform(-.28,.28)
        uv('Rice grain',p(x,.166,z),(.022*scale,.010*scale,.008*scale),'rice',segments=8,rings=6)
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
                char=math.exp(-(math.sin(z*24+x*9)/.35)**2)*max(0,math.cos(a))
                shade=.68+.32*noise-.48*char
                colors.append((.52*shade,.25*shade,.073*shade))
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
                    data['normals'].extend(round(c,5) for c in (normal@v.normal).normalized())
                    data['uvs'].extend(round(c,6) for c in uvco)
                    data['neckBlend'].append(round(me.color_attributes['NeckBlend'].data[vi].color[0],5))
                data['indices'].append(lookup[k])
        data['texture']='/landing/assets/projects/086-elunch-portrait-printedreality.png'
        data['neckColor']=list(M['skin'].diffuse_color[:3])
    else:
        for v in me.vertices:
            pos=mat@v.co
            if key[1]:pos-=HC
            data['positions'].extend(round(c,5) for c in pos);data['normals'].extend(round(c,5) for c in (normal@v.normal).normalized())
        if me.color_attributes.get('Albedo'):
            data['colors'].extend(round(c,5) for value in me.color_attributes['Albedo'].data for c in value.color[:3])
        elif data['colors']:
            data['colors'].extend(list(M[key[0]].diffuse_color[:3])*len(me.vertices))
        data['indices'].extend(base+i for tri in me.loop_triangles for i in tri.vertices)
    ev.to_mesh_clear()
for (name,h),b in batches.items():
    m=M[name];bs=m.node_tree.nodes.get('Principled BSDF');b['color']=list(m.diffuse_color[:3]);b['roughness']=bs.inputs['Roughness'].default_value;b['metalness']=bs.inputs['Metallic'].default_value
payload={'headOrigin':list(HC),'parts':list(batches.values()),'source':'Native Blender anatomical chef; Elon portrait by PrintedReality (CC BY 4.0); body topology by MakeHuman (CC0)','mealCount':4,'objects':[o.name for o in parts]}
(OUT/'web-source.json').write_text(json.dumps(payload,separators=(',',':')))
# Real renders, including an untextured head review.
scene.render.resolution_x=1376;scene.render.resolution_y=768
aim((.35,4.9,11),(0,3.0,0),6.5);scene.render.filepath=str(OUT/'scene.png');bpy.ops.render.render(write_still=True)
scene.render.resolution_x=800;scene.render.resolution_y=1000
for o in parts:o.hide_render=o.name not in [body.name,portrait.name,shirt.name,'Anatomical neck blend','Bound crew neckline'] and not any(s in o.name for s in ['eyeball','iris','Pupil','toque','crown','tooth'])
aim((0,3.65,5),(0,3.65,-.55),1.55);scene.render.filepath=str(OUT/'portrait.png');bpy.ops.render.render(write_still=True)
clay=bpy.data.materials.new('Clay review');clay.diffuse_color=(.4,.4,.4,1);scene.view_layers[0].material_override=clay
scene.render.filepath=str(OUT/'clay-portrait.png');bpy.ops.render.render(write_still=True)
scene.view_layers[0].material_override=None
aim((4.8,3.65,1.4),(0,3.65,-.55),1.55);scene.render.filepath=str(OUT/'profile.png');bpy.ops.render.render(write_still=True)
for o in parts:o.hide_render=False
scene.render.resolution_x=1376;scene.render.resolution_y=768;aim((.35,4.9,11),(0,3.0,0),6.5)
rotation=Matrix.Rotation(math.pi/2,4,'X')
for obj in scene.objects:obj.matrix_world=rotation@obj.matrix_world
bpy.ops.object.select_all(action='DESELECT')
for obj in parts:obj.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'elunch-chef-scene.glb'),export_format='GLB',use_selection=True)
bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'elunch-chef-scene.blend'))
print('EXPORT',len(parts),'native objects',len(batches),'web batches',sum(len(x['positions'])//3 for x in batches.values()),'vertices')
