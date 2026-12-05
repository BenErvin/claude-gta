# Map lab 0.3
This branch adds an isolated OpenStreetMap ingestion and inspection pipeline; the existing game remains unchanged. The first import covers a bounded South Beach pilot (~2.1 km north-south by ~1.9 km east-west). The larger metro target is configured but not downloaded.
- Source: Overpass API, OSM ways with geometry. The raw response and normalized derivative are distributed under ODbL 1.0 with visible attribution: https://www.openstreetmap.org/copyright.
- Node 22: node --test tests/osm-normalize.test.js; node tools/import-osm.js [optional local Overpass JSON].
- Output: map-preview/data/map.json, osm-raw.json, audit.json. Serve map-preview via local HTTP, or load map.json using the viewer's file control.
- Geometry units: meters, local tangent approximation using WGS84 scale at the origin; X east, Z south; 256m bounding-box tile index.
- Explicit estimate flags for building heights and road widths. No real businesses, personal names or other metadata are imported into normalized map.
- Bridge and tunnel tags are retained, not treated as confirmed elevations. No polygon multipolygon assembly, shoreline land mask, lane topology, terrain height field, extrusion, gameplay integration, physics, streaming or map coverage certification yet.
- This pipeline never substitutes procedural data if the external download fails. The fictional original map remains playable.
