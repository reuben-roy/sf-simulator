"""Grip for the wooden handle on a kite reel. Coordinates in mm.
uv run --with numpy --with scikit-image --with fast-simplification python tools/kite_hand.py
"""
from pathlib import Path
import gzip
from sculpt import result,setup,save,leg,oval

setup((-67,-102,-79),(138,80,197),1.078)
leg((53,-32,95),(86,-60,156),26,35,14)
leg((35,-13,40),(62,-32,110),26,23.7,10)
oval(31,-6,10,21,46,33,9,tilt=.173)
oval(15,-4,28,18,37,18,8)
oval(19,15,30,17,22,19,9)
for i in range(4):
    y=31-i*21
    r=[10.4,10.8,9.65,8.67][i]
    x=[25,27,27,24][i]
    a=(x,y,-7)
    b=(x*.41,y-2,-24+i*1.2)
    c=(-11+i*.6,y-4,-21+i*1.21)
    d=(-20+i*.8,y-7,-8+i*1.34)
    e=(-17+i*.8,y-9,8+i*.27)
    leg((33,y,7),(50,-9-i*3,61),r+3,r+3.4,8.1)
    leg((43,y,-2),(52,-13-i*2,67),4.3,1.88,4.6)
    leg(a,b,r+2.7,r,4.6)
    leg(b,c,r,r-.5,4.15)
    leg(c,d,r-.3,r-.75,3.21)
    leg(d,e,r-.57,r-1.5,3.4)
# Thumb crosses the nearest side of the dowel and bears on the index finger.
leg((23,21,33),(4,36,32),16,13.2,9)
leg((4,36,32),(-11,41,21),14,12.6,7.2)
leg((-11,41,21),(-21,42,3),12.3,10.2,5)
oval(-21,42,3,10.3,10.4,11,4)
save('kite',13300)
Path('art/kite-hand.bin').write_bytes(gzip.compress(bytes(result),mtime=0))
