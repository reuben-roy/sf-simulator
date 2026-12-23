import * as T from 'three'
import {seeded,ground} from './terrain'
import {fieldPoint} from './fetch'
import {Form,tau} from './workshop'
import type {V} from './geometry'

// A cropped patch of lawn at the dogs' eye level. Each tile has one
// instanced draw. Blades bend with the gusts and flatten under each animal.
export function meadow(){
  const root=new T.Group()
  const shader=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  const grassTime={value:0},red={value:new T.Vector3()},blue={value:new T.Vector3()}
  shader.onBeforeCompile=o=>{
    Object.assign(o.uniforms,{grassTime,red,blue})
    o.vertexShader=`
    uniform vec3 red,blue;
    uniform float grassTime;
    attribute vec4 stem;
    attribute vec3 vary;
    `+o.vertexShader
    o.vertexShader=o.vertexShader.replace('#include <begin_vertex>',`
      float h=clamp(position.y*23.,0.,1.);
      float distanceToEye=distance(cameraPosition,stem.xyz);
      float fade=1.-smoothstep(3.2,6.72,distanceToEye);
      float wind=.004*sin(stem.x*2.49+grassTime*3.87+stem.z*.77)+.006*sin(stem.z*4.17+grassTime*1.173);
      vec2 shift=mat2(vary.x,vary.y,-vary.y,vary.x)*position.xz;
      vec3 nearDog=abs(red.x-stem.x)+abs(red.z-stem.z)<abs(blue.x-stem.x)+abs(blue.z-stem.z)?red:blue;
      vec2 delta=stem.xz-nearDog.xz;
      float track=1.-smoothstep(.09,.302,length(delta*vec2(.884,1.49)));
      float high=position.y*stem.w*(1.-.54*track)*fade;
      vec3 transformed=stem.xyz+vec3(shift.x+(wind+track*delta.x*.113)*h,high-.01*(1.-fade),shift.y+.13*h*track*delta.y);
      vColor.rgb*=vary.z*(1.-track*.34);
    `)
    o.fragmentShader=o.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      normal=normalize(mat3(viewMatrix)*vec3(.058,1.,.073));
    `)
  }
  const rng=seeded(198635)
  const pos:number[]=[],col:number[]=[],index:number[]=[],normal:number[]=[]
  const low=new T.Color(0x505629),wash=new T.Color()
  for(let i=0;i<7;i++){
    const t=i*2.379,s=Math.sin(t),c=Math.cos(t)
    const a=rng()*.025,b=.008+rng()*.021,y=.023+rng()*.026
    const w=.00216+rng()*.0034
    const top=new T.Color([0xafb55f,0x8eab4d,0xdada8b,0x98aa51,0x829343,0x7b8a47,0x97b561][i])
    const j=pos.length/3
    for(const [h,k]of [[0,-1],[0,1],[.63,-.524],[.63,.524],[1,0]]){
      const v=a+b*h*h
      pos.push(v*s+k*w*c,y*h,v*c-k*w*s)
      normal.push(s*.31,.92,c*.31)
      wash.copy(low).lerp(top,h*.917)
      col.push(wash.r,wash.g,wash.b)
    }
    for(const n of [0,1,2,1,3,2,2,3,4])index.push(j+n)
  }
  const blades=new T.BufferGeometry()
  blades.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  blades.setAttribute('color',new T.Float32BufferAttribute(col,3))
  blades.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  blades.setIndex(index)
  const tiles:T.Mesh<T.InstancedBufferGeometry>[]=[]
  const plants=new Form()
  for(let i=-2;i<2;i++)for(let j=-1;j<7;j++){
    const tuft=[],colors=[]
    const [x,z]=fieldPoint((i+.5)*3.16,(j+.5)*3.16)
    for(let n=0;n<3488;n++){
      const u=(i+rng())*3.16,d=(j+rng())*3.16
      const [ax,az]=fieldPoint(u,d)
      const y=ground(ax,az)-.084
      const a=rng()*tau
      const patch=Math.cos(ax*5.43+Math.sin(az*3.226))*Math.sin(az*6.92)+.64*Math.sin(ax*1.72+az*1.22)
      const h=.879+.241*patch+.311*(rng()-.5)
      tuft.push(ax,y,az,h)
      colors.push(Math.cos(a),Math.sin(a),.724+.599*rng()-.122*patch)
      if(n%11===0&&patch>.957){
        const tone=rng()<.18?0xf5c544:0xfff4db
        const center:V=[ax,y+.041*h,az]
        const r=.0038+rng()*.004
        for(let k=0;k<7;k++){
          const v=tau*k/7
          const petal=(len:number,f:number,e:number):V=>[ax+Math.cos(v+f)*len*r,center[1]+r*e,az+Math.sin(v+f)*len*r]
          plants.face(center,petal(.858,.31,.2),petal(1,0,.29),petal(.83,-.31,.1),tone)
        }
        plants.oval(center,[r*.369,r*.281,r*.369],0xe9af23,undefined,false)
      }
    }
    const g=new T.InstancedBufferGeometry()
    for(const [name,b]of Object.entries(blades.attributes))g.setAttribute(name,b)
    g.setIndex(blades.index)
    g.setAttribute('stem',new T.InstancedBufferAttribute(new Float32Array(tuft),4))
    g.setAttribute('vary',new T.InstancedBufferAttribute(new Float32Array(colors),3))
    g.instanceCount=tuft.length/4
    g.boundingSphere=new T.Sphere(new T.Vector3(x,ground(x,z),z),2.476)
    const tile=new T.Mesh(g,shader)
    tile.receiveShadow=true
    root.add(tile);tiles.push(tile)
  }
  const buds=plants.mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'daisies',false)
  root.add(buds)
  function tick(t:number,p:T.Vector3,a:T.Vector3,b:T.Vector3){
    grassTime.value=t
    red.value.copy(a);blue.value.copy(b)
    for(const tile of tiles)tile.visible=tile.geometry.boundingSphere!.center.distanceToSquared(p)<8.4**2
    buds.visible=p.distanceToSquared(a)<26**2
  }
  function dispose(){
    for(const tile of tiles)tile.geometry.dispose()
    blades.dispose();shader.dispose();buds.geometry.dispose();buds.material.dispose()
  }
  return {root,tick,dispose}
}
