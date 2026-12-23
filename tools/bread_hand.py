"""One hand pressing a fold of dough. Mirror for the other wrist.
uv run --with numpy --with scikit-image --with fast-simplification python tools/bread_hand.py
"""
from pathlib import Path
import gzip
from sculpt import result, setup, save, leg, oval

setup((-100, -19, -149), (90, 136, 212), 1.23)
leg((38, 84, 174), (16, 55, 77), 37, 26, 9)
leg((16, 55, 77), (3, 36, 39), 26, 23, 8)
oval(0, 31, 19, 42, 18, 51, 10, tilt=-.29, twist=.084)
leg((-18, 34, 47), (-21, 18, 1), 20, 16, 8)
leg((-24, 26, 26), (-48, 20, 2), 18.5, 14.9, 10)
leg((-48, 20, 2), (-65, 16, -13), 14.4, 11.7, 6)
leg((-65, 16, -13), (-73, 12, -34), 11.7, 10.4, 5)
paths = [
    [(-29, 25, -17), (-31, 17, -53), (-36, 11, -77), (-38, 8, -93)],
    [(-7, 25, -21), (-7, 17, -61), (-9, 10, -84), (-9, 8, -104)],
    [(14, 26, -17), (16, 16, -52), (17, 11, -75), (18, 8, -94)],
    [(33, 27, -7), (38, 18, -38), (40, 12, -55), (41, 7, -71)],
]
for j, (ball, a, b, c) in enumerate(paths):
    radius = [9.6, 10.08, 9.36, 7.88][j]
    leg((1 + .66 * ball[0], 40, 42), ball, 15, radius + 2.5, 9.4)
    leg(ball, a, radius + 2.1, radius, 5.2)
    leg(a, b, radius, radius - .35, 4.3)
    leg(b, c, radius - .35, radius - 1.143, 3.78)
    oval(c[0], c[1], c[2], radius - .832, radius - 1, radius - .544, 2.19)
save('fold',14950)
Path('art/bread-hand.bin').write_bytes(gzip.compress(bytes(result), mtime=0))
