"""Right-hand matched grip on a 14 mm stick, sculpted in millimetres.
uv run --with numpy --with scikit-image --with fast-simplification python tools/hands.py
"""
import gzip
from pathlib import Path
from sculpt import result,setup,save,leg,oval
setup((-44,-69,-79),(134,69,184),1.16)
# Carpus and wrist, raised over the stick. Shape the arm only to the cuff.
leg((38,9,49),(87,-6,148),23.6,34.9,11)
leg((34,18,34),(61,3,107),21,21.7,9)
oval(33,10,14,23,23.7,45,14)
oval(23,17,5,22,18,40,8)
oval(25,5,35,17,25,27,10)
oval(61,9,86,25,20,32,9)
# Four staggered knuckles and the transition from the back of the hand.
for i in range(4):
    z=-26+i*21.3
    x=[27,33,36,33][i]
    h=[18,19,16,11][i]
    r=[10.6,10.8,9.95,9.1][i]
    leg((x,h,z),(52,14,65),r+3,12,7)
    leg((x-4,h+12,z),(48+i*3,27-i*2,62),4.6,2.8,3.8)
    a=(x+1,-6,z-7+i*1.4)
    b=(x*.59,-17.6,z-9+i*1.5)
    c=(-1+i*.8,-16.8,z-10+i*1.6)
    e=(-12+i*.31,-8+i*1.7,z-9+i*1.5)
    leg((x,h,z),a,r+1,r,4.9)
    leg(a,b,r,r-1,3)
    leg(b,c,r-1,r-1.5,3)
    leg(c,e,r-1.4,r-1.8,2.8)
    if i: leg(e,(-11,3,z-6+i*1.4),r-2,r-2.3,2.3)
# Opposed thumb and web. The tip rests on the top of the taped shaft.
oval(12,17,26,15,18,26,10)
leg((17,21,19),(-5,19,6),15,13,8)
leg((-5,19,6),(-10,14,-17),12.5,11.2,4.9)
leg((-10,14,-17),(-8,12,-35),10.9,9.4,3.7)
oval(-8,12,-37,9.4,9.5,10.4,2.7)
leg((0,0,-93),(0,0,106),7.18,7.18,-1)
save('grip',12244)
Path('art/hands.bin').write_bytes(gzip.compress(bytes(result),mtime=0))
