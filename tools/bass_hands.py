"""Hand poses for the four-string bass. Coordinates local to the fingerboard in mm.
uv run --with numpy --with scikit-image --with fast-simplification python tools/bass_hands.py
"""
import gzip
from pathlib import Path
from sculpt import setup,save,result,leg,oval
setup((-191,-103,-57),(85,128,114),1.24)
# Left forearm, palm, thenar pad and the opposed thumb.
leg((-148,33,58),(-82,2,7),36,23,8)
oval(-75,0,7,25,35,21,10)
oval(-42,4,1,35,42,20,11)
oval(-33,22,1,31,26,21,8)
leg((-51,22,3),(-12,58,1),14,12,7)
leg((-12,58,1),(19,64,-6),12,11,5)
leg((19,64,-6),(37,66,-2),11,9.8,5)
oval(39,66,-2,8,11,10,6)
# The fingers clear the rosewood neck before closing on the strings.
for i in range(4):
    y=[32.4,10.3,-10.6,-30.9][i]
    x=[-45,-49,-51,-53][i]
    tip=[7,17,0,-13][i]
    r=[10.2,10.6,9.7,8.87][i]
    leg((-31,y,3),(x,y,31),r+4,r+2,9)
    leg((x,y,31),(x+3,y+.3,59),r+1,r,5.7)
    leg((x+3,y+.3,59),(tip-22,y,72),r,r-.23,4.7)
    leg((tip-22,y,72),(tip-7,y-.7,69),r-.1,r-.88,3)
    leg((tip-7,y-.7,69),(tip,y-1,62),r-.77,r-.67,2.8)
    oval(tip-5,y-1,68,8.33,r-.5,6.5,3)
    leg((x,y,16),(-96,y*.6,14),r-4,r-7,4)
save('fret',13366)
setup((-73,-204,22),(202,94,241),1.38)
# Right hand, slightly cupped, playing over the split pickup.
leg((166,-113,169),(97,-37,116),39,24,11)
oval(94,-31,116,28,31,26,11)
oval(74,-17,109,38,37,22,12,twist=-.34)
oval(58,2,111,29,25,20,9)
leg((76,9,108),(53,35,95),15,13,8)
leg((53,35,95),(32,47,72),12.9,11,6)
leg((32,47,72),(19,48,61),11,9,5)
for i in range(4):
    y=[24.3,3.8,-16.9,-36.4][i]
    x=[47,46,51,61][i]
    r=[10.7,10.4,9.6,8.8][i]
    h=[109,107,102,96][i]
    a=[-3,-9,1,9][i]
    leg((x,y,h),(92,y-24,128),r+3,9,7)
    leg((x,y,h+6),(a+9,y+1.2,h),r+1,r,5.4)
    leg((a+9,y+1.2,h),(a-8,y,h-20),r,r-.5,4.3)
    leg((a-8,y,h-20),(a-3,y-.84,68),r-.72,r-1.09,3)
    leg((a-3,y-.84,68),(a+4,y-1.37,62),r-1,r-.92,3)
    leg((x,y-2,h+12),(93,y-26,138),5,4.2,4)
save('pluck',12710)
Path('art/bass-hands.bin').write_bytes(gzip.compress(bytes(result),mtime=0))
