"""Run in Blender's background mode. Bake the lighting and write the browser mesh."""
from pathlib import Path
import gzip
import os
import sys
import struct
import time

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
if os.environ.get('HOME_ATLAS_PYTHON'):
    sys.path.insert(0, os.environ['HOME_ATLAS_PYTHON'])
import xatlas
from scene import WORK, Set, rgb
from interiors import design

args = sys.argv[sys.argv.index('--')+1:]
slot = int(args[0])
size = int(args[1]) if len(args)>1 else 1536
samples = int(args[2]) if len(args)>2 else 12
name = 'inside-%02d' % slot
start = time.time()


def status(*info):
    print('Home', slot, round(time.time()-start, 2), *info, flush=True)


def lamp(at, target, energy, size, color):
    data = bpy.data.lights.new('Room light', 'AREA' if target else 'POINT')
    data.energy = energy
    data.color = rgb(color)
    light = bpy.data.objects.new('Room light', data)
    bpy.context.collection.objects.link(light)
    light.location = at
    if target:
        light.rotation_euler = (Vector(target) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
        data.shape = 'DISK'
        data.size = size
    else:
        data.shadow_soft_size = size


def material(key, output):
    mat = bpy.data.materials.new(key)
    mat.use_nodes = True
    tree = mat.node_tree
    tree.nodes.clear()
    node = tree.nodes.new
    link = tree.links.new
    target = node('ShaderNodeOutputMaterial')
    diffuse = node('ShaderNodeBsdfDiffuse')
    link(diffuse.outputs[0], target.inputs[0])
    if key.startswith('stock-'):
        photo = node('ShaderNodeTexImage')
        photo.image = bpy.data.images.load(str(WORK/(key+'.webp')), check_existing=True)
        texcoord = node('ShaderNodeUVMap')
        texcoord.uv_map = 'Original'
        link(texcoord.outputs[0], photo.inputs[0])
        link(photo.outputs[0], diffuse.inputs[0])
    elif key == '+':
        glow = node('ShaderNodeEmission')
        glow.inputs[1].default_value = 3.2
        link(node('ShaderNodeVertexColor').outputs[0], glow.inputs[0])
        link(glow.outputs[0], target.inputs[0])
    else:
        tint = node('ShaderNodeVertexColor')
        tint.layer_name = 'Paint'
        source = tint.outputs[0]
        if key in ('w', 'f'):
            vector = node('ShaderNodeTexCoord')
            ratio = node('ShaderNodeVectorMath')
            ratio.operation = 'MULTIPLY'
            ratio.inputs[1].default_value = (1.4, 31, 23) if key == 'w' else (72, 69, 65)
            link(vector.outputs['Object'], ratio.inputs[0])
            texture = node('ShaderNodeTexNoise')
            texture.inputs['Scale'].default_value = 3.7
            texture.inputs['Detail'].default_value = 3
            link(ratio.outputs[0], texture.inputs[0])
            contrast = node('ShaderNodeMapRange')
            contrast.inputs[3].default_value = .07 if key == 'w' else .42
            contrast.inputs[4].default_value = 1.76
            link(texture.outputs[0], contrast.inputs[0])
            shade = node('ShaderNodeVectorMath')
            shade.operation = 'SCALE'
            link(source, shade.inputs[0])
            link(contrast.outputs[0], shade.inputs['Scale'])
            source = shade.outputs[0]
        link(source, diffuse.inputs[0])
    sink = node('ShaderNodeTexImage')
    sink.image = output
    tree.nodes.active = sink
    return mat


def unwrap(xyz, tris):
    charts = xatlas.ChartOptions()
    charts.max_iterations = 2
    opts = xatlas.PackOptions()
    opts.padding = 4
    opts.resolution = size
    opts.rotate_charts = True
    opts.rotate_charts_to_axis = True
    atlas = xatlas.Atlas()
    atlas.add_mesh(xyz, tris)
    atlas.generate(charts, opts)
    mapping, indices, uv = atlas[0]
    assert np.array_equal(tris, mapping[indices])
    status('Charts', atlas.chart_count, 'coverage', atlas.utilization, 'vertices', len(mapping))
    return mapping, indices, uv


def model(xyz, tris, uv, colors, texel, output):
    mesh = bpy.data.meshes.new('Room')
    mesh.from_pydata(xyz.tolist(), [], tris.tolist())
    mesh.uv_layers.new(name='Original').data.foreach_set('uv', uv.ravel())
    lm = mesh.uv_layers.new(name='Lighting')
    lm.data.foreach_set('uv', texel.astype('f').ravel())
    lm.active_render = True
    mesh.uv_layers.active = lm
    paint = mesh.color_attributes.new(name='Paint', type='FLOAT_COLOR', domain='CORNER')
    tints = {t: (1, 1, 1) if t.startswith('stock-') else rgb(t) for t in set(colors)}
    col = np.array([(*tints[c], 1) for c in colors], dtype='f')
    paint.data.foreach_set('color', np.repeat(col, 3, axis=0).ravel())
    category = lambda t: t if t.startswith('stock-') else t[6:] or 'plain'
    tags = sorted(set(category(t) for t in colors))
    for key in tags:
        mesh.materials.append(material(key, output))
    mesh.polygons.foreach_set('material_index', np.asarray([tags.index(category(c)) for c in colors], dtype=np.int32))
    mesh.update()
    obj = bpy.data.objects.new('Room', mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    return obj


def write(xyz, indices, uv):
    assert len(xyz) < 65536
    coords = xyz[:, [0, 2, 1]] * [1, 1, -1]
    assert np.max(np.abs(coords)) < 7.99
    raw = struct.pack('<II', len(xyz), indices.size)
    raw += (coords * 4096).round().astype('<i2').tobytes()
    raw += (uv * [65535, -65535] + [0, 65535]).round().clip(0,65535).astype('<u2').tobytes()
    raw += indices.astype('<u2').tobytes()
    (WORK/(name+'.bin')).write_bytes(gzip.compress(raw, compresslevel=9, mtime=0))


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = samples
scene.cycles.max_bounces = 5
scene.cycles.diffuse_bounces = 3
scene.cycles.use_denoising = True
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = .045
scene.world = bpy.data.worlds.new('Light from the bay')
scene.world.color = (.44, .53, .69)
scene.view_settings.view_transform = 'AgX'
scene.view_settings.exposure = .25
if os.environ.get('CYCLES_DEVICE'):
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = os.environ['CYCLES_DEVICE']
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == os.environ['CYCLES_DEVICE']
    scene.cycles.device = 'GPU'
S = Set()
design(S, slot)
for light in S.lights:
    lamp(*light)
xyz, faces, tex, colors = S.arrays()
status('triangles', len(faces))
mapping, indices, packed = unwrap(xyz, faces)
image = bpy.data.images.new('Lightmap', width=size, height=size, alpha=False, float_buffer=True)
obj = model(xyz, faces, tex, colors, packed[indices], image)
status('baking', size, samples)
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.bake.use_pass_direct = True
scene.render.bake.use_pass_indirect = True
scene.render.bake.use_pass_diffuse = True
scene.render.bake.use_pass_emit = True
scene.render.bake.use_pass_glossy = False
scene.render.bake.use_pass_transmission = False
scene.render.bake.use_pass_color = True
scene.render.bake.margin_type = 'EXTEND'
bpy.ops.object.bake(type='COMBINED', margin=4, use_clear=True, uv_layer='Lighting')
image.save_render(str(WORK/(name+'.png')), scene=scene)
write(xyz[mapping], indices, packed)
status('finished')
