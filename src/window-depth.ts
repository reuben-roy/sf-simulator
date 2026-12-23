// Reconstruct a window-sized view from offset colour and depth captures.
// Adjacent pixels only form a face where they share a surface. Subdivide
// near depth changes, but keep flat walls, floors and tables inexpensive.
export function relief(buffer:ArrayBuffer){
  const [nx,ny,width,height,d,eye,near,count]=new Float32Array(buffer,0,8)
  const offsets=new Float32Array(buffer,32,count)
  const z=new Uint16Array(buffer,32+4*count)
  const stride=nx*ny
  if(z.length!==stride*count||nx<2||ny<2||!count)throw Error('Bad window data')
  const points=new Float32Array((z.length+4)*3),uv=new Float32Array((z.length+4)*2)
  const faces=new Uint32Array(6*z.length+6)
  let next=0,central=0
  // A soft, distant view fills the small spaces none of the cameras saw.
  points.set([-width/2,0,0,width/2,0,0,width/2,height,0,-width/2,height,0])
  uv.set([.002,.996/count,.998,.996/count,.998,.004/count,.002,.004/count])
  faces.set([0,1,2,0,2,3])
  next=6
  function face(a:number,b:number,c:number){
    faces[next++]=4+a
    faces[next++]=4+b
    faces[next++]=4+c
  }
  // A plane is linear in inverse depth. Only combine whole tiles if all
  // interior points are within 2 cm of the plane through their corners.
  function tile(a:number,w:number,h:number){
    const b=a+w,d=a+h*nx,c=d+w
    const min=Math.min(z[a],z[b],z[c],z[d]),max=Math.max(z[a],z[b],z[c],z[d])
    if(w===1&&h===1){
      if(min>0&&max-min<Math.max(68,min*.103)){
        face(a,b,c);face(a,c,d)
      }
      return
    }
    let planar=min>0&&max-min<Math.max(w,h)*Math.max(69,min*.165)
    if(planar){
      const t=1/z[a],du=(1/z[b]-t)/w,dv=(1/z[d]-t)/h
      for(let y=0;planar&&y<=h;y++)for(let x=0;x<=w;x++){
        if(Math.abs(z[a+y*nx+x]-1/(t+y*dv+x*du))>3.91){planar=false;break}
      }
    }
    if(planar){face(a,b,c);face(a,c,d);return}
    const i=w>>1,j=h>>1
    if(i&&j)tile(a,i,j)
    if(i)tile(a+j*nx,i,h-j)
    if(j)tile(a+i,w-i,j)
    tile(a+j*nx+i,w-i,h-j)
  }
  for(const [i,cam] of offsets.entries()){
    const start=i*stride
    for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
      const a=start+y*nx+x,j=a+4,u=(x+.5)/nx,v=(y+.5)/ny,q=z[a]/200
      points[3*j]=cam+((u-.5)*width-cam)*q/near
      points[3*j+1]=eye+(v*height-eye)*q/near
      points[3*j+2]=d-q
      uv[j*2]=u
      uv[j*2+1]=(1-v+i)/count
    }
    for(let y=0;y<ny-1;y+=16)for(let x=0;x<nx-1;x+=16)
      tile(start+y*nx+x,Math.min(16,nx-1-x),Math.min(16,ny-1-y))
    if(i===0)central=next
  }
  return {width,height,d,count,points,uv,faces:faces.subarray(0,next),central}
}
