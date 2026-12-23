"""Render branch, tree and ground cover views directly from the CC0 source
models. The web build uses the results as layered foliage at several scales."""
import bpy
from math import radians, sin, cos
from mathutils import Vector
import sys
from pathlib import Path

source, dest = (Path(p).resolve() for p in sys.argv[sys.argv.index('--')+1:][:2])
dest.mkdir(parents=True, exist_ok=True)
def capture(asset, angles):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.render.engine='CYCLES'
    scene.cycles.samples=5
    scene.cycles.use_denoising=False
    scene.cycles.max_bounces=1
    scene.cycles.transparent_max_bounces=16
    scene.render.film_transparent=True
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGBA'
    scene.view_settings.view_transform='Standard'
    scene.render.resolution_percentage=100
    scene.render.use_persistent_data=True
    world=bpy.data.worlds.new('Cloud deck')
    world.use_nodes=True
    world.node_tree.nodes.get('Background').inputs[0].default_value=(.91, .96, 1., 1.)
    world.node_tree.nodes.get('Background').inputs[1].default_value=1.45
    scene.world=world
    model=source/'botany'/asset/(asset+'.gltf')
    bpy.ops.import_scene.gltf(filepath=str(model))
    trees=[o for o in scene.objects if o.type=='MESH']
    for ob in trees:
        for slot in ob.material_slots:
            m=slot.material
            if m.name.endswith('_trunk'):
                shader=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
                shader.inputs['Alpha'].default_value=0
                continue
            if not m.name.endswith('_leaves'):continue
            nodes=m.node_tree.nodes
            tex=nodes.new('ShaderNodeTexImage')
            tex.image=bpy.data.images.load(str(source/'surfaces'/(asset+'_leaves_alpha.jpg')))
            tex.image.colorspace_settings.name='Non-Color'
            shader=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
            m.node_tree.links.new(tex.outputs[0],shader.inputs['Alpha'])
    bpy.ops.object.light_add(type='SUN',location=(0,0,15))
    sun=bpy.context.object
    sun.rotation_euler=(radians(34),radians(-36),radians(8))
    sun.data.energy=3.4
    sun.data.angle=radians(9)
    bpy.ops.object.camera_add()
    cam=scene.camera=bpy.context.object
    cam.data.type='ORTHO'
    cam.data.clip_end=220
    for name, degrees, center, size, resolution in angles:
        if (dest/(name+'.png')).exists():continue
        scene.render.resolution_x=scene.render.resolution_y=resolution
        a=radians(degrees)
        target=Vector(center)
        cam.location=target+Vector((sin(a),-cos(a),.018))*42
        cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
        cam.data.ortho_scale=size
        scene.render.filepath=str(dest/(name+'.png'))
        print('RENDER',name,flush=True)
        bpy.ops.render.render(write_still=True)

capture('tree_small_02',[
    ('sapling',0,(0,0,2.32),4.8,1024),
    ('maple',92,(.16,-.62,2.32),4.82,1024),
    ('spray',-68,(.15,-.7,3.08),3.84,768),
])
capture('jacaranda_tree',[
    ('jacaranda',0,(-.5,0,9.75),25.6,1536),
    ('canopy',90,(0,.6,10.2),20.7,1536),
    ('crown',-32,(-.5,0,10),24,1024),
])
capture('shrub_03',[('fern',0,(.02,0,.2),.48,512)])
