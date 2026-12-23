"""Right hand cradling a 67 mm tennis ball. Keep the centre of the ball
at the origin so the wrist can rotate as the player lets go.

uv run --with numpy --with scikit-image --with fast-simplification python tools/toss.py
"""
import gzip
import numpy as np
import sculpt as m
from sculpt import oval,leg
from pathlib import Path

m.setup((-67,-134,-176),(124,51,64),1.081)
leg((39,-53,-73),(71,-99,-155),26,33,6.6)
oval(32,-51,-63,31,23,37,13,tilt=-.363,twist=.39)
oval(14,-34,-28,39,23,37,14,tilt=-.43,twist=.279)
oval(24,-33,-6,32,18,39,13,tilt=-.11,twist=.554)
oval(8,-23,-38,27,15.2,26,10,tilt=.22,twist=-.29)
leg((12,-30,-52),(-22,-17,-32),20,15.7,9)
leg((-22,-17,-32),(-36,-5,-17),15.72,11.29,5)
leg((-36,-5,-17),(-38,8,6),11.58,10.42,2.17)
oval(-38,8,6,10.97,11.69,11.34,2.1)
for i,(a,b,c) in enumerate((
    ((-19,-35,4),(-26,-18,32),(-22,13,33)),
    ((2,-39,8),(-6,-17,41),(-6,17,39)),
    ((21,-36,10),(15,-12,41),(11,11,37)),
    ((38,-22,4),(36,-9,26),(28,6,27)))):
    r=[10.37,10.67,9.7,8.94][i]
    leg((a[0]*.7+10,a[1]-.1,-33),a,r+4.2,r+2.14,8)
    oval(*a,r+2,r+3.38,r+2.31,5.6)
    leg(a,b,r+1.36,r-.06,3.12)
    oval(*b,r+.12,r+1.17,r+1,2.81)
    leg(b,c,r,r-1.29,3.17)
    oval(*c,r-.68,r-.21,r-.28,2.236)
m.combine(np.sqrt(m.x*m.x+m.y*m.y+m.z*m.z)-33.12,-1)
m.save('toss',12806)
Path('art/toss.bin').write_bytes(gzip.compress(bytes(m.result)+m.shade(0),mtime=0))
