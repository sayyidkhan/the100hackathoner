"""Bake contact shading from the static kitchen once, in Blender's Y-up export space."""
import math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def bake_contacts(scene, output):
    # A shared single-channel atlas for broad planar faces. The other faces
    # sample white in the bottom corner, so no duplicate bevel vertices are needed.
    atlas = np.full((512, 512), 255, dtype=np.uint8)
    vertices, triangles = [], []
    for part in scene['parts']:
        if part['name'] in ('vessel-glass', 'lamp'):
            continue
        triangles.extend((np.asarray(part['indices']).reshape(-1, 3) + len(vertices)).tolist())
        vertices.extend(np.asarray(part['positions']).reshape(-1, 3).tolist())
    tree = BVHTree.FromPolygons(vertices, triangles, all_triangles=True)

    # Deterministic cosine-weighted hemisphere samples.
    rays = []
    for i in range(48):
        r = math.sqrt((i + .5) / 48)
        a = i * math.pi * (3 - math.sqrt(5))
        rays.append(Vector((r*math.cos(a), math.sqrt(1-r*r), r*math.sin(a))))

    def occlusion(origin, directions, radius):
        blocked = 0
        for ray in directions:
            distance = tree.ray_cast(origin, ray, radius)[3]
            if distance is not None:
                blocked += (1 - distance/radius)**2
        return max(.05, 1 - 1.45 * blocked / len(directions))

    def plane(name, axis, height, x0, x1, v0, v1, row, column, density=76, vertical=76):
        width, depth = round((x1-x0)*density), round((v1-v0)*vertical)
        assert row+depth < 510 and column+width < 510
        rays_local = rays if axis == 1 else [Vector((r.x, r.z, r.y)) for r in rays]
        pixels = atlas[row:row+depth, column:column+width]
        for j in range(depth):
            v = v0 + (j+.5)*(v1-v0)/depth
            for i in range(width):
                x = x0 + (i+.5)*(x1-x0)/width
                pos = (x, height+.001, v) if axis == 1 else (x, v, height+.001)
                pixels[j,i] = round(occlusion(Vector(pos), rays_local, .68)*255)
        # Soften the finite ray pattern and extend the border into the gutters.
        pad = np.pad(pixels.astype(float), 1, mode='edge')
        smooth = sum(pad[j:j+depth,i:i+width] for i in range(3) for j in range(3))/9
        pixels[:] = np.round((.4*pixels+.6*smooth)/4).clip(0,63)*4
        atlas[row-2:row+depth+2,column-2:column+width+2] = np.pad(pixels, 2, mode='edge')
        part = next(p for p in scene['parts'] if p['name'] == name)
        uv = part.setdefault('contacts', [.999, .999]*(len(part['positions'])//3))
        for k, point in enumerate(np.asarray(part['positions']).reshape(-1, 3)):
            if abs(point[axis]-height) < .0001:
                uv[2*k] = (column+(point[0]-x0)*width/(x1-x0))/512
                uv[2*k+1] = (row+(point[3-axis]-v0)*depth/(v1-v0))/512

    plane('counter', 1, 1.83, -3.08, 3.08, .28, 2.44, 4, 4)
    plane('counter', 1, 1.81, -2.99, 1.9, -2.95, -2.22, 176, 4)
    plane('tile', 2, -2.91, -2.99, 1.9, 1.8, 2.8, 240, 4)
    plane('wall', 2, -2.95, -3.06, 3.06, -1.49, 4.375, 324, 4, 76, 31)
    plane('oak', 1, 3.011, -2.82, -1, -3.03, -2.55, 176, 383, 66, 60)
    plane('oak', 1, 3.731, -2.82, -1, -3.03, -2.55, 212, 383, 66, 60)
    plane('oak', 1, 1.92, -2.7, -1.68, 1.23, 2.01, 249, 383)
    # Shorter rays on cloth and fingers keep the shadows close to the
    # sleeve openings and the underside of the dish. Skip concealed anatomy.
    for part in scene['parts']:
        name = part['name']
        if name not in ('green','stem','ceramic','rice','chicken','chicken-cut','herb','citrus','kettle','jar-fill','apron','skin','shirt'):
            continue
        shade = []
        for p, n in zip(np.asarray(part['positions']).reshape(-1,3), np.asarray(part['normals']).reshape(-1,3)):
            if name == 'skin' and p[1] < 2.85 and p[2] < -.43 and abs(p[0]) < .62:
                shade.append(1)
                continue
            normal = Vector(n)
            rotation = Vector((0,1,0)).rotation_difference(normal)
            origin = Vector(p) + normal*.001
            radius = .19
            if name == 'skin':
                radius = .16 if p[1] > 2.85 else .095
            elif name == 'shirt':
                radius = .125
            amount = occlusion(origin, [rotation@r for r in rays[::2]], radius)
            # Thin ivory cotton diffuses light through the tight pleats.
            if name == 'shirt':
                amount = .42 + .58 * amount
            shade.append(round(15 * (.32 + .68*amount)) / 15)
        part['shade'] = shade
    (output/'contacts.raw').write_bytes(atlas.tobytes())
