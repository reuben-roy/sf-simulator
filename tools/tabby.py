"""Build a small short-haired cat from smooth implicit surfaces.

uv run --with numpy --with scikit-image --with fast-simplification python tools/tabby.py
Coordinates are millimetres, +Z towards the nose.
"""
from pathlib import Path
import gzip
import numpy as np
import sculpt
from sculpt import result,save,combine,oval,leg,setup

def head():
    setup((-87,-79,-85),(87,108,106),1.48)
    x,y,z=sculpt.x,sculpt.y,sculpt.z
    oval(0,4,-4,61,53,55)
    oval(0,-10,11,53,42,42)
    oval(0,-21,36,36,28,28)
    oval(0,-36,46,22,14,22)
    oval(0,-2,42,15,26,21,6,-.26)
    for s in (1,-1):
        oval(s*15,-20,56,19,14,15,4)
        oval(s*36,-11,17,25,29,23,12)
        oval(s*27,18,28,24,18,19,6)
        oval(s*24,4,47,12.6,10.4,11,-1,0,.23*s)
        # A tapered, cupped ear. A concave inner shell faces the nose.
        t=np.clip((y-18)/67,0,1)
        u=(s*x-31-23*t)/np.maximum(3,28-25*t)
        v=(z+5+12*t-7*u)/np.maximum(3,18-15*t)
        combine((np.sqrt(u*u+v*v+np.maximum(0,(18-y)/12)**2+np.maximum(0,(y-85)/5)**2)-1)*12,5)
        oval(s*42,55,3,15,30,13,-1,0,-.33*s)
    save('head',8750)

def sit():
    setup((-131,-24,-200),(131,352,208),2.84)
    oval(0,110,-62,80,102,102,17,.41)
    oval(0,166,6,76,128,83,26,.51)
    oval(0,223,59,69,85,67,18,.33)
    oval(0,272,84,57,63,56,21,.35)
    for s in (-1,1):
        oval(s*61,82,-44,46,66,81,13,.65)
        oval(s*58,33,-17,38,29,81,9)
        oval(s*64,25,31,26,24,46)
        leg((s*45,206,85),(s*32,101,122),28,18,13)
        leg((s*32,105,122),(s*30,26,139),19,15,9)
        oval(s*31,17,147,22,17,29,6)
        for i in range(3):oval(s*(31+(i-1)*11),11,164,8,11,16,4)
    save('sitting',12400)

def lay():
    setup((-139,-25,-241),(143,232,240),2.8)
    oval(0,81,-96,91,76,117,17)
    oval(-8,88,10,86,78,124,13)
    oval(0,104,99,74,79,74,16,.3)
    oval(0,127,115,66,68,61,17,.5)
    for s in [-1,1]:
        oval(s*72,56,-90,46,52,92,14)
        oval(s*72,31,-19,28,27,91,10)
        oval(s*55,59,82,28,46,55,12)
        leg((s*58,33,79),(s*34,20,151),21,18,13)
        oval(s*32,20,171-s*8,22,17,33,5)
        for i in range(3):oval(s*(33+(i-1)*11),12,184-s*8,8,11,17,4)
    save('loaf',10300)
head()
sit()
lay()
data=gzip.compress(bytes(result),compresslevel=8,mtime=0)
Path('art/housecat.bin').write_bytes(data)
print('bytes',len(data))
