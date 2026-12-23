import * as T from 'three'
import type {V} from './geometry'
import {texture} from './geometry'
import {districtShader,type Outdoors} from './outdoors'

export type Finish = number | readonly [colour:number,reflectivity:number]
export const trim:Finish=[0x17191b,.16], steel:Finish=[0x929599,.87],chrome:Finish=[0xa3adb2,1],rubber:Finish=[0x1d1d20,.025]
export const leather:Finish=[0x26292e,-.13]
export const marker:Finish=[0xf4ab36,2.22], stop:Finish=[0xe11516,2.64], bulb:Finish=[0xfef4e3,2.84]
export const add=(a:V,b:V):V=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const between=(a:V,b:V,k:number):V=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]
export const tau=Math.PI*2
const tints=new Map<number,T.Color>()
const cubic=new T.Vector3()
const cube=new T.BoxGeometry()
const round=new T.SphereGeometry(1,14,9)
const small=new T.SphereGeometry(1,8,5)

// A grid shares vertices and normals within a curved panel. Separate panels
// keep their creases. Everything with the same material is sent in one draw.
export class Form {
  private pos:number[]=[]
  private rgb:number[]=[]
  private uv:number[]=[]
  private finish:number[]=[]
  private index:number[]=[]
  private norms:number[]=[]
  private add(p:V, f:Finish,u:number,v:number,normal?:V) {
    const n=typeof f==='number'?f:f[0]
    if(!tints.has(n)) tints.set(n,new T.Color(n))
    const c=tints.get(n)!
    this.pos.push(...p)
    this.rgb.push(c.r,c.g,c.b)
    this.uv.push(u,v)
    this.finish.push(typeof f==='number'?.033:f[1])
    this.norms.push(...(normal??[0,0,0]))
  }
  grid(n:number,m:number,sample:(u:number,v:number)=>V,f:Finish,uv?:(u:number,v:number)=>[number,number]){
    const base=this.pos.length/3
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const u=i/n,v=j/m
      const [s,t]=uv?uv(u,v):[u,v]
      this.add(sample(u,v),f,s,t)
      if(i&&j){
        const d=base+j*(n+1)+i
        this.index.push(d-n-2,d-n-1,d,d-n-2,d,d-1)
      }
    }
    return this
  }
  face(a:V,b:V,c:V,d:V,f:Finish){
    return this.grid(1,1,(u,v)=>v?(u?c:d):(u?b:a),f)
  }
  private geometry(g:T.BufferGeometry,center:V,size:V,f:Finish,euler?:V) {
    const a=g.getAttribute('position'),b=g.getAttribute('normal'),uv=g.getAttribute('uv')
    const offset=this.pos.length/3
    const rotation=euler?new T.Euler(...euler,'YXZ'):undefined
    for(let i=0;i<a.count;i++){
      cubic.set(b.getX(i)/size[0],b.getY(i)/size[1],b.getZ(i)/size[2]).normalize()
      if(rotation)cubic.applyEuler(rotation)
      const normal=cubic.toArray() as V
      cubic.set(a.getX(i)*size[0],a.getY(i)*size[1],a.getZ(i)*size[2])
      if(rotation)cubic.applyEuler(rotation)
      this.add([center[0]+cubic.x,center[1]+cubic.y,center[2]+cubic.z],f,uv.getX(i),uv.getY(i),normal)
    }
    const indices=g.index!
    for(let i=0;i<indices.count;i++)this.index.push(offset+indices.getX(i))
    return this
  }
  box(center:V,size:V,f:Finish,euler?:V){return this.geometry(cube,center,size,f,euler)}
  oval(center:V,radii:V,f:Finish,euler?:V,fine=true){return this.geometry(fine?round:small,center,radii,f,euler)}
  path(points:V[],radius:number,f:Finish,steps=6,end=radius) {
    const tangent=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3()
    const base=this.pos.length/3
    const m=points.length-1
    for(let i=0;i<=m;i++){
      const p=points[i],a=points[i===0?0:i-1],b=points[i===m?m:i+1]
      tangent.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
      if(i===0)up.set(0,Math.abs(tangent.y)>.85?0:1,Math.abs(tangent.y)>.85?1:0)
      side.crossVectors(tangent,up).normalize()
      up.crossVectors(side,tangent).normalize()
      const r=radius+(end-radius)*i/m
      for(let j=0;j<steps;j++){
        let angle=tau*j/steps
        const ca=Math.cos(angle),sa=Math.sin(angle)
        const nx=side.x*ca+up.x*sa,ny=side.y*ca+up.y*sa,nz=side.z*ca+up.z*sa
        this.add([p[0]+nx*r,p[1]+ny*r,p[2]+nz*r],f,j/steps,i/m,[nx,ny,nz])
        if(i){
          const start=base+(i-1)*steps
          const k=start+j,l=start+(j+1)%steps
          this.index.push(k,l,l+steps,k,l+steps,k+steps)
        }
      }
    }
    return this
  }
  rod(a:V,b:V,r:number,f:Finish,steps=7,end=r) {return this.path([a,b],r,f,steps,end)}
  line(n:number,at:(t:number)=>V,r:number,f:Finish,sides=5){
    return this.path(Array.from({length:n+1},(_,i)=>at(i/n)),r,f,sides)
  }
  mesh(material:T.Material,name='',shadows=true) {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
    g.setAttribute('finish',new T.Float32BufferAttribute(this.finish,1))
    g.setIndex(this.index)
    g.computeVertexNormals()
    const normals=g.getAttribute('normal') as T.BufferAttribute
    for(let i=0;i<normals.count;i++){
      const j=i*3
      if(this.norms[j]||this.norms[j+1]||this.norms[j+2])normals.setXYZ(i,this.norms[j],this.norms[j+1],this.norms[j+2])
    }
    const mesh=new T.Mesh(g,material)
    mesh.castShadow=shadows
    mesh.receiveShadow=true
    mesh.name=name
    return mesh
  }
}

function plates() {
  return texture(ctx=>{
    for(let i=0;i<8;i++){
      ctx.save()
      ctx.translate(0,128*i)
      ctx.fillStyle='#15191d'
      ctx.fillRect(0,0,256,128)
      ctx.fillStyle='#e3e4db'
      ctx.fillRect(7,6,242,116)
      ctx.fillStyle='#a32932'
      ctx.textAlign='center'
      ctx.font='bold italic 29px Georgia'
      ctx.fillText('California',128,35)
      ctx.font='bold 61px monospace'
      ctx.fillStyle='#152947'
      ctx.fillText(['8RSX214','6MAP127','9YEU802','7ETW249','5SAN801','9LMN841','4WKT530','8JLC002'][i],128,94,207)
      ctx.fillStyle='#204ca5'
      ctx.fillRect(16,15,28,16)
      ctx.fillStyle='#f3ba34'
      ctx.fillRect(212,15,28,16)
      ctx.fillStyle='#62666b'
      for(const x of [49,207])for(const y of [13,114]){ctx.beginPath();ctx.arc(x,y,3,0,tau);ctx.fill()}
      ctx.restore()
    }
  },256,1024)
}
export function finishes(air:Outdoors,nailArt?:()=>string|undefined) {
  const decal=plates()
  const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const glass=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true})
  for(const m of [paint,glass]){
    const window=m===glass
    m.customProgramCacheKey=()=>window?'crystal':'coach'
    m.onBeforeCompile=s=>{
      districtShader(s,air)
      s.uniforms.decal={value:decal}
      s.uniforms.wood={value:air.wood}
      s.vertexShader='attribute float finish; varying vec3 stock; varying float polish; varying vec2 badge;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        polish=finish;badge=uv;stock=position;
      `)
      s.fragmentShader='uniform sampler2D decal,wood; varying vec3 stock; varying float polish; varying vec2 badge;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 V=normalize(districtPosition-cameraPosition);
        vec3 N=inverseTransformDirection(normal,viewMatrix);
        float slope=1.-clamp(abs(dot(V,N)),0.,1.);
        vec3 ray=reflect(V,N);
        float edge=pow(slope,3.);
        float d=length(districtPosition-cameraPosition);
        float sunPoint=max(0.,dot(ray,sunVector));
        float glare=pow(sunPoint,175.)*.29+pow(sunPoint,780.)*2.45;
        ${window?`
          vec3 mirrored=cityReflection(ray,.5+d*.043);
          float sky=smoothstep(-.3,.35,ray.y);
          vec3 smoke=mix(vec3(.53,.65,.71),vec3(.73,.81,.92),sky);
          outgoingLight=diffuseColor.rgb*(.12-.07*darkness)+mirrored*smoke*(.076+.54*edge+.128*sky)+sunWarmth*glare*.81;
          diffuseColor.a=min(.962,.217+.53*edge+polish*.405);
        `:`
          if(polish>2.99){
            vec3 plate=texture2D(decal,badge).rgb;
            outgoingLight=plate*(outgoingLight*.62+.24);
          }else{
            bool lamp=polish>1.99;
            float gloss=lamp?.55:polish<-1.?.245:min(1.,abs(polish));
            float lod=clamp(.48+4.*(1.-gloss)+.04*d,0.,5.);
            vec3 reflected=cityReflection(ray,lod);
            float metal=smoothstep(.8,1.,gloss);
            vec3 mixLight=mix(reflected,reflected*diffuseColor.rgb*2.,.22);
            outgoingLight*=1.-metal*.72;
            outgoingLight+=mixLight*gloss*(.045+.46*edge+.18*max(ray.y,0.)+.72*metal);
            outgoingLight+=sunWarmth*glare*gloss*gloss*(1.-raining*.79);
            if(polish<-1.){
              vec2 uv=vec2(stock.z*.7+stock.x*1.9,stock.y*2.1+stock.x*.387);
              float grain=texture2D(wood,uv).g;
              outgoingLight*=vec3(.60+grain*1.65,.55+grain*1.62,.51+grain*1.51);
            }else if(polish<0.){
              float grain=fract(dot(fract(districtPosition*475.),vec3(.704,.527,.63)));
              outgoingLight*=.83+.34*grain;
            }
            if(lamp)outgoingLight+=diffuseColor.rgb*(polish-2.)*(.58+darkness*2.1);
          }
        `}
        #include <opaque_fragment>`)
    }
  }
  return {air,paint,glass,decal,nailArt,darkness:air.uniforms.darkness,dispose:()=>{paint.dispose();glass.dispose();decal.dispose()}}
}
export type Finishes=ReturnType<typeof finishes>
