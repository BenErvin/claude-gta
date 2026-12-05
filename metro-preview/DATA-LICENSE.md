# Geographic data and third-party libraries
Map data © OpenStreetMap contributors, licensed under the Open Data Commons Open Database License (ODbL) 1.0. See https://www.openstreetmap.org/copyright and https://opendatacommons.org/licenses/odbl/1-0/.
The raw district snapshots and the derivative tile database are provided under ODbL in data/raw and data/tiles. District timestamps are recorded in data/index.json. Three.js is MIT licensed; see vendor/THREE-LICENSE.txt. The survey does not certify actual road connectivity, terrain, building heights or elevations.

This build uses the BBBike Miami prebuilt extract (https://download.bbbike.org/osm/bbbike/Miami/). The clipped, geometry-only source ways are in data/raw/metro-ways.json. The retrieval timestamp and source file SHA-256 are recorded in data/index.json and data/audit.json. Retrieval time is not asserted to be the OSM database timestamp.
