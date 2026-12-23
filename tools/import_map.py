# /// script
# requires-python = ">=3.11"
# dependencies = ["shapely==2.1.2", "truststore==0.10.4"]
# ///
"""Build the offline city basemap. See MAP-SOURCES.md for provenance."""
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
import re
import ssl
from urllib.parse import urlencode
from urllib.request import urlopen

import truststore
from shapely import line_merge, make_valid, union_all
from shapely.geometry import MultiLineString, Point, box, shape

OUTPUT = Path(__file__).resolve().parents[1] / "src/geography.json"
STREETS, LAND, PARKS, DISTRICTS, WATER = (
    "3psu-pn9h", "txuc-3kzm", "gtr9-ntp6", "j2bu-swwd", "xgse-mjer"
)
LAYERS = {
    STREETS: "line,streetname,classcode,layer,cnn",
    LAND: "the_geom,innerwater,objectid",
    PARKS: "shape,property_name,propertytype",
    DISTRICTS: "the_geom,nhood",
    WATER: "the_geom,body_name,body_type",
}
EXTENT = box(-122.54, 37.7, -122.35, 37.85)


def fetch(layer):
    context = truststore.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
    with urlopen("https://data.sf.gov/api/views/" + layer, timeout=60, context=context) as response:
        if json.load(response).get("licenseId") != "PDDL":
            raise ValueError(f"Review license for {layer} before refreshing")
    query = {"$select": LAYERS[layer], "$limit": 50000}
    if layer == STREETS:
        query.update({"$where": "active=true", "$order": "cnn"})
    url = f"https://data.sf.gov/resource/{layer}.geojson?{urlencode(query)}"
    with urlopen(url, timeout=120, context=context) as response:
        features = json.load(response)["features"]
    if not 0 < len(features) < query["$limit"]:
        raise ValueError(f"Empty or possibly truncated layer {layer}")
    return [(f["properties"], shape(f["geometry"])) for f in features if f["geometry"]]


def parts(geometry, kind):
    if geometry.is_empty:
        return
    if geometry.geom_type == kind:
        yield geometry
    else:
        for part in getattr(geometry, "geoms", []):
            yield from parts(part, kind)


def rounded(coords):
    points = []
    for lon, lat, *_ in coords:
        pt = [round(lon, 5), round(lat, 5)]
        if not points or points[-1] != pt:
            points.append(pt)
    return points


def rings(geometry):
    polygons = sorted(parts(geometry.normalize(), "Polygon"), key=lambda p: -p.area)
    return [rounded(p.simplify(0.000015).exterior.coords) for p in polygons if p.area > 1e-8]


def name(raw):
    label = re.sub(r"^0(\d)(ST|ND|RD|TH)\b", r"\1\2", raw.strip()).title()
    label = re.sub(r"\b\d+(?:St|Nd|Rd|Th)\b", lambda m: m[0].lower(), label)
    label = re.sub(r"\bMc([a-z])", lambda m: "Mc" + m[1].upper(), label)
    return label.replace("Ofarrell", "O’Farrell").replace("Macarthur", "MacArthur")


def streets(rows):
    groups = defaultdict(list)
    for info, geom in rows:
        layer = info["layer"]
        if not layer.startswith(("STREETS", "PARKS", "FREEWAYS")):
            continue
        key = name(info["streetname"]), info["classcode"] in ("1", "2", "3")
        for line in parts(geom, "LineString"):
            # Keep junctions for routing by simplifying each block before merging.
            coords = rounded(line.simplify(0.000009).coords)
            if len(coords) >= 2:
                groups[key].append(coords)
    result = []
    for (label, major), lines in sorted(groups.items()):
        for line in parts(line_merge(MultiLineString(lines)), "LineString"):
            result.append({"name": label, "major": major, "points": rounded(line.coords)})
    return result


def build(data):
    land = union_all([make_valid(p) for _, p in data[LAND]]).intersection(EXTENT)
    green = [make_valid(p) for props, p in data[PARKS]
             if props["propertytype"] not in ("Other Non-Park Property", "Library", "Family Camp")
             and EXTENT.intersects(p)]
    green += [make_valid(p) for props, p in data[DISTRICTS] if props["nhood"] == "Presidio"]
    parks = union_all(green).intersection(land)
    water = union_all([make_valid(p) for _, p in data[WATER]]).intersection(land)
    if not all([
        land.contains(Point(-122.4193, 37.7793)),
        land.contains(Point(-122.37, 37.824)),
        not land.contains(Point(-122.39, 37.8)),
        parks.contains(Point(-122.48, 37.769)),
        parks.contains(Point(-122.464, 37.798)),
        water.contains(Point(-122.495, 37.719)),
    ]):
        raise ValueError("Unexpected geography at city landmarks")
    result = {"streets": streets(data[STREETS]), "land": rings(land),
              "parks": rings(parks), "water": rings(water)}
    if len(result["streets"]) < 2000 or not any(
        s["major"] and s["name"] == "Market St" for s in result["streets"]
    ):
        raise ValueError("Street layer incomplete")
    return result


if __name__ == "__main__":
    with ThreadPoolExecutor(max_workers=3) as pool:
        data = dict(zip(LAYERS, pool.map(fetch, LAYERS)))
    city = build(data)
    payload = json.dumps(city, separators=(",", ":"), ensure_ascii=False, allow_nan=False) + "\n"
    OUTPUT.parent.mkdir(exist_ok=True)
    OUTPUT.write_text(payload, encoding="utf-8")
    print("Source records", {k: len(v) for k, v in data.items()})
    print("Rendered shapes", {k: len(v) for k, v in city.items()})
    print("Bytes", len(payload.encode()), "SHA-256", hashlib.sha256(payload.encode()).hexdigest())
