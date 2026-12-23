"""Hands around the wheel and bars, in millimetres. The first local axis
points toward the index finger and the last points down the road.

uv run --with numpy --with scikit-image --with fast-simplification python tools/grasp.py
"""
from pathlib import Path
import gzip
from sculpt import oval, leg, shade
import sculpt as m
import numpy as np


def thumbnail():
    from scipy.ndimage import gaussian_filter, map_coordinates
    u,v=np.meshgrid(np.linspace(-1,1,13),np.linspace(-1,1,17))
    base=np.array([54.5,-27.95,-12.78])
    forward=np.array([.644,.04,.764])
    normal=np.cross([.16,.948,.188],forward)
    normal/=np.linalg.norm(normal)
    normal=normal*.919-np.cross(forward,normal)*.393
    across=np.cross(forward,normal)
    corners=1-.18*np.abs(v)**3.4
    p=(base[:,None,None]+across[:,None,None]*(u*7.83*corners)+
       forward[:,None,None]*(v*8.36-u*u*v*1.06))
    t=np.full_like(u,16.5)
    for _ in range(10):
        probe=(p+normal[:,None,None]*t-np.array(m.origin)[:,None,None])/m.scale
        t-=map_coordinates(m.d,probe,order=1)
    t=gaussian_filter(t,.637,mode='nearest')+.29+.36*(1-u*u)*(1-v*v)
    fitted=p+normal[:,None,None]*t
    return np.moveaxis((fitted*128.).round().astype('<i2'),0,-1).tobytes()


def hand(bike):
    start = len(m.result)
    m.setup((-84,-61,-164),(85,61,96),.927)
    wrist = (-15,6,-89) if not bike else (-4,-2,-89)
    end = (-23,-4,-138) if not bike else (-7,-8,-138)
    leg(wrist,end,25,30,9)
    oval(*wrist,31.5,23.5,26,11,twist=.124)
    oval(-2,7,-59,39,23.9,34,11,tilt=-.37,twist=.14)
    oval(-6,21,-35,40,15.6,32,8.7,tilt=.38,twist=-.12)
    oval(14,-4,-48,21.3,16.8,23,8)
    oval(-26,3,-47,16.8,16.4,28.9,8)
    for i,u in enumerate((30.85,10.73,-9.76,-29.09)):
        r = (10.78,11.12,10.06,8.85)[i]
        z = (-5.3,-1.83,-4.1,-11.1)[i]
        a = (u*.76+wrist[0]*.354,10.4,-70)
        b = (u*.942,24.2,-28+z*.63)
        c = (u,30.,z)
        leg(a,b,r+3.22,r+2.,7.3)
        leg(b,c,r+2.22,r+1.94,5.84)
        oval(*c,r+.7,r+3.,r+3.2,3.6)
        leg((u*.67+wrist[0]*.246,26,-58),(u,33.,z-4),3.99,4.23,7.13)
        if bike and i<=1:
            # First two fingertips ride the brake lever.
            d = (u+2.32,25.36,34.7+z)
            e = (u+.13,12.89,56.25+z)
            f = (u-4.1,-2.8,68.12+z)
        else:
            d = (u*1.026,19.5,25.35+z*.448)
            e = (u*1.016,-4.48,29.1+z*.627)
            f = (u*.944,-19.93,17.42+z*.439)
        leg(c,d,r+.67,r-.29,3.37)
        leg(d,e,r-.41,r-1.08,3.92)
        leg(e,f,r-1.07,r-1.88,2.98)
        oval(*f,r-2.,r-1.73,r-1.6,2.05)
    # Arch from the heel of the hand towards the inside of the rim.
    a,b,c,d=(8,-5,-66),(27,-17.96,-40.4),(42,-28.7,-27.12),(58.21,-27.44,-8.12)
    leg(a,b,20.76,15.02,9.1)
    leg(b,c,15.51,12.29,6.53)
    leg(c,d,12.6,10.67,2.54)
    oval(*d,11.33,9.77,11.28,2.47,twist=-.91)
    # Leave a compressed pad where each finger touches the grip.
    m.combine(np.sqrt(m.y*m.y+m.z*m.z)-19.365,-.38)
    m.save('brakes' if bike else 'wheel',12844 if bike else 11988)
    return shade(start)+thumbnail()


a=hand(False)
b=hand(True)
Path('art/grasp.bin').write_bytes(gzip.compress(bytes(m.result)+a+b,mtime=0))
