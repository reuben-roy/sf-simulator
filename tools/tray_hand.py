"""Right hand supporting a serving tray in local millimeters.
uv run --with numpy --with scikit-image --with fast-simplification python tools/tray_hand.py
"""
import gzip
from pathlib import Path
from sculpt import setup,save,result,leg,oval

setup((-126,-112,-88),(114,58,186),1.145)
leg((51,-66,123),(45,-37,62),35,25,11)
leg((45,-37,62),(31,-25,17),25,23,10)
oval(25,-22,17,29,22,47,9,tilt=-.17)
oval(8,-27,1,21,16,41,6)
oval(34,-8,24,22,24,25,9)
# Opposed thumb curls over the rim.
leg((38,1,28),(24,19,6),16,13.8,10)
leg((24,19,6),(-1,21,-10),14,11.6,8)
leg((-1,21,-10),(-23,17,-19),11.8,10.4,6)
oval(-24,17,-19,11,10,11,4)
# Four fingers rest beneath the flat bottom, each slightly flexed.
for i in range(4):
    z=[-32,-10,11,32][i]
    r=[10.52,10.7,9.81,8.6][i]
    a=[-83,-89,-81,-71][i]
    leg((25,-25,z+4.5),(3,-29,z),r+4,r+1,9)
    leg((8,-29,z),(a+40,-28,z-7),r+1.3,r,6.1)
    leg((a+40,-28,z-7),(a+17,-22,z-8),r,r-.9,4.3)
    leg((a+17,-22,z-8),(a,-21,z-8),r-.73,r-1.7,4)
save('tray',11960)
Path('art/tray-hand.bin').write_bytes(gzip.compress(bytes(result),mtime=0))
