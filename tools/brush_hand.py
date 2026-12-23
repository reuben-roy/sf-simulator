"""Right hand holding a round brush. The tip is the origin, in mm.
uv run --with numpy --with scikit-image --with fast-simplification python tools/brush_hand.py
"""
from pathlib import Path
import gzip
from sculpt import result,setup,save,leg,oval

setup((3,-135,-7),(203,75,190),1.04)
# Thumb, index and middle finger grip the ferrule where it meets the handle.
# The brush itself runs along (.615, .251, .747).
leg((132,-62,101),(170,-92,153),26,32,11)
leg((102,-25,68),(139,-68,112),30.5,23.7,10)
oval(92,-15,67,34,36,23,8,tilt=.647,twist=.44)
leg((122,0,76),(137,-52,105),15,24,12)
leg((83,6,72),(118,-36,101),19.37,18.81,12)
# Thumb pad on the near side.
leg((97,-21,89),(64,-2,71),18,14,6)
leg((64,-2,71),(52,6,63),15.11,12.61,6)
leg((52,6,63),(35,9,51),12.1,10.1,4.2)
oval(34,9,51,9.49,10.327,10.2,4)
# Four articulated fingers. The last two curl into the palm.
paths=[
    [(89,9,72),(75,31,53),(51,31,44),(35,24,37)],
    [(88,0,56),(76,4,29),(53,1,24),(43,1,35)],
    [(87,-14,54),(76,-22,23),(55,-24,24),(51,-14,42)],
    [(92,-32,57),(78,-43,35),(66,-42,32),(61,-31,44)]]
for i,(knuckle,a,b,c) in enumerate(paths):
    r=[9.6,10,9.25,7.86][i]
    leg((126,-39-i*4,79),knuckle,12,r+4.41,7.8)
    leg(knuckle,a,r+2.64,r,5)
    leg(a,b,r,r-.39,4.2)
    leg(b,c,r-.39,r-1.34,4.3)
    oval(*c,r-1.067,r-.391,r-.531,3.3)
save('paint',13800)
Path('art/brush-hand.bin').write_bytes(gzip.compress(bytes(result),mtime=0))
