"""Convert a clipped OSM XML extract into geometry-only way records."""
import argparse, json, math, xml.etree.ElementTree as ET
from pathlib import Path

KEYS = {"highway", "building", "height", "building:levels", "width", "lanes", "bridge", "tunnel", "layer", "area", "natural", "waterway", "leisure"}
def convert(path):
    nodes, ways = {}, []
    missing = 0
    events = ET.iterparse(path, events=("start", "end"))
    _, root = next(events)
    for event, el in events:
        if event != "end":
            continue
        if el.tag == "node":
            nodes[int(el.attrib["id"])] = {"lat": float(el.attrib["lat"]), "lon": float(el.attrib["lon"])}
        elif el.tag == "way":
            tags = {t.attrib["k"]: t.attrib["v"] for t in el.findall("tag") if t.attrib["k"] in KEYS}
            relevant = ("highway" in tags or "building" in tags or tags.get("natural") in ("coastline", "water", "beach") or tags.get("waterway") == "riverbank" or tags.get("leisure") == "park")
            if relevant:
                refs = [int(nd.attrib["ref"]) for nd in el.findall("nd")]
                if not all(ref in nodes for ref in refs):
                    missing += 1
                else:
                    geometry = [nodes[ref] for ref in refs]
                    if len(geometry) >= 2 and all(math.isfinite(p["lat"]) and math.isfinite(p["lon"]) for p in geometry):
                        ways.append({"type": "way", "id": int(el.attrib["id"]), "tags": tags, "geometry": geometry})
        if el.tag in ("node", "way", "relation", "bounds"):
            root.clear()
    if not ways:
        raise ValueError("No complete geographic ways")
    return {"elements": ways, "conversion": {"missingWayReferences": missing, "sourceFormat": "OSM XML", "wayCount": len(ways)}}

if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("input")
    p.add_argument("output")
    args = p.parse_args()
    result = convert(args.input)
    Path(args.output).write_text(json.dumps(result, separators=(",", ":")))
    print(json.dumps(result["conversion"]))
