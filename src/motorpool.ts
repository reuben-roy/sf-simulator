import * as T from 'three'
import {bytes,inflate,photo} from './pack'
import {models,bodies,type Series} from './lineup'
import {districtShader} from './outdoors'
import type {Finishes} from './workshop'

// Read-only, shared streams. A block stores one surface and two triangle
// lists. The far list refers to the same vertices as the near list.
export function parseMotorpool(file:ArrayBuffer){
  let cursor=0
  function range(size:number){
    const start=cursor
    cursor+=(size+3)&~3
    if(cursor>file.byteLength)throw Error('Truncated vehicle library')
    return start
  }
  const cars=new Map<Series,{
    hubs:Float32Array;position:Float32Array;normals:Int8Array;uv:Uint16Array;data:Uint8Array
    near:Uint16Array;far:Uint16Array;windows:number
  }>()
  for(const id of models){
    const [n,count,windows,f]=new Uint32Array(file,range(16),4)
    const hubs=Float32Array.from(new Int16Array(file,range(32),16),x=>x/4000)
    const position=Float32Array.from(new Int16Array(file,range(n*6),n*3),x=>x/4000)
    const normals=new Int8Array(file,range(n*4),n*4)
    const uv=new Uint16Array(file,range(n*4),n*2)
    const data=new Uint8Array(file,range(n*4),n*4)
    const near=new Uint16Array(file,range((count+windows)*2),count+windows)
    const far=new Uint16Array(file,range(f*2),f)
    cars.set(id,{hubs,position,normals,uv,data,near,far,windows})
  }
  if(cursor!==file.byteLength)throw Error('Unexpected vehicle library format')
  return cars
}
let shared:ReturnType<typeof parseMotorpool>|undefined, atlas:T.Texture|undefined
let pending:Promise<void>|undefined
export function loadMotorpool(){
  if(!pending)pending=Promise.all([bytes('motorpool.bin').then(inflate).then(parseMotorpool),photo('motorpool')]).then(([m,t])=>{
    shared=m;atlas=t
    atlas.wrapS=atlas.wrapT=T.ClampToEdgeWrapping
  }).catch(error=>{pending=undefined;console.warn('Using the local fallback cars',error)})
  return pending
}
type State={signals:T.Vector4; dents:T.Vector4; crease:T.Vector4}
const state=():State=>({signals:new T.Vector4(0,0,0,0),dents:new T.Vector4(0,0,0,0),crease:new T.Vector4(0,0,0,0)})
const neutral=state()
const perCar=new WeakMap<T.Group,State>()
const vertexInput=`
attribute vec4 coating;
varying vec4 layer;
varying vec2 surface;
varying vec3 body;
uniform vec4 dents;
uniform vec4 crease;
`
const vertexBody=`
  layer=coating;
  surface=uv;
  body=position;
  float dent=dot(dents,vec4(
    max(0.,position.z)*max(0.,.5+position.x),
    max(0.,position.z)*max(0.,.5-position.x),
    max(0.,-position.z)*max(0.,.5+position.x),
    max(0.,-position.z)*max(0.,.5-position.x)));
  float pinch=crease.w*exp(-dot(position-crease.xyz,position-crease.xyz)*1.7);
  float bent=min(.33,dent*.103*max(abs(position.z)-.73,0.)+pinch);
  transformed.xz-=normalize(position.xz+vec2(.0001))*bent;
  transformed.y+=bent*(.14+.122*sin(29.*position.y+position.x*12.));
`
const fragmentInput=`
uniform sampler2D registration;
uniform sampler2D surfaces;
uniform vec4 signals;
uniform float plateRow;
uniform vec4 dents;
uniform vec4 crease;
varying vec4 layer;
varying vec2 surface;
varying vec3 body;
`
const diffuse=`
  vec4 sampleCoat=texture2D(surfaces,surface);
  float part=floor(layer.x+.5);
  if(part==4.&&body.z>0.)part=5.;
  if(part==4.&&body.y<.49)part=0.;
  float ao=.14+.86*layer.w;
  float enamel=max(smoothstep(.64,.91,sampleCoat.a),float(part==1.)*.88);
  if(part==7.){
    diffuseColor.rgb=texture2D(registration,vec2(surface.x,(7.-plateRow+surface.y)/8.)).rgb;
    ao=1.;
    enamel=0.;
  }else if(part==4.){
    diffuseColor.rgb=vec3(.371,.009,.013)*(.64+.38*sampleCoat.r);
  }else if(part==3.||part==6.){
    diffuseColor.rgb=vec3(.52,.57,.59)*(.61+.4*sampleCoat.g);
  }else if(part==5.){
    diffuseColor.rgb=mix(sampleCoat.rgb,vec3(.78,.207,.024),.71);
  }else{
    vec3 dyed=diffuseColor.rgb*clamp(sampleCoat.rgb*1.46,.064,1.16);
    diffuseColor.rgb=mix(sampleCoat.rgb,dyed,enamel);
  }
  diffuseColor.rgb*=ao;
`
const shade=`
  vec3 R=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
  float rim=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
  float altitude=max(0.,R.y);
  float rangeToCar=length(vViewPosition);
  float metal=layer.z;
  float gloss=clamp(1.-layer.y*.86+dampness*.061,0.,1.);
  float lod=clamp(.04*rangeToCar+2.54*layer.y,0.,5.);
  vec3 reflection=cityReflection(R,lod);
  float sun=max(0.,dot(R,sunVector));
  vec3 shine=sunWarmth*(pow(sun,160.)*.22+pow(sun,725.)*2.31)*(1.-raining*.8);
  #ifdef AUTO_GLASS
    float window=1.-step(3.,part);
    vec3 hue=mix(vec3(.82,.87,.94),vec3(.45,.58,.69),window);
    outgoingLight=(vec3(.018,.024,.03)+reflection*hue*(.31+rim*.67+.29*altitude))*ao+shine*.84;
    diffuseColor.a=clamp(.183+.30*window+.48*rim+.03*darkness,.12,.97);
  #else
    float sheen=mix(.014,.054,enamel)+.116*altitude+.37*rim;
    vec3 glaze=mix(vec3(1.),diffuseColor.rgb,.18);
    outgoingLight*=1.-metal*.51;
    outgoingLight+=ao*gloss*(reflection*glaze*sheen+shine*gloss+metal*reflection*.57);
    if(part==4.){
      float lensBand=pow(.5+.5*cos(body.y*258.),2.);
      float hot=signals.x*(.65+.41*lensBand);
      outgoingLight+=vec3(1.,.012,.003)*(.086+darkness*.42+hot);
      outgoingLight+=vec3(.16,.04,.006)*hot*hot;
    }else if(part==3.){
      outgoingLight+=vec3(.78,.84,.96)*(.16+darkness*2.55);
    }else if(part==5.){
      outgoingLight+=vec3(1.,.343,.012)*step(.5,body.x>0.?signals.z:signals.w)*.93;
    }else if(part==6.){
      outgoingLight+=vec3(1.,.94,.78)*signals.y*1.69;
    }
    float crumple=crease.w*exp(-dot(body-crease.xyz,body-crease.xyz));
    if(crumple>.01){
      float rub=fract(sin(dot(floor(body*vec3(48.,112.,51.)),vec3(143.,19.,7.)))*761.2);
      float damage=crumple*max(0.,sin(body.y*181.+body.z*8.+rub)+.34);
      outgoingLight=mix(outgoingLight,vec3(.16,.155,.14),clamp(damage*2.6,0.,.7));
    }
  #endif
  #include <opaque_fragment>
`

export function pool(palette:Finishes){
  const staticPaint=new Map<string,T.MeshLambertMaterial>()
  const trash=new Set<T.BufferGeometry>()
  const elements=new Map<string,{name:string;g:T.BufferGeometry;wheel:number;hub?:Float32Array}[]>()
  const separate=new WeakMap<T.Group,T.Material[]>()
  const layer=new WeakMap<Float32Array,Record<string,T.BufferAttribute>>()
  function material(tint:number,row:number,glass:boolean,motion:State,wheel=false){
    const key=glass?'glass':wheel?'wheels':tint+'/'+row
    if(wheel)motion=neutral
    const same=motion===neutral&&staticPaint.get(key)
    if(same)return same
    // The cabin and shell share edges. Rendering the back of an interior
    // trim panel can otherwise cover the paint below the rear window.
    const m=new T.MeshLambertMaterial({color:tint,side:glass?T.DoubleSide:T.FrontSide,transparent:glass,depthWrite:!glass,forceSinglePass:true})
    m.customProgramCacheKey=()=>glass?'fleet-glass':'fleet-shell'
    m.onBeforeCompile=s=>{
      districtShader(s,palette.air)
      Object.assign(s.uniforms,{
        registration:{value:palette.decal},surfaces:{value:atlas},signals:{value:motion.signals},
        dents:{value:motion.dents},crease:{value:motion.crease},plateRow:{value:row}
      })
      s.vertexShader=vertexInput+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vertexBody)
      s.fragmentShader=(glass?'#define AUTO_GLASS\n':'')+fragmentInput+s.fragmentShader.replace('#include <map_fragment>',diffuse).replace('#include <opaque_fragment>',shade)
    }
    if(motion===neutral)staticPaint.set(key,m)
    return m
  }
  function pieces(model:Series,detail:boolean,rolling:boolean){
    const key=[model,detail,rolling].join('/')
    const cached=elements.get(key)
    if(cached)return cached
    const car=shared!.get(model)!
    const {position,normals,data,uv,hubs}=car
    const index=detail?car.near:car.far
    const gears=Array.from({length:6},()=>[] as number[])
    for(let i=0;i<index.length;i+=3){
      const v=index[i]
      const wheel=rolling?data[v*4]>>4:0
      const slot=i>=index.length-car.windows?5:wheel
      gears[slot].push(v,index[i+1],index[i+2])
    }
    const make=(list:number[],wheel:number)=>{
      const g=new T.BufferGeometry()
      const isWheel=wheel>0&&wheel<5
      const hub=isWheel?hubs.subarray((wheel-1)*4,wheel*4):undefined
      if(!hub){
        let attrs=layer.get(position)
        if(!attrs){
          const normal=new Int8Array(position.length)
          const coat=new Float32Array(data.length)
          for(let j=0;j<data.length;j+=4){
            for(let k=0;k<3;k++)normal[j/4*3+k]=normals[j+k]
            coat[j]=data[j]&15
            for(let k=1;k<4;k++)coat[j+k]=data[j+k]/255
          }
          attrs={position:new T.BufferAttribute(position,3),normal:new T.BufferAttribute(normal,3,true),
            uv:new T.BufferAttribute(uv,2,true),coating:new T.BufferAttribute(coat,4)}
          layer.set(position,attrs)
        }
        for(const [k,a]of Object.entries(attrs))g.setAttribute(k,a)
        g.setIndex(list)
      }else{
        const unique=[...new Set(list)]
        const map=new Map(unique.map((v,i)=>[v,i]))
        const p=[],n=[],c=[],u=[]
        for(const v of unique){
          for(let k=0;k<3;k++){p.push(position[3*v+k]-hub[k]);n.push(normals[4*v+k])}
          u.push(uv[v*2],uv[v*2+1])
          c.push(data[4*v]&15,data[4*v+1]/255,data[4*v+2]/255,data[4*v+3]/255)
        }
        g.setAttribute('position',new T.Float32BufferAttribute(p,3))
        g.setAttribute('normal',new T.Int8BufferAttribute(n,3,true))
        g.setAttribute('uv',new T.Uint16BufferAttribute(u,2,true))
        g.setAttribute('coating',new T.Float32BufferAttribute(c,4))
        g.setIndex(list.map(i=>map.get(i)!))
      }
      g.computeBoundingSphere()
      trash.add(g)
      return {g,name:wheel===0?'coachwork':wheel===5?'windows':wheel<3?'steer':'wheel',wheel,hub}
    }
    const result=gears.map((list,i)=>list.length?make(list,i):undefined).filter(v=>!!v)
    elements.set(key,result)
    return result
  }
  function make(model:Series,tint:number,detail:boolean,rolling:boolean,plate:number){
    if(!shared||!atlas)return
    const root=new T.Group()
    root.name=model
    const status=rolling?state():neutral
    const owned:T.Material[]=[]
    if(rolling){perCar.set(root,status);separate.set(root,owned)}
    for(const q of pieces(model,detail,rolling)){
      const glass=q.wheel===5
      const paint=material(q.hub?0xeeeeee:tint,plate,glass,status,!!q.hub)
      if(rolling&&!q.hub)owned.push(paint)
      const mesh=new T.Mesh(q.g,paint)
      mesh.name=q.name
      mesh.castShadow=!glass
      mesh.receiveShadow=true
      if(q.hub){
        const [x,y,z,r]=q.hub
        mesh.position.set(x,y,z)
        mesh.userData={r,y,wheel:q.wheel-1}
      }
      root.add(mesh)
    }
    return root
  }
  function release(g:T.Group){
    for(const m of separate.get(g)??[])m.dispose()
    separate.delete(g);perCar.delete(g)
  }
  function destroy(){
    for(const g of trash)g.dispose()
    for(const m of staticPaint.values())m.dispose()
    staticPaint.clear();elements.clear();trash.clear()
  }
  return {make,release,destroy}
}

export function moveWheels(group:T.Group,steer:number,spin:number,brake:boolean,reverse:boolean,t:number){
  const m=perCar.get(group)
  if(!m)return false
  const id=group.name as Series
  const car=bodies[id]
  const blink=t%.8<.398
  m.signals.set(+brake,+reverse,+(blink&&steer>.128),+(blink&&steer<-.128))
  const length=car.front-car.rear
  const tangent=Math.tan(steer)
  for(const child of group.children){
    const {wheel,r}=child.userData
    if(wheel===undefined)continue
    const turn=wheel<2?Math.atan(tangent/(1-tangent*child.position.x/length)):0
    child.rotation.set(spin/r,turn,0,'YXZ')
  }
  return true
}


export function roadMotion(root:T.Group,state?:import('./handling').CarState){
  const m=perCar.get(root)
  if(state){
    const {spring,impact,dents}=state
    if(m){
      m.dents.fromArray(dents)
      m.crease.set(impact.local[0],.681,impact.local[1],impact.strength*.346)
    }
    for(const child of root.children){
      const {wheel,y,r}=child.userData
      if(wheel===undefined)continue
      const w=spring.wheels[wheel]
      child.position.y=y+w.travel
      child.rotation.set(w.roll/r,w.angle,0,'YXZ')
    }
  }else{
    for(const child of root.children)if(child.userData.wheel!==undefined)child.position.y=child.userData.y
  }
}

export function struckCar(root:T.Group,m:import('./clearance').CollisionResponse,t:number){
  const state=perCar.get(root)
  if(!state||!m.local)return
  const strength=m.energy??0
  const [x,z]=m.local
  state.crease.set(x,.65,z,strength*.347)
  const side=Math.min(1,Math.max(0,x*.84+.5)),f=z>0?strength:0,b=z<0?strength:0
  state.dents.set(f*side,f*(1-side),b*side,b*(1-side))
  const flash=Number(t%.78<.383)
  state.signals.set(.68,0,flash,flash)
}
