"""Simplify the room props in Blender. Usage documented in assets/ART-DIRECTION.md."""
import bpy
from mathutils import Vector
import gzip
import json
import struct
import sys
from pathlib import Path

import numpy as np

source, dest = (Path(p).resolve() for p in sys.argv[sys.argv.index("--") + 1 :][:2])
dest.mkdir(parents=True,exist_ok=True)
# asset name, maximum triangle count, albedo detail, optional named component
pieces = {
    "chair":("dining_chair_02",6700,512),
    "table":("dining_table",1900,512,"dining_table"),
    "couch":("sofa_02",3600,768),
    "settee":("sofa_03",6300,768),
    "fern":("potted_plant_01",10300,512),
    "plant":("potted_plant_04",7100,512),
    "bush":("potted_plant_02",8400,512),
    "cabinet":("modern_wooden_cabinet",6800,640),
    "lamp":("modern_ceiling_lamp_01",4600,384),
    "task":("desk_lamp_arm_01",6500,384),
    "board":("wooden_cutting_board",2100,384),
    "pan":("pot_enamel_01",4500,384),
    "milk":("metal_jug",2100,256),
    "range":("electric_stove",11600,768),
    "kettle":("vintage_electric_kettle",8400,512),
    "oven":("vintage_microwave",7000,512),
    "bananas":("bananas",3900,384,"bananas_bunch"),
    "lemon":("lemon",1100,256),
    "avocado":("food_avocado_01",1500,256),
    "apple":("food_apple_01",1400,256),
    "bowl":("wooden_bowl_01",2200,384),
    "onion":("yellow_onion",800,256),
    "cushion":("throw_pillows_01",3000,384,"throw_pillows_01_pillow01"),
    "easy":("mid_century_lounge_chair",5100,640),
    "laptop":("classic_laptop",4600,512),
    "books":("book_encyclopedia_set_01",4100,512,"book_encyclopedia_set_01_book0[1-4]"),
    "bar":("bar_chair_round_01",3900,384),
    "iron":("metal_stool_01",3700,384),
    "coffee":("CoffeeTable_01",3200,512),
    "round":("round_wooden_table_01",3900,512),
    "pastry":("croissant",1400,256),
    "cake":("carrot_cake",3600,384),
    "shelf":("wooden_display_shelves_01",2800,640),
    "sconce":("industrial_caged_sconce",4800,384),
    "alarm":("alarm_clock_01",4500,384),
    "case":("vintage_suitcase",5400,512,"vintage_suitcase_01*"),
    "clock":("wall_clock",2900,384),
    "pendant":("hanging_industrial_lamp",3700,384),
    "stool":("folding_wooden_stool",2700,384),
    "desk":("metal_office_desk",6100,512),
}
import fnmatch

def process(tag,n,limit,width,select="*"):
    gl=source/n/(n+".gltf")
    doc=json.loads(gl.read_text())
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(gl),merge_vertices=True)
    objects=[o for o in bpy.context.scene.objects if o.type=="MESH" and fnmatch.fnmatchcase(o.name,select)]
    if not objects: raise RuntimeError((n,select))
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        mat=o.matrix_world.copy()
        o.parent=None
        o.matrix_world=mat
        o.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
    if len(objects)>1:bpy.ops.object.join()
    o=bpy.context.object
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    m=o.data
    m.calc_loop_triangles()
    if len(m.loop_triangles)>limit*1.08:
        md=o.modifiers.new("City detail","DECIMATE")
        md.ratio=limit/len(m.loop_triangles)
        md.use_collapse_triangulate=True
        bpy.ops.object.modifier_apply(modifier=md.name)
    m=o.data
    m.calc_loop_triangles()
    co=np.array([v.co for v in m.vertices])
    co=co[:,[0,2,1]]*np.array([1,1,-1])
    size=co.max(axis=0)-co.min(axis=0)
    uv=m.uv_layers.active
    # Keep split loop normals on creases and UV islands. Source image
    # coordinates are top down in the browser.
    groups={}
    for tri in m.loop_triangles:
        part=groups.setdefault(tri.material_index,({}, []))
        for i in tri.loops:
            v=m.loops[i].vertex_index
            no=m.corner_normals[i].vector
            # Decimating a two-sided leaf can cancel its corner normal. A
            # zero direction normalizes to NaN in the room reflection probe.
            if no.length_squared < .0001:
                no=tri.normal
            if no.length_squared < .0001:
                no=Vector((0.,0.,1.))
            no=no.normalized()
            s,t=uv.data[i].uv
            key=(v,round(127*no.x),round(127*no.z),round(-127*no.y),round(4096*s),round(4096*(1-t)))
            part[1].append(part[0].setdefault(key,len(part[0])))
    positions=np.round(65535*(co-co.min(axis=0))/np.maximum(.000001,size)).astype("<u2")
    raw=bytearray()
    header={"name":n,"size":[round(a,6) for a in size],"parts":[],"width":width}
    for i,(vertices,indices) in groups.items():
        name=o.material_slots[i].material.name
        mat=next((m for m in doc['materials'] if m['name']==name),doc['materials'][min(i,len(doc["materials"])-1)])
        pbr=mat.get("pbrMetallicRoughness",{})
        def tex(k):
            if not k:return None
            return doc["images"][doc["textures"][k["index"]]["source"]]["uri"]
        data=np.array(list(vertices.keys()))
        a=positions[data[:,0]]
        b=data[:,1:4].astype("i1")
        c=data[:,4:].astype("<i2")
        assert len(vertices)<65535
        assert data[:,4:].min()>-32768 and data[:,4:].max()<32768
        raw.extend(a.tobytes()+c.tobytes()+np.array(indices,dtype='<u2').tobytes()+b.tobytes())
        if len(raw)%2:raw.append(0)
        header['parts'].append(dict(n=len(vertices),l=len(indices),base=tex(pbr.get('baseColorTexture')),normal=tex(mat.get('normalTexture')),arm=tex(pbr.get("metallicRoughnessTexture")),metal=pbr.get('metallicFactor',1),alpha=mat.get('alphaMode','OPAQUE'),tint=pbr.get('baseColorFactor'),rough=pbr.get("roughnessFactor")))
    (dest/(tag+".mesh")).write_bytes(gzip.compress(bytes(raw),compresslevel=8,mtime=0))
    (dest/(tag+".json")).write_text(json.dumps(header))
    print("BUILT",tag,len(m.loop_triangles),*[round(d,3) for d in size],flush=True)
only = set(sys.argv[sys.argv.index("--")+3:])
for tag,params in pieces.items():
    if not only or tag in only:
        process(tag,*params)
