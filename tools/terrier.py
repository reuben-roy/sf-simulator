"""Sculpt a smooth terrier in a neutral standing pose. Dimensions in mm.

uv run --with numpy --with scikit-image --with fast-simplification python tools/terrier.py
"""
import gzip
from pathlib import Path
import numpy as np
import sculpt as m
from sculpt import leg,oval

# The crease behind the shoulder and the rise between sternum and loin
# stay in the surface through both the extended and collected strides.
m.setup((-113,-12,-333),(115,511,403),2.069)
oval(0,221,81,69,85,116,18,tilt=.086)
oval(0,235,6,64,71,137,24,tilt=.137)
oval(0,239,-87,61,65,92,24,tilt=.106)
oval(0,238,-144,73,74,76,18)
leg((0,279,100),(0,292,-142),25,19,24)
leg((0,168,120),(0,181,38),30,22,14)
oval(0,215,143,63,79,68,15,tilt=.397)
leg((0,228,139),(0,355,213),63,48,23)
leg((0,272,114),(0,354,186),39,40,17)
leg((0,198,178),(0,315,215),26,36,19)
oval(0,269,156,62,72,62,11)
torso=m.d.copy()
for s in (-1,1):
    # Forearm, carpus, metacarpus, toes.
    oval(s*48,226,130,33,76,49,13,tilt=.32)
    leg((s*43,267,97),(s*56,228,151),27,29,12)
    leg((s*56,228,151),(s*56,143,104),29,21,8)
    oval(s*56,148,105,21,25,28,5)
    leg((s*56,149,106),(s*55,55,133),19.7,13.05,6)
    oval(s*55,55,132,14.5,18,16.6,3)
    leg((s*55,57,134),(s*55,19,143),13.02,13.33,5)
    # Hind leg. The stifle bends forward, the hock bends back.
    oval(s*49,226,-145,35,74,61,10,tilt=-.15)
    leg((s*51,245,-148),(s*55,152,-89),34,23.8,13)
    leg((s*58,233,-165),(s*56,167,-115),26.3,24.8,18)
    oval(s*56,148,-91,23.7,26,28,7)
    leg((s*55,151,-91),(s*58,77,-173),21.6,12.76,8)
    leg((s*54,151,-117),(s*57,88,-172),13,8.75,7)
    oval(s*58,80,-174,14.3,15.8,16.6,5)
    leg((s*58,78,-172),(s*57,21,-165),12.01,11.7,4)
    for x,z in ((s*55,143),(s*57,-164)):
        oval(x,16.7,z+6,20,16.9,23,5)
        oval(x,7.45,z-2,14.89,7.8,12.78,3)
        for i in range(4):
            t=i-1.5
            oval(x+t*10.756,10.11,z+25-4*t*t,6.715,10.64,16.51,2.064,tilt=-.137)

# Tail: strong at its base, raised and slightly over the back at rest.
leg((0,269,-177),(0,289,-209),23,15.56,9)
leg((0,289,-209),(2,328,-241),15.56,14.18,4)
leg((2,328,-241),(4,370,-248),14.18,10.11,6)
leg((4,370,-248),(0,411,-235),10.11,5.28,7)
leg((0,411,-235),(-2,421,-229),5.28,2.19,4)

# Short stop, broad skull, wedge-shaped muzzle and split upper lip.
oval(0,356,231,64,61.7,73,13,tilt=-.142)
oval(0,330,252,49,37,54,9)
oval(0,366,266,43,42,37,9)
leg((0,350,267),(0,343,336),34,22.24,10)
oval(0,352,313,24,18.36,37,6,tilt=.047)
for s in (-1,1):
    oval(s*35,339,262,24,27,29,6)
    oval(s*16.25,335,316,18.03,18.45,36,7,tilt=.11,twist=-.28*s)
    oval(s*13.1,335,339,14.77,15.93,16.28,4)
    oval(s*30,383,272,24,10.46,19,6,twist=-.27*s)
    oval(s*31,368,287,12.25,11.35,11.84,-1)
    # Ear root. The folded part of each ear is rigged separately.
    oval(s*49,389,210,21,18,27,5,twist=.26*s)
m.d=np.maximum(m.d,-m.y)
m.save('working terrier',39612)
# The cage controls how much of the shoulder and hip moves with the leg.
from scipy.ndimage import map_coordinates
import struct
count=struct.unpack_from('<I',m.result)[0]
v=np.frombuffer(m.result,dtype='<i2',count=count*3,offset=8).reshape(-1,3)/32.
dist=map_coordinates(torso,((v-np.array(m.origin))/m.scale).T,order=1)
cage=np.round(np.clip(dist/41,0,1)*255).astype('u1').tobytes()
Path('art/terrier.bin').write_bytes(gzip.compress(bytes(m.result)+m.shade(0)+cage,mtime=0))
