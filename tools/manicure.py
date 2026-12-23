"""Dee rests her left hand on a towel. Fit the lacquer to the same field
that describes her fingertips, so the curved edges touch the nail folds.

uv run --with numpy --with scikit-image --with fast-simplification python tools/manicure.py
"""
from pathlib import Path
import gzip
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.ndimage import gaussian_filter
import sculpt as m
from sculpt import setup, leg, oval, save, result, shade

setup((-98,-18,-191),(79,61,101),.797)
# Wrist, palm and the pads on either side of the hand.
leg((-3,12,-174),(-4,14,-82),28,24.5,8.1)
oval(-2,14,-91,31.7,18.82,40.46,10.24,tilt=-.042)
oval(-3,14.55,-51,40.97,18.1,47.03,11.7,twist=.041)
oval(-21,12.34,-49,22.1,17.49,34.86,8.2,twist=.222)
oval(3.7,13.04,-22,40.74,15.79,28.61,10.73,tilt=-.108)
leg((-24,13,-64),(-47,12.9,-27),17.59,13.36,7)
leg((-46,11.5,-25),(-60,11.88,-7.85),13.47,12.4,8)

# x, z, azimuth of finger, pad radius, length to first knuckle, finger depth
tips=[(-73.3,11.4,-.655,11.02,41.,1.0),
      (-33.1,68.7,-.112,9.52,75.,.949),
      (-4.8,79.25,.002,9.917,82.,.958),
      (23.9,69.5,.124,9.156,76.,.938),
      (49.8,46.9,.284,7.992,65.,.944)]

def pt(i,u,y,d):
    x,z,t,*_=tips[i]
    a,b=np.cos(t),np.sin(t)
    return (x+a*u+b*d,y,z-b*u+a*d)

for i,(_,_,t,r,length,deep) in enumerate(tips):
    k=pt(i,0,16.7,-length)
    m1=pt(i,.57,13.35 if i else 11.12,-length*.549)
    m2=pt(i,.42,10.39 if i else 11.23,-length*.23)
    tip=pt(i,0,deep*r-.19,0)
    if i:
        origin=pt(i,-.4,16.06,-length-18.2)
        leg((-2+4*(i-2),16,-59),origin,14.55,12.74,8.32)
        leg(origin,k,13.14,r+2.36,7)
        leg((-6+6*i,28.1,-62.68),pt(i,0,26.7,-length),2.22,2.03,6.61)
        oval(*k,r+1.2,r+3.3,r+4.15,4.38)
    leg(k,m1,r+1.11,r+.028,4.49)
    oval(*m1,r+.476,r+1.28,r+2.29,3.06)
    leg(m1,m2,r-.091,r-.82,2.86)
    leg(m2,tip,r-.62,r-.124,3.37)
    oval(*tip,r+.05,deep*r,r+1.16,2.97,tilt=-.14)
    # Fold at the second joint.
    for j in (() if not i else (-1,0,1)):
        hollow=pt(i,.57,13.35+r+1.26 if i else 11.12+r+1.28,-length*.549+j*1.88)
        oval(*hollow,r*.71+.93,.241 if j==0 else .128,.683,-1,twist=.108*j)

# Slight compression against the fabric.
m.d=np.maximum(m.d,-m.y)
# Soft closing across the top of the wrist under the cuff.
m.d=np.maximum(m.d,-m.z-182)
save('hand',32924)
packed=[]
for i,(_,_,t,r,length,deep) in enumerate(tips):
    u,v=np.meshgrid(np.linspace(-1,1,25),np.linspace(-1,1,33))
    # A softly squared tip with an oval cuticle. Fit in the pad, past the fold.
    width=r*(.738 if i==0 else .712)
    ht=r*(.676 if i==0 else .843)
    edge=.39*np.maximum(0.,1-np.cos(np.power(np.abs(v),3.16)*1.26))
    f=u*width*(1-edge)
    q=ht*v-r*.47 + .052*r*u*u*(-v)
    x,_,z=pt(i,f,0,q)
    top=np.full_like(x,deep*r*2.)
    for j in range(9):
        probe=np.array([x,top,z])
        probe=(probe-np.array(m.origin)[:,None,None])/m.scale
        dist=map_coordinates(m.d,probe,order=1)
        top-=dist
    top=gaussian_filter(top,.96,mode='nearest')
    top+=.125+.372*(1-u*u)*(1-v*v)
    packed.append(np.stack([x,top,z],axis=-1))
cells=np.stack(packed,axis=0)
result.extend((cells*128).round().astype('<i2').tobytes())
result.extend(shade(0))
Path('art/dee.bin').write_bytes(gzip.compress(bytes(result),mtime=0))
