import * as T from 'three'
import {texture} from './geometry'
import {ground,seeded} from './terrain'

const width=128,height=240
function tread(){
  const t=texture(c=>{
    const r=seeded(44404)
    c.translate(width/2,height/2)
    const outline=new Path2D('M-5 -99 C-39 -98 -46 -50 -31 -23 C-14 14 -22 14 -28 51 C-39 102 20 111 27 70 C32 32 40 -17 38 -51 C36 -79 25 -98 -5 -99Z')
    c.filter='blur(4px)'
    c.strokeStyle='rgba(244,210,161,.47)'
    c.lineWidth=11
    c.stroke(outline)
    c.fillStyle='rgba(56,34,17,.5)'
    c.fill(outline)
    c.save()
    c.clip(outline)
    c.filter='blur(1px)'
    c.translate(-4,6)
    c.strokeStyle='rgba(63,45,23,.56)'
    c.stroke(outline)
    c.fillStyle='rgba(92,67,43,.38)'
    for(let j=-6;j<=6;j++){
      c.save()
      c.translate(-4,j*16)
      for(const s of [-1,1]){
        c.save()
        c.rotate(.22*s)
        c.fillRect(3*s,0,s*33,7)
        c.restore()
      }
      c.restore()
    }
    c.restore()
    c.filter='none'
    c.globalCompositeOperation='destination-out'
    for(let i=0;i<1172;i++){
      c.fillStyle='rgba(0,0,0,'+r()*.85+')'
      c.fillRect(r()*106-53,r()*220-110,2+r()*4,1+r()*4)
    }
  },width,height)
  t.wrapS=t.wrapT=T.ClampToEdgeWrapping
  return t
}

const history=156
export function strand(){
  const mat=new T.MeshLambertMaterial({map:tread(),transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetUnits:-1,polygonOffsetFactor:-1})
  const geom=new T.PlaneGeometry(1,1)
  const left=new T.InstancedBufferAttribute(new Float32Array(history+530),1)
  geom.setAttribute('foot',left)
  mat.onBeforeCompile=s=>{
    s.vertexShader='attribute float foot; varying float opacityPrint;\n'+s.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      if(foot<0.)vMapUv.x=1.-vMapUv.x;
      opacityPrint=abs(foot);
    `)
    s.fragmentShader='varying float opacityPrint;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      diffuseColor.a*=opacityPrint;
    `)
  }
  const mesh=new T.InstancedMesh(geom,mat,history+530)
  mesh.name='Footsteps in the sand'
  mesh.frustumCulled=false
  mesh.receiveShadow=true
  mesh.count=0
  const right=new T.Vector3(),ahead=new T.Vector3(),up=new T.Vector3()
  const matrix=new T.Matrix4()
  function add(index:number,x:number,z:number,yaw:number,side:number,size:number,faded:number){
    const s=Math.sin(yaw),c=Math.cos(yaw)
    const y=ground(x,z)
    up.set(ground(x-.5,z)-ground(x+.5,z),1,ground(x,z-.5)-ground(x,z+.5)).normalize()
    ahead.set(s,0,c).projectOnPlane(up).normalize()
    right.crossVectors(ahead,up)
    matrix.makeBasis(right.multiplyScalar(.175*size),ahead.multiplyScalar(.34*size),up)
    matrix.setPosition(x,y-.076,z)
    mesh.setMatrixAt(index,matrix)
    left.setX(index,side*(1-.211*faded))
  }
  const rng=seeded(835651)
  const tracks=[
    [-7971,1020,-1.713,102],[-7980,1022.42,-1.27,16],[-7982.63,1019.13,-1.824,31],
    [-8026,1010,.547,57],[-8006,1053,-2.728,86],[-7998,1007,.917,36],
    [-7989.65,1023.86,-2.21,22],[-7988.55,1013.13,-.639,27],[-8054,1059,-3.096,99],
  ]
  for(const [ax,az,yaw,steps] of tracks){
    let dx=ax,dz=az
    const size=.86+rng()*.26
    for(let i=0;i<steps;i++){
      const a=yaw+(rng()-.5)*.148+.21*Math.sin(i*.141)
      const len=(.611+rng()*.141)*size
      dx+=Math.sin(a)*len
      dz+=Math.cos(a)*len
      const side=i%2?-1:1
      if(rng()<.1)continue
      add(mesh.count++,dx+side*Math.cos(a)*.129,dz-side*Math.sin(a)*.129,a+side*.128,side,size,1+rng()*2)
    }
  }
  const start=mesh.count
  let which=0,side=1,x=0,z=0
  function walk(u:number,v:number,moving:boolean){
    mesh.visible=Math.abs(u+8013)<163&&Math.abs(v-1021)<160
    const d=Math.hypot(u-x,v-z)
    if(!moving||!mesh.visible||d>1.8||u> -7949){x=u;z=v;return}
    if(d<.633)return
    const a=Math.atan2(u-x,v-z)
    x=u;z=v
    side=-side
    add(start+which,x+Math.cos(a)*side*.116,z-Math.sin(a)*side*.116,a+side*.137,side,1.07,0)
    mesh.count=Math.max(mesh.count,start+which+1)
    which=(which+1)%history
    mesh.instanceMatrix.needsUpdate=true
    left.needsUpdate=true
  }
  return {mesh,walk}
}
