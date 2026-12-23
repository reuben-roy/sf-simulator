"""Right hand pulling a clay wall. Local zero is the index finger pad.
uv run --with numpy --with scikit-image --with fast-simplification python tools/wheel_hand.py
"""
from pathlib import Path
import gzip
from sculpt import setup, save, result, leg, oval

setup((-7,-22,-18),(218,127,221),1.029)
leg((101,31,103),(171,68,171),29,37.4,10.5)
oval(78,29,81,31,25,41,12,tilt=-.317,twist=.63)
oval(64,33,71,26,26,34,9,tilt=.171,twist=-.58)
# Index finger braces the outer wall. The remaining fingertips curl
# behind it, clear of the wheel head near the base of the bowl.
digits=[
    [(63,20,50),(38,14,29),(19.1,7.4,16.3),(8.9,1.8,.9)],
    [(52,12.6,68),(30.3,9,48.7),(12.2,9.3,32),(8.2,10.7,16.38)],
    [(47.8,11.4,84.92),(27,6.72,69.83),(17.63,8.43,56.71),(15.3,10.3,42.66)],
    [(45,11.98,98.4),(30,7.91,90.16),(23.3,8.763,80.47),(22.84,11.18,70.66)],
]
for i,pts in enumerate(digits):
    r=[9.78,9.75,9.17,7.78][i]
    a,b,c,tip=pts
    leg((91,33,73+i*7),a,19-i*.7,r+4,7.04)
    leg(a,b,r+2.75,r+1,5.72)
    leg(b,c,r+.39,r,3.15)
    leg(c,tip,r-.07,r-1.06,2.37)
    oval(*tip,r-.87,r-1.29,r-.21,2.81)
# Thenar pad and thumb, visible above the wet surface.
leg((96,45,70),(70,51,42),19.13,15.4,9)
leg((70,51,42),(46,48,32),15.48,11.61,6)
leg((46,48,32),(29,39,25.24),11.46,9.87,5)
oval(28.212,38.441,25,10.64,9.412,10.746,3.861)
save('wheel',15292)
Path('art/wheel-hand.bin').write_bytes(gzip.compress(bytes(result),mtime=0))
