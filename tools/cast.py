"""Blender import of the MIT Rocketbox actors. Bake motion once per rig.
Run from the game root with blender -b --factory-startup --disable-autoexec -P
tools/cast.py -- path/to/fbx-and-tga-folder path/to/intermediate-directory
"""
import bpy
from mathutils import Matrix
import gzip
import math
import json
import struct
import sys
import re
from pathlib import Path

src, dest = (Path(p).resolve() for p in sys.argv[sys.argv.index('--')+1:][:2])
dest.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
convert = Matrix.Rotation(-math.pi/2, 4, 'X')
rig = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'] + [
    side + ' ' + joint for side in ['L','R'] for joint in (
        'Clavicle','UpperArm','Forearm','Hand','Thigh','Calf','Foot','Toe0'
    )
]
joints = ['Bip01 ' + name for name in rig]
def open_file(path):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    bpy.data.orphans_purge(do_recursive=True)
    bpy.ops.import_scene.fbx(filepath=str(path),use_image_search=False)
    return next(o for o in bpy.context.selected_objects if o.type=='ARMATURE')

def packed(matrix):
    return struct.pack('<16f',*(x for col in matrix.col for x in col))

def animation():
    data = bytearray()
    for sex in 'fm':
        for name,count in [('idle_neutral_01',48),('walk_neutral',25),('run_neutral',21),('sit_chair_idle_neutral_01',8)]:
            arm = open_file(src / (sex+'_'+name+'.max.fbx'))
            first, last = arm.animation_data.action.frame_range
            scene = bpy.context.scene
            def root(frame):
                scene.frame_set(int(frame))
                return arm.matrix_world.translation.copy()
            start = root(first)
            delta = root(last) - start
            data.extend(struct.pack('<Iff',count,(last-first)/scene.render.fps,delta.length))
            for i in range(count):
                t = i/count
                f = first + t*(last-first)
                scene.frame_set(int(f), subframe=f-int(f))
                pos = start + delta*t
                local = convert @ Matrix.Translation((-pos.x, -pos.y, 0)) @ arm.matrix_world
                for bone in joints:
                    data.extend(packed(local @ arm.pose.bones[bone].matrix))
    (dest/'motion.bin').write_bytes(gzip.compress(bytes(data),mtime=0))

def actor(f):
    arm = open_file(f)
    obj = max((o for o in bpy.context.selected_objects if o.type=='MESH'),key=lambda o:len(o.data.vertices))
    mesh = obj.data
    arm.data.pose_position='REST'
    bpy.context.view_layer.update()
    to_model = convert @ obj.matrix_world
    normal_matrix = to_model.to_3x3().inverted().transposed()
    slots=[s.material.name.lower().replace('_a_head','_head') for s in obj.material_slots]
    tag=slots[0].split('_')[0]
    if not re.fullmatch('[mf][0-9]{3}',tag):raise ValueError(slots)
    if (dest/(tag+'.mesh')).exists(): return
    print('BAKING',f.stem,tag,slots,flush=True)
    # The atlas combines all clothing, face and hair into one skinned draw.
    sections = {}
    extra = 0
    for slot in slots:
        name = slot.split('_')[-1]
        if name=='body':box=[0,0,768]
        elif name=='head':box=[768,0,512]
        elif name=='opacity':box=[768,512,384]
        else:
            box=[extra*256,768,256]
            extra+=1
        sections[slot]=box
    bind=bytearray()
    for bone in joints:
        pose = convert @ arm.matrix_world @ arm.data.bones[bone].matrix_local
        bind.extend(packed(pose.inverted()))
    def index(name):
        bone = arm.data.bones.get(name)
        while bone and bone.name not in joints:bone=bone.parent
        return joints.index(bone.name) if bone else 0
    ids=[index(g.name) for g in obj.vertex_groups]
    positions, normals, indices, texcoords, skin = [bytearray() for _ in range(5)]
    vertices = {}
    mesh.calc_loop_triangles()
    uvs=mesh.uv_layers.active.data
    for tri in mesh.loop_triangles:
        slot=slots[tri.material_index]
        x,y,w=sections[slot]
        for loop in tri.loops:
            vi=mesh.loops[loop].vertex_index
            u,v=uvs[loop].uv
            u=round((x+1+max(0,min(u,1))*(w-2))/1280*65535)
            v=round((y+1+max(0,min(1-v,1))*(w-2))/1024*65535)
            key=(vi,u,v)
            if key not in vertices:
                vertices[key]=len(vertices)
                vert=mesh.vertices[vi]
                p=to_model@vert.co
                n=(normal_matrix@vert.normal).normalized()
                positions.extend(struct.pack('<3h',*(round(t*10000) for t in p)))
                normals.extend(struct.pack('<3b',*(round(t*127) for t in n)))
                texcoords.extend(struct.pack('<2H',u,v))
                factors={}
                for g in vert.groups:
                    j=ids[g.group]
                    factors[j]=factors.get(j,0)+g.weight
                top=sorted(factors,key=lambda j:-factors[j])[:4]
                weights=[round(255*factors[k]/(sum(factors[h] for h in top) or 1)) for k in top]
                if not weights:weights=[255]
                weights[0]+=255-sum(weights)
                skin.extend(bytes((top+[0]*4)[:4]+(weights+[0]*4)[:4]))
            indices.extend(struct.pack('<H',vertices[key]))
    header=struct.pack('<4I',len(vertices),len(indices)//2,len(joints),0)
    data=header+bind+indices+positions+texcoords+normals+skin
    (dest/(tag+'.mesh')).write_bytes(gzip.compress(data,mtime=0))
    (dest/(tag+'.json')).write_text(json.dumps(dict(source=f.stem,sections=sections)))
if not (dest/'motion.bin').exists():animation()
for file in sorted(src.glob('*.fbx')):
    if '.max.' not in file.name and file.stem!='Female_Party_01': actor(file)
