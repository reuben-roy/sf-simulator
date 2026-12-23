# /// script
# requires-python = ">=3.11"
# dependencies = ["shapely==2.1.2", "numpy>=2,<3", "truststore==0.10.4"]
# ///
"""Prepare local building footprints for Meanwhile, SF. See MAP-SOURCES.md."""

import gzip
import hashlib
import json
import ssl
import tempfile
import time
from argparse import ArgumentParser
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import numpy as np
import shapely as geo
import truststore

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src/buildings.json"
FOOTPRINTS, TALL = "ynuv-fyni", "5kya-mfst"
PAGE = 10000
CONTEXT = truststore.SSLContext(ssl.PROTOCOL_TLS_CLIENT)


def read(url):
    request = Request(url, headers={"Accept-Encoding": "gzip"})
    for attempt in range(4):
        try:
            with urlopen(request, timeout=120, context=CONTEXT) as response:
                raw = response.read()
                if response.getheader("Content-Encoding") == "gzip":
                    return gzip.decompress(raw)
                return raw
        except OSError:
            if attempt == 3:
                raise
            time.sleep(3 * (attempt + 1))


def download(folder):
    for layer in (FOOTPRINTS, TALL):
        if (
            json.loads(read("https://data.sf.gov/api/views/" + layer))["licenseId"]
            != "PDDL"
        ):
            raise ValueError(f"Check license for {layer}")
    count = int(
        json.loads(
            read(f"https://data.sf.gov/resource/{FOOTPRINTS}.json?$select=count(*)")
        )[0]["count"]
    )

    def page(offset):
        path = folder / f"foot-{offset}.json"
        if not path.exists():
            query = urlencode(
                {
                    "$select": "shape,area_id,hgt_median_m,gnd_mediancm",
                    "$order": "area_id",
                    "$limit": PAGE,
                    "$offset": offset,
                }
            )
            raw = read(f"https://data.sf.gov/resource/{FOOTPRINTS}.geojson?{query}")
            if len(json.loads(raw)["features"]) != min(PAGE, count - offset):
                raise ValueError(f"Truncated page {offset}")
            path.write_bytes(raw)
        return path

    tall = folder / "tall.geojson"
    if not tall.exists():
        tall.write_bytes(
            read(
                f"https://data.sf.gov/resource/{TALL}.geojson?$select=polygon,height_ft,name,objectid&$limit=500"
            )
        )
    with ThreadPoolExecutor(max_workers=4) as pool:
        paths = list(pool.map(page, range(0, count, PAGE)))
    return count, paths, tall


def projected(rings):
    coords = np.asarray([p for ring in rings for p in ring], dtype=float)
    coords = (coords - [-122.42, 37.77]) * [87900, -111000]
    index = np.repeat(np.arange(len(rings)), [len(ring) for ring in rings])
    return geo.polygons(geo.linearrings(coords, indices=index))


def outlines(polys, heights):
    bad = ~geo.is_valid(polys)
    polys[bad] = geo.make_valid(polys[bad])
    reduced = geo.set_precision(geo.simplify(polys, 0.62), 1.0)
    pieces, ix = geo.get_parts(reduced, return_index=True)
    pieces = geo.simplify(pieces, 0.4)
    usable = (geo.get_type_id(pieces) == 3) & (geo.area(pieces) >= 6)
    pieces, ix = pieces[usable], ix[usable]
    pieces = geo.orient_polygons(pieces)
    if not np.all(geo.is_valid(pieces) & geo.is_ccw(geo.get_exterior_ring(pieces))):
        raise ValueError("Invalid geometry after meter quantization")
    centers = geo.get_coordinates(geo.centroid(pieces)).round().astype(np.int32)
    points, ids = geo.get_coordinates(geo.get_exterior_ring(pieces), return_index=True)
    offsets = points.astype(np.int32) - centers[ids]
    breaks = np.flatnonzero(np.diff(ids)) + 1
    return [
        [int(heights[i]), x, z, *ring[:-1].ravel().tolist()]
        for i, (x, z), ring in zip(ix, centers.tolist(), np.split(offsets, breaks))
    ]


def build(folder):
    count, files, tower_source = download(folder)
    source = json.loads(tower_source.read_bytes())["features"]
    towers = [
        f for f in source if not f["properties"]["name"].startswith("Oceanwide Center")
    ]
    if not 150 < len(towers) < 500:
        raise ValueError("Check the tall-building source")
    tall = projected([f["geometry"]["coordinates"][0] for f in towers])
    heights = [round(float(f["properties"]["height_ft"]) * 0.3048) for f in towers]
    buildings = outlines(tall.copy(), heights)
    tower_idx = geo.STRtree(tall)
    stats = Counter(tall=len(buildings))
    seen = set()
    for file in files:
        features = json.loads(file.read_bytes())["features"]
        rings, heights = [], []
        for feature in features:
            props = feature["properties"]
            seen.add(props["area_id"])
            for polygon in feature["geometry"]["coordinates"]:
                rings.append(polygon[0])
                heights.append(max(2, round(float(props["hgt_median_m"]))))
        polys = projected(rings)
        keep = np.ones(len(polys), dtype=bool)
        # The supplemental tower inventory supersedes earlier masses at the same site.
        a, b = tower_idx.query(polys, predicate="intersects")
        if len(a):
            subset = geo.make_valid(polys[a])
            covered = geo.area(geo.intersection(subset, tall[b]))
            keep[a[covered > geo.area(subset) * 0.4]] = False
        stats["superseded"] += int(np.sum(~keep))
        buildings.extend(outlines(polys[keep], np.asarray(heights)[keep]))
        print(file.name, len(buildings), flush=True)
    if len(seen) != count or len(buildings) < 160000:
        raise ValueError("Incomplete source geometry")
    # City data includes a sliver of adjacent San Mateo County.
    land = json.loads((ROOT / "src/geography.json").read_bytes())["land"]
    footprint_mask = geo.union_all(geo.make_valid(projected(land)))
    geo.prepare(footprint_mask)
    centers = np.asarray([row[1:3] for row in buildings])
    inside = geo.contains_xy(footprint_mask, centers[:, 0], centers[:, 1])
    stats["off_map"] = int((~inside).sum())
    buildings = [row for row, ok in zip(buildings, inside) if ok]
    if len(buildings) < 160000 or max(b[0] for b in buildings) != 326:
        raise ValueError(
            "Verify building coverage and skyline before replacing the bundled map"
        )
    buildings.sort(
        key=lambda row: (row[2] // 256, row[1] // 256, -row[0], row[1], row[2])
    )
    payload = (json.dumps(buildings, separators=(",", ":")) + "\n").encode()
    OUT.write_bytes(payload)
    print("Buildings", len(buildings), dict(stats))
    print("Bytes", len(payload), "SHA-256", hashlib.sha256(payload).hexdigest())


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument(
        "--cache", type=Path, help="Directory to reuse raw data during development"
    )
    args = parser.parse_args()
    if args.cache:
        args.cache.mkdir(parents=True, exist_ok=True)
        build(args.cache)
    else:
        with tempfile.TemporaryDirectory() as folder:
            build(Path(folder))
