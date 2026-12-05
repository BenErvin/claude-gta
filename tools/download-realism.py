"""Download only selected CC0 Poly Haven assets, check declared hashes, record provenance."""
import hashlib, json, pathlib, urllib.request, urllib.parse, time
ROOT=pathlib.Path("map-preview/realism")
ROOT.mkdir(parents=True,exist_ok=True)
UA="BiscayneDrift/1.2 (https://github.com/BenErvin/claude-gta)"
ASSETS={"road":"asphalt_01","wall":"white_plaster_02","paver":"square_concrete_pavers","grass":"leafy_grass","sand":"coast_sand_01","cloth":"cotton_jersey"}
SKY="kloofendal_48d_partly_cloudy_puresky"
def fetch(url,limit):
    for attempt in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":UA}),timeout=45) as r:
                data=r.read(limit+1)
                if len(data)>limit: raise ValueError("File exceeds budget")
                return data
        except (OSError, TimeoutError) as e:
            if attempt==2: raise
            time.sleep(3*(attempt+1))
def metadata(asset):
    return json.loads(fetch("https://api.polyhaven.com/files/"+asset,4*1024*1024))
records=[]
def save(asset,kind,record,name):
    url=record["url"]
    host=urllib.parse.urlparse(url)
    if host.scheme!="https" or not (host.hostname in ("polyhaven.com","polyhaven.org") or (host.hostname or "").endswith((".polyhaven.com",".polyhaven.org"))): raise ValueError("Unexpected asset host")
    data=fetch(url,12*1024*1024)
    if record.get("size") and int(record["size"])!=len(data): raise ValueError("Size mismatch "+name)
    md5=record.get("md5")
    if md5 and hashlib.md5(data).hexdigest()!=md5.lower(): raise ValueError("Hash mismatch "+name)
    if not data: raise ValueError("Empty asset")
    (ROOT/name).write_bytes(data)
    records.append({"file":name,"asset":asset,"map":kind,"url":url,"license":"CC0-1.0","bytes":len(data),"sha256":hashlib.sha256(data).hexdigest()})
    print("Asset",name,len(data),flush=True)
for key,asset in ASSETS.items():
    m=metadata(asset)
    for kind in ("diff","nor_gl","rough"):
        # Exact 1K map; format is selected from the provider metadata.
        aliases={"diff":("Diffuse","diff","Color"),"nor_gl":("nor_gl",),"rough":("Rough","rough","Roughness")}
        channel=next((m[a] for a in aliases[kind] if a in m),None)
        if channel is None: raise ValueError(f"{asset}: missing {kind}; available keys: {list(m)}")
        formats=channel["1k"]
        ext=next(e for e in ("jpg","png") if e in formats)
        save(asset,kind,formats[ext],key+"-"+kind+"."+ext)
m=metadata(SKY)
save(SKY,"hdri",m["hdri"]["1k"]["hdr"],"sky.hdr")
total=sum(r["bytes"] for r in records)
if total>40*1024*1024: raise ValueError("Asset pack exceeds 40 MiB")
(ROOT/"manifest.json").write_text(json.dumps({"provider":"Poly Haven","license":"CC0-1.0","files":records,"totalBytes":total},indent=2))
