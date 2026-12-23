# /// script
# requires-python = ">=3.11"
# dependencies = ["truststore==0.10.4"]
# ///
"""Build the in-game address book and licensed street venues from DataSF."""
import argparse
import struct
import gzip
import hashlib
import json
import re
import ssl
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlencode
from urllib.request import urlopen

import truststore

ROOT = Path(__file__).resolve().parents[1]
ADDRESS = "3mea-di5p"
BUSINESS = "g8m3-pdis"
API = "https://data.sf.gov/"
SIZE = 40000
context = truststore.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
columns = "address_number,address_number_suffix,street_full_street_name,longitude,latitude,nhood,zip_code"
trading = ("location_end_date is null AND dba_end_date is null AND administratively_closed is null "
           "AND upper(city)='SAN FRANCISCO' AND location IS NOT NULL AND ("
           "lic like '%H24R%' OR lic like '%H25R%' OR lic like '%H26R%' OR lic like '%WM08R%' "
           "OR self_reported_naics_code IN ('447110','447190','457110','457100','457120') "
           "OR upper(dba_name) like '%CHEVRON%' OR upper(dba_name) like '% SHELL%' "
           "OR upper(dba_name) like '% ARCO%' OR upper(dba_name) like '%VALERO%')")
venue_columns = "uniqueid,dba_name,full_business_address,lic,location,neighborhoods_analysis_boundaries,self_reported_naics_code"


def download(folder, name, path):
    file = folder / name
    if not file.exists():
        with urlopen(API + path, context=context, timeout=140) as response:
            payload = response.read()
        file.write_bytes(payload)
    return json.loads(file.read_bytes())


def rows(folder, layer, fields, order, where=None):
    meta = download(folder, layer + ".json", "api/views/" + layer)
    if meta.get("licenseId") != "PDDL":
        raise ValueError("Check source license " + layer)
    prefix = "resource/" + layer + ".json?"
    common = {"$where": where} if where else {}

    def get(**options):
        query = urlencode({**common, **options})
        file = layer + "-" + hashlib.sha256(query.encode()).hexdigest()[:15] + ".json"
        return download(folder, file, prefix + query)

    count = int(get(**{"$select": "count(*) as n"})[0]["n"])

    def page(start):
        return get(**{"$select": fields, "$order": order, "$offset": start, "$limit": SIZE})

    with ThreadPoolExecutor(max_workers=3) as pool:
        pages = pool.map(page, range(0, count, SIZE))
    data = [row for page in pages for row in page]
    if len(data) != count:
        raise ValueError("Incomplete " + layer)
    print(meta["name"], len(data), flush=True)
    return data


def run(folder):
    folder.mkdir(parents=True,exist_ok=True)
    businesses = rows(folder, BUSINESS, venue_columns, "uniqueid", trading)
    addresses = rows(folder, ADDRESS, columns, "eas_address_id,eas_baseid")
    build(addresses, businesses)


def street_label(raw):
    name = re.sub(r"^0([1-9])", r"\1", raw).title()
    name = re.sub(r"^(\d+)(St|Nd|Rd|Th)\b", lambda m: m[0].lower(), name)
    name = re.sub(r"\bMc([a-z])", lambda m: "Mc" + m[1].upper(), name)
    return name.replace("Ofarrell", "O’Farrell").replace("Macarthur", "MacArthur")


def address_key(address):
    return re.sub(r"[^A-Z0-9]", "", address.upper().split("#")[0].strip())


def compact(obj):
    return json.dumps(obj, separators=(",", ":"), ensure_ascii=False).encode("utf8")


def local(x, y):
    return round((float(x) + 122.42) * 87900 * 3), round((37.77 - float(y)) * 111000 * 3)


# A meter permit also covers the city motor pool and marine fuel docks.
# Restaurant permits include employee cafeterias, clubs and hotel kitchens.
# Keep a hotel's individually registered restaurant when it has its own name.
not_road_fuel = re.compile(r"CCSF|UNITED RENTALS|RYDER TRUCK|CITY YACHTS|MAXUM PETROLEUM", re.I)
not_dining = re.compile(
    r"\b(?:MEDICAL CENTER|HOSPITAL|EMPLOYEE|EMPL CAF|STAFF CAF|CATERING|HOTEL PROPERTY|"
    r"BANQUETS|EVENTS MGMT|CULINARY GROUP|MOSCONE (?:WEST|CTR)|CULTURAL CENTER|RESIDENCE CLUB|"
    r"FEDERAL RESERVE|SODEXO AMERICA|YMCA|CAMPUS|DINING HALL|ATHLETIC CLUB|SOCIAL CLUB|"
    r"YACHT CLUB OF|DONALDINA CAMERON HOUSE|RUSSIAN CENTER|MILITARY CLUB|MARINE MEMORIAL|"
    r"FRANCISCA CLUB|OLYMPIC CLUB$|UNIVERSITY CLUB|ELKS CLUB|COMMONWEALTH CLUB|TENNIS CLUB|"
    r"BOHEMIAN CLUB|GOLF CLUB|MONTE CRISTO CLUB|PACIFIC UNION CLUB|CITY CLUB OF|TOWN AND COUNTRY CLUB)\b"
    r"|^SAFEWAY\b", re.I
)
named_dining = re.compile(r"\b(?:CAFE|BAR|EATS|KITCHEN|LOUNGE|DINER|RESTAURANT|PIZZA|DELI|SUSHI|GRILL|TAVERN|COFFEE|SALOON|PUB|TAPROOM|BISTRO|BAKERY)\b", re.I)


def public_site(row, name, gas):
    if gas:
        return not not_road_fuel.search(name)
    if not_dining.search(name):
        return False
    if named_dining.search(name):
        return True
    if row.get("self_reported_naics_code", "").startswith(("721", "61", "62", "8134", "44511")):
        return False
    return not re.search(r"\b(?:HOTEL|HILTON|HYATT|RITZ CARLTON|MARRIOTT|INTERCONTINENTAL|LODGING)\b", name, re.I)


def build(addresses, businesses):
    book = defaultdict(list)
    houses = {}
    areas = sorted({entry.get("nhood", "San Francisco") for entry in addresses})
    zips = sorted({entry.get("zip_code", "") for entry in addresses})
    suffixes = sorted({entry.get("address_number_suffix", "") for entry in addresses})
    for row in addresses:
        name = street_label(row["street_full_street_name"])
        number = int(row["address_number"])
        extra = row.get("address_number_suffix", "")
        x, z = local(row["longitude"], row["latitude"])
        if max(abs(x), abs(z)) > 32767:
            continue
        area = row.get("nhood", "San Francisco")
        record = (number, suffixes.index(extra), x, z, areas.index(area), zips.index(row.get("zip_code", "")))
        book[name].append(record)
        houses[address_key(str(number) + extra + " " + name)] = (x,z,area)

    # Each sort key is a house number and suffix on one named street. The
    # player can search and find the right block without decoding 224k strings.
    directory, records = [], bytearray()
    for name, rows in sorted(book.items()):
        directory.append([name, len(rows)])
        for row in sorted(rows):
            records.extend(struct.pack("<HBhhBB", *row))
    index = compact([areas, zips, suffixes, directory])
    raw = struct.pack("<I", len(index)) + index + records
    data = gzip.compress(raw, compresslevel=9, mtime=0)
    (ROOT / "art/addresses.bin").write_bytes(data)
    print("Index", len(directory), "streets", len(records)//9, "addresses", len(data), "bytes", hashlib.sha256(data).hexdigest())
    venues = {}
    for row in businesses:
        permits = set(row.get("lic", "").split())
        name = row["dba_name"].strip()
        address = row["full_business_address"].strip()
        # Only public, street-facing addresses with restaurant or fuel permits.
        if not re.match(r"^\d+\w?\s+", address) or re.search(r"\b(?:APT|PO BOX|PMB)\b", address, re.I):
            continue
        restaurant = bool(permits & {"H24R","H25R","H26R"})
        gas = "WM08R" in permits or ("D08R" in permits and "D14R" in permits and (
            row.get("self_reported_naics_code", "").startswith(("4471", "4571")) or "chevron" in name.lower()
        ))
        if not (gas or restaurant) or not public_site(row, name, gas):
            continue
        if gas and "chevron" in name.lower():
            name = "Chevron"
        if gas and not re.search("[A-Za-z]", name):
            name = "Fuel station"
        name = re.sub(r",?\s+(LLC|INC[.]?)$", "", name, flags=re.I).strip()
        if not name:
            continue
        x,z = local(*row["location"]["coordinates"])
        area = row.get("neighborhoods_analysis_boundaries", "San Francisco")
        match = houses.get(address_key(address))
        if match and (match[0]-x)**2 + (match[1]-z)**2 < (3*130)**2:
            x,z,area = match
        if not (-8500*3 < x < 6560*3 and -6090*3 < z < 7650*3):
            continue
        key = ("gas", address_key(address)) if gas else ("food",address_key(address),name.casefold())
        # Registration IDs or owner details are unnecessary in the game.
        code = hashlib.sha256(repr(key).encode("utf8")).hexdigest()[:10]
        entry = [code, key[0], name, address, area, x, z]
        if key not in venues or gas and "WM08R" in permits:
            venues[key] = entry
    rows = sorted(venues.values(),key=lambda v:v[0])
    assert len(set(v[0] for v in rows)) == len(rows)
    payload = compact(rows)
    (ROOT / "src/local-sites.json").write_bytes(payload+b"\n")
    print(Counter(v[1] for v in rows), len(payload), "bytes", hashlib.sha256(payload).hexdigest())


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache", type=Path)
    args = parser.parse_args()
    with TemporaryDirectory() as temp:
        run(args.cache or Path(temp))
