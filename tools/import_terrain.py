# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow>=11", "numpy>=2", "requests>=2.32"]
# ///
"""Extract a 32 m grid of San Francisco elevation from Terrarium terrain tiles."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
import json, requests
import numpy as np
from PIL import Image

zoom=12
size=(1<<zoom)*256
lon=np.arange(-9600, 9601, 32) / 87900 - 122.42
lat=37.77 - np.arange(-9600, 9601, 32) / 111000
x=(lon+180)/360*size-.5
y=(1-np.arcsinh(np.tan(np.radians(lat)))/np.pi)/2*size-.5
x0,x1=int(x[0]//256),int(x[-1]//256)
y0,y1=int(y[0]//256),int(y[-1]//256)
grid=np.empty(((y1-y0+1)*256,(x1-x0+1)*256))
def load(tile):
    i,j=tile
    url=f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{zoom}/{i}/{j}.png'
    r=requests.get(url,timeout=40)
    r.raise_for_status()
    a=np.array(Image.open(BytesIO(r.content)).convert('RGB'),dtype=float)
    grid[(j-y0)*256:(j-y0+1)*256,(i-x0)*256:(i-x0+1)*256]=a[:,:,0]*256+a[:,:,1]+a[:,:,2]/256-32768
with ThreadPoolExecutor(max_workers=6) as tp:
    list(tp.map(load,((i,j) for i in range(x0,x1+1) for j in range(y0,y1+1))))
xt=np.array([np.interp(x-256*x0,np.arange(row.size),row) for row in grid])
out=np.array([np.interp(y-256*y0,np.arange(row.size),row) for row in xt.T]).T
assert out.shape==(601,601)
assert 230<out[355:365,215:230].max()<330
print('Heights:',out.min(),out.max(), 'm')
Path('src/terrain.json').write_text(json.dumps(np.rint(out.clip(-2)*2).astype(int).flatten().tolist(),separators=(',',':')))
