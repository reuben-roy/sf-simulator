"""Build the three local packs from extracted NVIDIA SimReady asset directories."""
from pathlib import Path
import gzip
import json
import sys

import meshoptimizer as opt
import numpy as np
from PIL import Image
from pxr import Usd, UsdGeom, UsdShade

source = Path(sys.argv[1])
art = Path(__file__).resolve().parents[1] / 'art'
packs = {
    'pier': {
        'fence': ('barrier_wall_plastic_orange_a03', 2800),
        'bin': ('cleaning_trashCan_rainCover_a01', 1300),
        'cone': ('construction_trafficCone_doubleBand_b01', 470),
    },
    'market': {
        'truck': ('handTruck_convertible_steel_red_a01', 4400),
        'crate': ('crate_green_a01', 5300),
    },
    'yard': {
        'portal': ('structure_wall_entrance_a01', 4600),
        'truss': ('modular_warehouse_h10m_center_a01', 2600),
        'power': ('appliance_powerGenerator_taiwanese_a01', 11000),
        'case': ('crate_plywood_a04', 1200),
        'drum': ('drum_steel_a01', 1100),
        'blue': ('drum_plastic_blue_a01', 950),
    },
}
colors = {
    'vinyl': 0xfff6dd, 'trafficCone': 0xff5716, 'trashCan': 0x336453,
    'painted_red': 0xd8321d, 'orange_standard': 0xfa551e, 'blue_a': 0x326ab4,
    'green_a': 0xffffff, 'black': 0x272b30, 'rubber': 0x252326,
    'white': 0xe7e2d5, 'wood__unique_planks': 0xd2a36b, 'wood': 0x9c693c,
    'fabric': 0x424741, 'glossy': 0x696f74, 'decal': 0xffd567,
}


def geometry(name, folder, target):
    root = source / folder / 'simready_usd'
    stage = Usd.Stage.Open(str(next(root.glob('sm_*.usd*'))))
    assert UsdGeom.GetStageUpAxis(stage) == 'Z'
    chunks = []
    for prim in stage.Traverse(Usd.TraverseInstanceProxies()):
        if not prim.IsA(UsdGeom.Mesh):
            continue
        mesh = UsdGeom.Mesh(prim)
        transform = np.array(mesh.ComputeLocalToWorldTransform(0))
        xyz = np.array(mesh.GetPointsAttr().Get()) @ transform[:3, :3] + transform[3, :3]
        xyz = xyz[:, [0, 2, 1]] * [1, 1, -1]
        index = np.array(mesh.GetFaceVertexIndicesAttr().Get())
        sizes = np.array(mesh.GetFaceVertexCountsAttr().Get())
        start = np.cumsum(sizes) - sizes
        binding = UsdShade.MaterialBindingAPI(prim)
        materials = binding.GetMaterialBindSubsets()
        groups = [(str(sub.GetPrim().GetName()), np.array(sub.GetIndicesAttr().Get())) for sub in materials]
        if not groups:
            groups = [(str(binding.ComputeBoundMaterial()[0].GetPrim().GetName()), np.arange(len(sizes)))]
        for material, faces in groups:
            triangles = []
            for j in range(2, sizes.max()):
                a = start[faces[sizes[faces] > j]]
                triangles.append(np.column_stack((a, a + j - 1, a + j)))
            corners = np.concatenate(triangles).ravel()
            points = xyz[index[corners]]
            if name == 'fence' and 'plastic' not in material:
                # Replace the quarter-million triangle chain link with an alpha cutout.
                continue
            if name == 'portal':
                if str(prim.GetName()).startswith(('carpet_', 'barrier_')):
                    continue
                points = points[:, [2, 1, 0]] * [-1, 1, 1]
            if name == 'truss':
                if not any(k in material for k in ['milk', '03_gray_a01', '01_red']):
                    continue
            if name == 'power':
                uv = np.array(UsdGeom.PrimvarsAPI(prim).GetPrimvar('st').ComputeFlattened())[corners]
                attrs = np.column_stack((uv[:, 0], 1 - uv[:, 1]))
            else:
                color = next((value for key, value in colors.items() if key in material), 0xbabcb8)
                if name in ('truss', 'portal'):
                    palette = {'painted_blue': 0x195d68, 'painted_white': 0xf3e4be, 'emissive': 0xffefc9,
                               'painted_structure': 0xe5a137, 'steelEnamel': 0x89a6a4, 'concrete': 0x9a9080,
                               'gray': 0x344851, 'black': 0x1a262b, 'steel': 0x405864, 'paper': 0xeab750,
                               'red': 0xbd4227, 'milk': 0xc45431, 'glass': 0x79a4ad}
                    color = next((v for k, v in palette.items() if k in material), 0xb8a881)
                attrs = np.full((len(points), 1), color)
            chunks.append(np.column_stack((points, attrs)))
    data, indices = np.unique(np.concatenate(chunks).round(6), axis=0, return_inverse=True)
    indices = indices.ravel().astype('uint32')
    xyz = np.ascontiguousarray(data[:, :3], dtype='float32')
    extent = np.ptp(xyz, axis=0)
    xyz -= xyz.min(axis=0) + extent * [.5, 0, .5]
    out = np.empty_like(indices)
    options = dict(target_index_count=target * 3, target_error=.018, options=opt.SIMPLIFY_PRUNE)
    if name == 'power':
        image = Image.open(next((root / 'Textures').glob('*_alb.png')))
        image.thumbnail((1024, 1024))
        image.save(art / 'simready-power.webp', quality=84)
    count = opt.simplify(out, indices, xyz, **options)
    used, local = np.unique(out[:count], return_inverse=True)
    pos = xyz[used] / extent
    result = dict(p=np.rint(pos * 16000).astype(int).ravel().tolist(), i=local.ravel().tolist())
    if name == 'power':
        result['uv'] = np.rint(data[used, 3:] * 16000).astype(int).ravel().tolist()
    else:
        result['c'] = data[used, 3].astype(int).tolist()
    print(name, len(indices)//3, '->', count//3, extent.round(3))
    return result


for area, models in packs.items():
    data = {name: geometry(name, *spec) for name, spec in models.items()}
    raw = json.dumps(data, separators=(',', ':')).encode()
    (art / f'simready-{area}.bin').write_bytes(gzip.compress(raw, mtime=0))
