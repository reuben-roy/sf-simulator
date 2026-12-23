"""Pack the SF Public Works street-tree inventory (PDDL) for the 3D city."""
import csv
import gzip
import io
import re
import struct
import sys
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

source = "https://data.sfgov.org/resource/tkzw-k3nq.csv?" + urlencode({
    "$select": "longitude,latitude,mapdbh,species",
    "$where": "longitude is not null and latitude is not null",
    "$order": "treeid", "$limit": 220000
})
records = Path(sys.argv[1]).read_bytes() if len(sys.argv) > 1 else urlopen(source, timeout=180).read()
plots = {}
for row in csv.DictReader(io.StringIO(records.decode("utf-8"))):
    genus = row["species"].lower()
    if re.search("stump|potential site|planting site|vacant|removed|^dead", genus):
        continue
    x = round(87900 * (float(row["longitude"]) + 122.42) * 2)
    z = round(111000 * (37.77 - float(row["latitude"])) * 2)
    if max(abs(x), abs(z)) > 18000:
        continue
    girth = max(1, min(31, round(float(row["mapdbh"] or 8))))
    group = (1 if "palm" in genus or "phoenix " in genus else
             2 if re.search("gingko|ginkgo|maidenhair|locust|acer ", genus) else
             3 if re.search("plum|cherry|prunus", genus) else
             4 if re.search("magnolia|ficus|fig tree|pittosporum", genus) else
             5 if re.search("eucalyptus|cypress|pine|cedar", genus) else 0)
    if girth > (plots.get((x, z), 0) & 31):
        plots[(x, z)] = group * 32 + girth
assert len(plots) > 90000
data = bytearray()
for (x, z), n in sorted(plots.items(), key=lambda p: (p[0][0]//256, p[0][1]//256, p[0])):
    data += struct.pack("<hhB", x, z, n)
target = Path(__file__).resolve().parent.parent / "art" / "plots.bin"
target.write_bytes(gzip.compress(data, compresslevel=9, mtime=0))
print(len(plots), "distinct planted locations,", target.stat().st_size, "bytes")
