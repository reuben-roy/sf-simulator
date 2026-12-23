"""Modelling primitives for the ten residential sets. Metres, Z up, Y into the room."""
from math import sin, cos, pi, tau
from pathlib import Path
import gzip
import json
import random
import struct

import bpy
import bmesh
import numpy as np
from mathutils import Vector, Matrix, Euler

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / '.test-output/homes'
WORK.mkdir(parents=True, exist_ok=True)
rng = random.Random(1491)
wood = '975e36w'
oak = 'c7975fw'
dark = '523221w'
brass = 'c09852'
ivory = 'f2e5c8'
iron = '302d2a'
linen = 'e3dac6f'
ink = '273539'
white = 'f8f5ed'
bulb = 'ffe0a6+'
glazed = '819c99'


def rgb(value):
    return tuple(((int(value[i:i+2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (0, 2, 4))


class Set:
    def __init__(self):
        self.points = []
        self.tri = []
        self.colors = []
        self.tex = []
        self.stock = []
        self.lights = []

    def shape(self, points, faces, tint):
        offset = len(self.points)
        self.points.extend(points)
        for f in faces:
            for j in range(1, len(f) - 1):
                self.tri.append((offset + f[0], offset + f[j], offset + f[j+1]))
                self.colors.append(tint)
                self.tex.extend([(0, 0)] * 3)

    def box(self, center, size, tint, angle=0):
        turn = Euler(angle if isinstance(angle, tuple) else (0, 0, angle)).to_matrix()
        v = Vector(center)
        u, d, h = (a * .5 for a in size)
        self.shape([v + turn @ Vector((x, y, z)) for z in (-h, h) for y in (-d, d) for x in (-u, u)],
                   [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (1, 3, 7, 5), (3, 2, 6, 7), (2, 0, 4, 6)], tint)

    def cylinder(self, a, b, r, color, top=None, n=12):
        a, b = Vector(a), Vector(b)
        normal = (b - a).normalized()
        i = normal.cross(Vector((0, 0, 1) if abs(normal.z) < .95 else (0, 1, 0))).normalized()
        j = normal.cross(i)
        ring = [i*cos(k*tau/n) + j*sin(k*tau/n) for k in range(n)]
        points = [a + u*r for u in ring] + [b + u*(top if top is not None else r) for u in ring]
        faces = [(k, (k+1) % n, n+(k+1) % n, n+k) for k in range(n)]
        self.shape(points, faces + [tuple(reversed(range(n))), tuple(range(n, 2*n))], color)

    def vertical(self, x, y, z, height, radius, color, top=None, n=12):
        self.cylinder((x, y, z), (x, y, z+height), radius, color, top, n)

    def round(self, at, size, color, n=10, angle=(0, 0, 0)):
        a, b, c = size
        m = n//2
        rot = Euler(angle).to_matrix()
        points = []
        for j in range(m+1):
            v = pi*(j/m-.5)
            for k in range(n):
                u = tau*k/n
                points.append(Vector(at) + rot @ Vector((a*cos(u)*cos(v), b*sin(u)*cos(v), c*sin(v))))
        faces = []
        for j in range(m):
            for k in range(n):
                lo = j*n+k
                hi = j*n+(k+1) % n
                faces.append((lo, hi, hi+n, lo+n))
        self.shape(points, faces, color)

    def area(self, at, target, energy, size, color='fff0dd'):
        self.lights.append((at, target, energy, size, color))

    def prop(self, tag, at, angle=0, scale=1, limit=1100):
        # The same CC0 furniture used in the explorable interiors is the input.
        data = (ROOT / ('art/room-'+tag+'.bin')).read_bytes()
        size = struct.unpack_from('<I', data)[0]
        meta = json.loads(data[4:4+size])
        cursor = 4 + size
        chunks = []
        for count in meta['bytes']:
            chunks.append(data[cursor:cursor+count])
            cursor += count
        mesh = gzip.decompress(chunks[0])
        cursor = 0
        for g in meta['groups']:
            n, count, texture = g['n'], g['l'], g['map']
            xyz = np.frombuffer(mesh, '<u2', 3*n, cursor).reshape(n, 3)/65535.
            xyz = (xyz - [.5, 0, .5]) * meta['size'] * scale
            cursor += 6*n
            mapped = np.frombuffer(mesh, '<i2', 2*n, cursor).reshape(n, 2)/4096.
            mapped[:, 1] = 1 - mapped[:, 1]
            cursor += 4*n
            tris = np.frombuffer(mesh, '<u2', count, cursor).reshape(-1, 3)
            cursor += 2*count + 3*n + n % 2
            if g['alpha'] == 'MASK':
                continue
            key = 'stock-%s-%s' % (tag, texture)
            f = WORK / (key+'.webp')
            if texture and not f.exists():
                f.write_bytes(chunks[texture])
            if not texture:
                key = 'b7ad96'
            raw = bpy.data.meshes.new(tag)
            coords = xyz[:, [0, 2, 1]] * [1, -1, 1]
            raw.from_pydata(coords.tolist(), [], tris.tolist())
            uv = raw.uv_layers.new(name='Original')
            uv.data.foreach_set('uv', mapped[tris.flatten()].astype('f').ravel())
            bm = bmesh.new()
            bm.from_mesh(raw)
            bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=.000055)
            bm.to_mesh(raw)
            bm.free()
            obj = bpy.data.objects.new(tag, raw)
            bpy.context.collection.objects.link(obj)
            if len(tris) > limit*1.06:
                bpy.context.view_layer.objects.active = obj
                mod = obj.modifiers.new('Simplify', 'DECIMATE')
                mod.ratio = limit / len(tris)
                mod.use_collapse_triangulate = True
                bpy.ops.object.modifier_apply(modifier=mod.name)
            raw = obj.data
            transform = Matrix.Rotation(angle, 3, 'Z')
            base = len(self.points)
            self.points.extend([transform @ v.co + Vector(at) for v in raw.vertices])
            raw.calc_loop_triangles()
            coords = raw.uv_layers['Original'].data
            for tri in raw.loop_triangles:
                self.tri.append(tuple(base+j for j in tri.vertices))
                self.colors.append(key)
                self.tex.extend([tuple(coords[j].uv) for j in tri.loops])
            bpy.data.objects.remove(obj, do_unlink=True)
            bpy.data.meshes.remove(raw)

    def arrays(self):
        xyz = np.array(self.points, dtype='f')
        faces = np.array(self.tri, dtype=np.int32)
        uv = np.array(self.tex, dtype='f').reshape(-1, 3, 2)
        # Do not give atlas space to tiny degenerates or the unseen sides of
        # the building shell. Preserve silhouettes and all interior surfaces.
        a, b, c = xyz[faces[:, 0]], xyz[faces[:, 1]], xyz[faces[:, 2]]
        normal = np.cross(b-a, c-a)
        keep = np.linalg.norm(normal, axis=1) > 1e-7
        keep &= (a[:, 0] < 2.504) & (a[:, 0] > -2.504) & (a[:, 1] < 4.603)
        keep &= (a[:, 2] > -.003) & (a[:, 2] < 3.123)
        xyz, ids = np.unique(xyz.round(5), axis=0, return_inverse=True)
        return xyz, ids.flatten()[faces[keep]].astype(np.uint32), uv[keep], np.array(self.colors)[keep]
