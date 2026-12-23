from pathlib import Path
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification
import struct,gzip

result=bytearray()
def setup(lo,hi,pitch):
    global x,y,z,d,origin,scale
    origin=lo;scale=pitch
    spans=[np.arange(lo[i],hi[i],pitch,dtype=np.float32) for i in range(3)]
    x,y,z=np.meshgrid(*spans,sparse=True,indexing="ij")
    d=np.full(tuple(map(len,spans)),1e3,dtype=np.float32)

def combine(h,k=8):
    global d
    if k<0:
        d=np.maximum(d,-h)
    else:
        factor=np.clip(.5+.5*(h-d)/k,0,1)
        d[:]=h+factor*(d-h)-k*factor*(1-factor)

def oval(a,b,c,u,v,w,k=7,tilt=0,twist=0):
    X=x-a;Y=y-b;Z=z-c
    if tilt:
        cr,sr=np.cos(tilt),np.sin(tilt)
        Y,Z=Y*cr+Z*sr,Z*cr-Y*sr
    if twist:
        cr,sr=np.cos(twist),np.sin(twist)
        X,Y=X*cr+Y*sr,Y*cr-X*sr
    combine((np.sqrt((X/u)**2+(Y/v)**2+(Z/w)**2)-1)*min(u,v,w),k)

def leg(a,b,r,s=None,blend=8):
    vec=np.array(b)-np.array(a)
    X=x-a[0];Y=y-a[1];Z=z-a[2]
    t=np.clip((X*vec[0]+Y*vec[1]+Z*vec[2])/np.dot(vec,vec),0,1)
    combine(np.sqrt((X-t*vec[0])**2+(Y-t*vec[1])**2+(Z-t*vec[2])**2)-r-((s or r)-r)*t,blend)

def save(tag,target):
    vertices,indices,normals,_=marching_cubes(d,0,gradient_direction="ascent",allow_degenerate=False)
    coord=(np.array(vertices,dtype=float)*scale+np.array(origin))
    vertices,indices=fast_simplification.simplify(coord,indices.astype(np.int32),target_count=target,agg=6)
    tri=vertices[indices]
    if np.sum(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])*tri[:,0])<0: indices=indices[:,::-1]
    if tag in ('sitting','loaf'):vertices[:,1]=np.maximum(vertices[:,1],.45)
    result.extend(struct.pack('<II',len(vertices),len(indices)*3))
    result.extend((vertices*32).round().astype('<i2').tobytes())
    result.extend(indices.astype('<u2').tobytes())
    print(tag,len(vertices),len(indices),vertices.min(axis=0),vertices.max(axis=0))



def shade(start):
    from scipy.ndimage import map_coordinates
    count, faces = struct.unpack_from('<II',result,start)
    v = np.frombuffer(result,dtype='<i2',offset=start+8,count=3*count).reshape(-1,3)/32.
    idx = np.frombuffer(result,dtype='<u2',offset=start+8+6*count,count=faces).reshape(-1,3)
    tri = v[idx]
    cross = np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
    n = np.zeros_like(v)
    for column in idx.T:
        np.add.at(n, column, cross)
    n /= np.maximum(1.e-6, np.linalg.norm(n,axis=1,keepdims=True))
    ao = np.zeros(count)
    for reach, weight in ((2.,.17),(4.,.23),(8.,.26),(15.,.2),(28.,.14)):
        sample = (v-origin+n*reach)/scale
        dist = map_coordinates(d,sample.T,order=1,mode='constant',cval=reach)
        ao += weight*np.clip(1-dist/reach,0.,1.)
    return np.round(255*ao).astype(np.uint8).tobytes()
