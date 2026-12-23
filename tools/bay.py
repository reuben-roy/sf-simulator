"""Sculpt the harbour seal, in millimetres. Export local-space meshes.
uv run --with numpy --with scikit-image --with fast-simplification python tools/bay.py
"""
from pathlib import Path
import gzip
from sculpt import setup, oval, leg, save, result

setup((-396,-68,-938),(396,536,684),7.46)
oval(0,203,6,253,211,547,26,tilt=.034)
oval(0,172,-321,166,139,351,52,tilt=.153)
oval(0,207,331,215,189,245,47)
leg((0,137,-423),(0,89,-715),123,65,48)
leg((0,246,307),(0,364,434),189,147,34)
for d in (-1,1):
    leg((d*146,178,292),(d*258,87,218),84,47,27)
    leg((d*239,83,248),(d*297,27,37),53,26,23)
    for j in range(5):
        leg((d*(240+19*j),41,145),(d*(251+j*27),19,-75+j*24),22,13,12)
        leg((d*(33+j*9),73,-633),(d*(187-j*24),40+(j-1)**2*1.5,-877+j*11),45,24,23)
save('seal',16500)
# Reuse the lower neck on the moving head so yaw has no visible joint.
setup((-196,-183,-261),(196,313,366),3.56)
oval(0,-10,-81,142,133,154,16,tilt=.427)
oval(0,74,-13,139,156,158,22,tilt=.319)
oval(0,143,64,132,119,151,17,tilt=.072)
oval(0,116,133,111,92,116,12,tilt=-.163)
oval(0,76,181,81,38,71,16,tilt=.047)
for d in (-1,1):
    oval(d*40,119,195,58,47,63,17,tilt=-.032)
    oval(d*81,178,133,39,33,41,14)
    oval(d*76,174,174,32,32,28,-14)
oval(0,145,223,36,32,41,9)
save('seal-head',10800)
Path('art/pinniped.bin').write_bytes(gzip.compress(bytes(result),mtime=0))
