"""Right hand poses for table service. Dimensions are in millimeters.
uv run --with numpy --with scikit-image --with fast-simplification python tools/diner_hands.py
"""
import gzip
from pathlib import Path
from sculpt import setup, save, result, leg, oval


def arm():
    leg((203, -27, 213), (152, -6, 111), 39, 28, 12)
    leg((151, -6, 110), (111, 11, 55), 28, 26, 12)
    oval(103, 13, 43, 25, 24, 39, 11, tilt=-.18)
    oval(97, 14, 22, 23, 20, 41, 8, tilt=-.042)
    oval(88, 27, 36, 22, 20, 27, 9)


setup((-43, -90, -85), (256, 122, 284), 1.37)
arm()
for i, z in enumerate([-26, -7, 11, 28]):
    r = [10.2, 10.4, 9.7, 8.7][i]
    tip = [9, 2, 12, 27][i]
    leg((98, 18, z+21), (85, -4, z+4), r+3, r+.8, 10)
    leg((85, -4, z+4), (tip+41, -11, z-5), r+1, r, 6.8)
    leg((tip+41, -11, z-5), (tip+18, -11, z-8), r, r-.5, 4.5)
    leg((tip+18, -11, z-8), (tip, -7, z-9), r-.5, r-1.5, 4)
leg((87, 26, 36), (69, 48, 24), 16.8, 14.5, 10)
leg((69, 48, 24), (40, 52, 17), 14.2, 11.6, 6)
leg((40, 52, 17), (19, 47, 8), 11.5, 10.3, 4.1)
oval(19, 47, 8, 12.2, 10.4, 10.4, 4)
save('pinch', 9410)

setup((-40, -100, -80), (256, 122, 284), 1.37)
arm()
for i, h in enumerate([35, 17, -1, -17]):
    r = [10.1,10.2,9.5,8.7][i]
    leg((108, 13, 30), (104, h, -7+i*4.7), r+4, r+2, 9)
    leg((104, h, -7+i*4.7), (83, h+1, -28+i*3), r+1, r, 5)
    leg((83, h+1, -28+i*3), (64+i*4, h-3, -19+i*4), r, r-.5, 4.1)
    leg((64+i*4, h-3, -19+i*4), (60+i*5, h-7, 0), r-.5, r-1.4, 4)
leg((89, 27, 33), (79, 48, 23), 17, 14, 9)
leg((79, 48, 23), (69, 51, 3), 14, 11.4, 6)
leg((69, 51, 3), (54, 45, -13), 11.4, 10.3, 5)
save('handle', 8930)
Path("art/diner-hands.bin").write_bytes(gzip.compress(bytes(result),mtime=0))
