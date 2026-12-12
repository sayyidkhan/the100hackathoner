"""Fit the PrintedReality sculpt to the original E-Lunch artwork in Y-up space."""
import json
import bpy
import numpy as np


def smooth(a, b, x):
    t = np.clip((x-a)/(b-a), 0, 1)
    return t*t*(3-2*t)


def fit_portrait(portrait, hat, output, artwork):
    ref = json.loads((output/'source/reference-landmarks.json').read_text())
    width, height = ref['sourceSize']
    cx, _ = ref['sourceCenter']
    landmarks = np.asarray(ref['uv']).reshape(-1, 2)
    landmarks = (landmarks - [0, 1])*[width, -height]
    # The neutral sculpt was measured in its orthographic 800 x 1000 review
    # at 1.55 units high. The fit is independent of the interactive camera.
    controls = [
        (290,611,33), (355,613,133), (325,598,159), (325,621,145),
        (504,613,263), (433,613,362), (475,599,386), (475,621,374),
        (308,566,105), (490,568,334), (355,576,107), (444,577,336),
        (400,691,4), (358,706,98), (443,706,327), (400,716,2),
        (334,773,61), (466,774,291), (400,758,0), (400,768,13),
        (400,777,14), (400,796,17), (400,881,152),
    ]
    centers = np.array([(x,y) for x,y,_ in controls])
    targets = landmarks[[i for _,_,i in controls]]
    # Align eye line and chin before solving local displacements. The ridge
    # term keeps paired eyelid and lip constraints from folding the surface.
    def align(xy):
        return (xy-[400,609])*[.381,.384]+[cx,198]
    def kernel(xy):
        return np.exp(-np.sum(((xy[:,None,:]-centers)/[54,42])**2, axis=2))
    weights = np.linalg.solve(kernel(centers)+np.eye(len(centers))*.034, targets-align(centers))

    unit = .00462
    def coordinates(obj):
        a = np.empty(len(obj.data.vertices)*3, dtype=np.float32)
        obj.data.vertices.foreach_get('co', a)
        return a.reshape(-1,3)
    def transform(obj):
        xyz = coordinates(obj)
        x,y,z = xyz.T.copy()
        source = np.column_stack((400+x/.00155, 500+(3.65-y)/.00155))
        xy = align(source)
        depth = (z+.75)/.00155
        if obj == portrait:
            for start in range(0,len(x),12000):
                region = slice(start,start+12000)
                xy[region] += kernel(source[region])@weights * smooth(75,165,depth[region,None])
        u,v = xy.T
        # Lift and round the malar fat pads. Recess the mouth opening, then
        # roll the two lips forward and draw the corners into the cheeks.
        dx = np.abs(u-cx)
        def bump(x0,y0,rx,ry):
            return np.exp(-((dx-x0)/rx)**2-((v-y0)/ry)**2)
        smile = (v-262.0+.005*(u-692)**2)
        opening = np.exp(-(smile/3.4)**4-((u-692)/24)**6)
        # Keep the smile relaxed. A deep channel here would create a second
        # shadow across the smile already captured in the original artwork.
        relief = (4.5*bump(41,227,20,20) + 2.0*bump(29,210,19,8)
                  - 1.5*bump(29,259,6,7) - 1.65*opening
                  + .65*bump(6,255,15,3) + .6*bump(7,269,14,3)
                  - .7*bump(34,253,4,10) - 3.5*bump(0,229,16,13))
        front = smooth(80,165,depth)
        # Ease into the original neck circumference and keep the cap seated.
        weight = smooth(3.04,3.21,y)
        # Keep the front of the chin in registration through the neck transition.
        weight += (1-weight)*smooth(155,211,depth)
        rx = (u-cx)*unit
        # The ear-to-ear width and the curvature below the lips remain visible
        # in silhouette. Shape the outer contour independently of the features.
        rx *= 1 + .046*smooth(36,57,dx)*np.exp(-((v-247)/37)**2)
        ry = 3.553 + (198-v)*unit
        rz = -.75 + (z+.75)*1.09 + unit*front*relief
        if obj != portrait:
            # The original band arches over the forehead and dips at the temples.
            arch = np.sqrt(np.clip(1-(dx/71.5)**2,0,1))
            ry += (-.058+.15*arch*smooth(0,85,depth))*(1-smooth(3.69,3.90,y))
            # The original crown is taller and fuller above the band.
            rise = smooth(3.71,4.10,y)
            ry += .135*rise
            rx *= 1+.095*rise
        angle = -.065
        tilt_y = (ry-3.55)*np.cos(angle)-(rz+.75)*np.sin(angle)
        tilt_z = (ry-3.55)*np.sin(angle)+(rz+.75)*np.cos(angle)
        xyz[:,0] = x + weight*(rx-x)
        xyz[:,1] = y + weight*(3.55+tilt_y-y)
        xyz[:,2] = z + weight*(-.75+tilt_z-z)
        if obj == portrait:
            # The bust was cut below the chin and around the collar. Tuck the
            # cut perimeter inside the tapered neck without moving the jaw.
            collar = 3.045 + .32*np.maximum(-z-.68,0)
            tuck = (1-smooth(collar,collar+.074,y))*(1-smooth(-.55,-.415,z))
            xyz[:,0] *= 1-.22*tuck
            xyz[:,2] -= (.31-.21*smooth(.80,.96,-z))*tuck*(xyz[:,2]+.80)
        obj.data.vertices.foreach_set('co', xyz.ravel())
        obj.data.update()
        return u,v,depth

    for part in hat:
        transform(part)
    u,v,depth = transform(portrait)
    # Register the facial outline against the reference. Fall off before the
    # hat, ears and shirt enter the projection. The scalp and profile keep the
    # original artist's UVs. The light artwork spans 1376 x 768 pixels.
    radius = np.interp(v,[140,161,188,225,249,266,280,293,302,310,315],
                          [23,58,69,69,64,61,52,38,27,17,5])
    edge = np.abs(u-cx)/radius
    mask = smooth(42,107,depth)*smooth(140,151,v)*(1-smooth(304,314,v))*(1-smooth(.76,1,edge))
    # Blend only the cut edge into the neck. A horizontal fade across the
    # entire jaw would erase the reference's beard shadow and chin contour.
    blend = portrait.data.color_attributes['NeckBlend'].data
    color = np.empty(len(blend)*4,dtype=np.float32)
    blend.foreach_get('color', color)
    color.reshape(-1,4)[:,:3] *= (1-smooth(128,205,depth))[:,None]
    blend.foreach_set('color', color)
    # Restore a little fill on the shadow side and keep skin texture across
    # the cheeks. Leave the natural highlights and eye positions intact.
    gain = np.clip(1.01 + (u-cx)*.0035, .81, 1.23)
    # Ease the warm light into the side of the head and keep highlights
    # on the visible teeth at the scale of the web texture.
    gain *= 1 + .18*np.exp(-((v-261)/3.2)**4-((u-691)/16)**4)
    v -= .65*np.exp(-((v-198)/7)**2-((np.abs(u-cx)-29)/10)**4)
    bake_albedo(portrait, artwork, output, np.column_stack((u/width,1-v/height)), mask, gain)


def bake_albedo(obj, artwork, output, uv, mask, gain):
    """Bake the material back into the artist's UV islands for both renderers."""
    mesh = obj.data
    primary = mesh.uv_layers.active.name
    secondary = mesh.uv_layers.new(name='Artwork coordinates')
    indices = np.empty(len(mesh.loops),dtype=np.int32)
    mesh.loops.foreach_get('vertex_index', indices)
    secondary.data.foreach_set('uv', uv[indices].astype(np.float32).ravel())
    mesh.uv_layers.active = mesh.uv_layers[primary]
    mesh.uv_layers.active.active_render = True
    for name, values in [('Coverage',mask),('Illumination',gain)]:
        attr = mesh.attributes.new(name,'FLOAT','POINT')
        attr.data.foreach_set('value',np.asarray(values,dtype=np.float32))

    # Bake emission on an isolated material so the result contains no light,
    # camera-dependent highlights or shadows from the surrounding kitchen.
    original = obj.data.materials[0]
    material = bpy.data.materials.new('Portrait UV transfer')
    material.use_nodes = True
    obj.data.materials[0] = material
    tree = material.node_tree
    new, link = tree.nodes.new, tree.links.new
    original_image = original.node_tree.nodes['Image Texture']
    base = new('ShaderNodeTexImage')
    base.image = original_image.image
    detail = new('ShaderNodeTexImage')
    detail.image = bpy.data.images.load(str(artwork))
    coord = new('ShaderNodeUVMap')
    coord.uv_map = secondary.name
    link(coord.outputs[0],detail.inputs[0])
    def field(name):
        node = new('ShaderNodeAttribute')
        node.attribute_name = name
        return node.outputs['Fac']
    scale = new('ShaderNodeVectorMath')
    scale.operation = 'SCALE'
    link(detail.outputs[0],scale.inputs[0])
    link(field('Illumination'),scale.inputs['Scale'])
    base_tint = new('ShaderNodeMixRGB')
    base_tint.blend_type = 'MULTIPLY'
    base_tint.inputs[0].default_value = 1
    base_tint.inputs[2].default_value = (1,.89,.79,1)
    link(base.outputs[0],base_tint.inputs[1])
    mix = new('ShaderNodeMixRGB')
    link(field('Coverage'),mix.inputs[0])
    link(base_tint.outputs[0],mix.inputs[1])
    link(scale.outputs[0],mix.inputs[2])
    emission = new('ShaderNodeEmission')
    link(mix.outputs[0],emission.inputs[0])
    link(emission.outputs[0],tree.nodes['Material Output'].inputs[0])
    target = new('ShaderNodeTexImage')
    target.image = bpy.data.images.new('Kitchen portrait albedo',3072,3072,alpha=False)
    tree.nodes.active = target
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    samples = scene.cycles.samples
    scene.cycles.samples = 1
    bpy.ops.object.bake(type='EMIT', margin=12, margin_type='EXTEND', uv_layer=primary)
    scene.cycles.samples = samples
    target.image.filepath_raw = str(output/'portrait-albedo.png')
    target.image.file_format = 'PNG'
    target.image.save()
    target.image.pack()
    original_image.image = target.image
    obj.data.materials[0] = original
    mesh.uv_layers.remove(mesh.uv_layers[secondary.name])
    for name in ['Coverage','Illumination']:
        mesh.attributes.remove(mesh.attributes[name])
    bpy.data.materials.remove(material)
    obj.select_set(False)
