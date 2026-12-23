"""The grip of a right hand around the milk pitcher, spout at the origin.
uv run --with numpy --with scikit-image --with fast-simplification python tools/pour_hand.py
"""
from pathlib import Path
import gzip
from sculpt import setup, save, result, leg, oval

setup((86,-147,-54),(276,32,130),1.027)
leg((164,-69,12),(241,-102,59),28.8,33,12)
leg((165,-64,15),(166,-31,1),24.3,26.7,11)
oval(157,-45,5,29,39,27,10,tilt=-.26,twist=.29)
# In the gap between the handle and steel wall the thumb opposes the fingers.
leg((163,-42,21),(153,-18,20),21.5,14,7)
leg((153,-18,20),(135,-7,10),13.7,11.1,4.72)
leg((135,-7,10),(121,-5,2),11.1,9.7,4.12)
oval(120,-5,1.43,10,9.36,10.71,2.97)
for i,r in enumerate([10.5,10.25,9.6,8.11]):
    y=-19.18-i*18.74
    start=(157+i*.65,y-6,-9)
    outer=(133-i*.47,y,-19.22)
    middle=(119.3+i*.6,y-1.45,-11)
    tip=(118.81+i*1.21,y-1.22,7.13)
    leg((174,y-9,3),start,15,r+4,7)
    leg(start,outer,r+2.9,r,4.58)
    leg(outer,middle,r,r-.187,4.01)
    leg(middle,tip,r-.33,r-1.08,3)
    oval(*tip,r-.822,r-.926,r,3)
save('milk',12160)
Path('art/pour-hand.bin').write_bytes(gzip.compress(bytes(result),mtime=0))
