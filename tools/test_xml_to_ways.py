import tempfile, unittest
from pathlib import Path
from xml_to_ways import convert
class ConversionTests(unittest.TestCase):
    def test_geometry_only(self):
        with tempfile.TemporaryDirectory() as d:
            path=Path(d)/"small.osm"
            path.write_text('<osm><node id="1" lat="25.77" lon="-80.13"/><node id="2" lat="25.78" lon="-80.13"/><way id="3"><nd ref="1"/><nd ref="2"/><tag k="highway" v="residential"/><tag k="name" v="example"/></way><way id="4"><nd ref="1"/><nd ref="9"/><tag k="highway" v="residential"/></way></osm>')
            r=convert(path)
            self.assertEqual(len(r["elements"]),1)
            self.assertEqual(r["elements"][0]["tags"],{"highway":"residential"})
            self.assertEqual(r["conversion"]["missingWayReferences"],1)
if __name__=="__main__": unittest.main()
