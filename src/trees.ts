import type { Material,WebGLProgramParametersWithUniforms } from 'three'
import type { Outdoors } from './outdoors'
import { DoubleSide, MeshLambertMaterial, type Mesh } from 'three'
import { Batch, texture, type V } from './geometry'
import { ground, nearAsphalt, seeded, type Road } from './terrain'

type Random = () => number
const tau = Math.PI * 2
const sprays = new WeakMap<Batch, Batch>()
let leaves: MeshLambertMaterial | undefined

// A shared cutout atlas, with two variations per species. The curved leaf
// sprays sit on branches in world space, so their silhouettes change on a walk.
function leafAtlas() {
  return texture(
    (c) => {
      const rng = seeded(773011)
      const ink = ['#899491', '#a4adaa', '#c9cebb', '#dde1ca', '#ffffe3']
      for (let row = 0; row < 2; row++) {
        for (let style = 0; style < 4; style++) {
          c.save()
          c.translate(style * 256, row * 256)
          c.beginPath()
          c.rect(2, 2, 252, 252)
          c.clip()
          if (style === 3) {
            // Paired narrow leaflets with a visible spine on the palm frond.
            c.strokeStyle = '#dbdeba'
            c.lineWidth = 3
            c.beginPath()
            c.moveTo(128, 254)
            c.lineTo(128, 4)
            c.stroke()
            for (let i = 0; i < 31; i++)
              for (const s of [-1, 1]) {
                const y = 250 - i * 7.6
                if (rng() < 0.052) continue
                const span =
                  s * (12 + Math.sin(i * 0.1) * 106) * (0.78 + rng() * 0.24)
                c.fillStyle = ink[1 + Math.floor(rng() * 4)]
                c.beginPath()
                c.moveTo(128, y)
                c.quadraticCurveTo(
                  128 + span * 0.45,
                  y - 9,
                  128 + span,
                  y - 39 - rng() * 17,
                )
                c.lineTo(128 + span * 0.44, y - 28)
                c.lineTo(128, y - 12)
                c.fill()
              }
          } else {
            for (let i = 0; i < 25; i++) {
              const a = i * 2.399,
                d = Math.sqrt(rng()) * 92
              const cx = 126 + Math.cos(a) * d,
                cy = 126 + Math.sin(a) * d
              c.strokeStyle = '#8c9381'
              c.lineWidth = 1.8
              c.beginPath()
              c.moveTo(125, 182)
              c.lineTo(cx, cy)
              c.stroke()
              for (let j = 0; j < 33; j++) {
                const t = rng() * tau,
                  rad = Math.sqrt(rng()) * 41
                const x = cx + Math.cos(t) * rad,
                  y = cy + Math.sin(t) * rad
                const shade = Math.max(
                  0,
                  Math.min(4, Math.floor((200 - y) * 0.011 + rng() * 3)),
                )
                c.fillStyle = ink[shade]
                c.beginPath()
                c.ellipse(
                  x,
                  y,
                  5 + rng() * 8,
                  style === 1 ? 2.7 : style === 2 ? 3.9 : 5.1,
                  style === 1
                    ? 1.53 + (rng() - 0.5) * 1.5
                    : style === 2
                      ? (rng() - 0.5) * 0.95
                      : t,
                  0,
                  tau,
                )
                c.fill()
              }
            }
          }
          c.restore()
        }
      }
    },
    1024,
    512,
  )
}

export function leafMesh(owner: Batch): Mesh | null {
  const b = sprays.get(owner)
  if (!b || typeof document === 'undefined') return null
  sprays.delete(owner)
  leaves ??= new MeshLambertMaterial({
    map: leafAtlas(),
    vertexColors: true,
    side: DoubleSide,
    alphaTest: 0.39,
  })
  return b.mesh(leaves)
}

function foliage(owner: Batch) {
  let b = sprays.get(owner)
  if (!b) {
    b = new Batch()
    sprays.set(owner, b)
  }
  return b
}

function offset(p: V, angle: number, length: number, rise: number): V {
  return [
    p[0] + Math.cos(angle) * length,
    p[1] + rise,
    p[2] + Math.sin(angle) * length,
  ]
}

function grate(
  m: Batch,
  x: number,
  z: number,
  road: Pick<Road, 'dx' | 'dz'>,
  r: Random,
) {
  const { dx, dz } = road
  const corner = (a: number, b: number, y: number): V => {
    const px = x + a * dx - b * dz,
      pz = z + a * dz + b * dx
    return [px, ground(px, pz) + y, pz]
  }
  const strip = (
    a: number,
    b: number,
    w: number,
    d: number,
    h: number,
    color: number,
  ) => {
    m.quad(
      corner(a, b, h),
      corner(a + w, b, h),
      corner(a + w, b + d, h),
      corner(a, b + d, h),
      color,
    )
  }
  strip(-0.59, -0.5, 1.18, 1, 0.204, 0x483f34)
  for (const i of [-1, 1]) {
    strip(i * 0.57 - 0.025, -0.52, 0.05, 1.04, 0.21, 0x716e63)
    strip(-0.59, i * 0.49 - 0.025, 1.18, 0.05, 0.211, 0x716e63)
  }
  if (r() < 0.66) {
    for (let i = -8; i <= 8; i++) {
      const a = i * 0.062
      const gap = Math.abs(i) < 4 ? 0.215 : 0
      strip(a, -0.47, 0.039, 0.47 - gap, 0.209, 0x5e6461)
      strip(a, gap, 0.039, 0.47 - gap, 0.209, 0x5e6461)
    }
  } else {
    for (let i = 0; i < 8; i++) {
      const plant = corner(
        r() * 0.9 - 0.45,
        (i % 2 ? 1 : -1) * (0.26 + r() * 0.14),
        0.205,
      )
      for (let j = 0; j < 7; j++) {
        const a = r() * tau
        m.tri(
          offset(plant, a + 1.57, 0.037, 0),
          offset(plant, a - 1.57, 0.037, 0),
          offset(plant, a, 0.105, 0.07 + r() * 0.19),
          j % 2 ? 0x758a5e : 0x9cac64,
        )
      }
    }
  }
}

const branches = new WeakMap<Batch, Batch>()
const trunks = new WeakMap<Batch, Batch>()
const forestMaterials=new WeakMap<Material,{leaves:MeshLambertMaterial;bark:MeshLambertMaterial}>()
// Cut a soft corridor through foreground branches when a chase camera
// swings into the canopy. The original geometry still casts its shadow.
export function clearCanopy(shader:WebGLProgramParametersWithUniforms,air:Outdoors){
  shader.uniforms.chaseSubject=air.uniforms.chaseSubject
  shader.fragmentShader='uniform vec4 chaseSubject;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`
    #include <alphatest_fragment>
    if(chaseSubject.w>.0&&vViewPosition.z<13.){
      vec3 target=-(viewMatrix*vec4(chaseSubject.xyz,1.)).xyz;
      float along=dot(vViewPosition,target)/max(.1,dot(target,target));
      float radius=chaseSubject.w*mix(.94,1.33,clamp(along,0.,1.));
      float offset=length(vViewPosition-clamp(along,0.,.86)*target);
      float alpha=smoothstep(.83*radius,radius,offset);
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if(grain>alpha&&along<.965)discard;
    }
  `)
}
export function prepareForest(owner:Material,air:Outdoors) {
  const leaves=new MeshLambertMaterial({map:air.canopy,vertexColors:true,side:DoubleSide,alphaTest:.26})
  leaves.onBeforeCompile=shader=>{
    clearCanopy(shader,air)
    shader.uniforms.clock=air.uniforms.oceanTime
    shader.vertexShader='uniform float clock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float gust=sin(position.x*.38+position.z*.17+clock*.89)*.019;
      transformed.x+=gust+sin(position.x*1.44+clock*1.86)*.008;
      transformed.z+=gust*.9;
    `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      normal=normalize(mat3(viewMatrix)*vec3(.12,1.,.17)+normal*.3);
      diffuseColor.rgb*=1.39;
    `)
  }
  const bark=new MeshLambertMaterial({map:air.bark,vertexColors:true,side:DoubleSide})
  bark.onBeforeCompile=shader=>{
    clearCanopy(shader,air)
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      diffuseColor.rgb*=1.82;
    `)
  }
  forestMaterials.set(owner,{leaves,bark})
}

export function forest(owner:Batch,paint:Material) {
  const parts:Mesh[]=[]
  const materials=forestMaterials.get(paint)
  if(!materials)return parts
  const crown=branches.get(owner),limbs=trunks.get(owner)
  if(crown)parts.push(crown.mesh(materials.leaves))
  if(limbs)parts.push(limbs.mesh(materials.bark))
  const palms=leafMesh(owner)
  if(palms)parts.push(palms)
  return parts
}

function limb(m:Batch,from:V,to:V,low:number,high:number,steps:number,tone:number,angle=0) {
  const dx=to[0]-from[0],dy=to[1]-from[1],dz=to[2]-from[2]
  const length=Math.hypot(dx,dy,dz)
  const ax=Math.atan2(dx,dz),cx=Math.cos(ax),sx=Math.sin(ax)
  const slope=dy/length,sag=Math.hypot(dx,dz)/length
  const edge=(p:V,i:number,r:number):V=>{
    const u=i/steps*tau
    r*=1+.08*Math.cos(5*u+angle)+.055*Math.sin(3*u)
    const a=Math.cos(u)*r,b=Math.sin(u)*r
    return [p[0]+a*cx-b*sx*slope,p[1]+b*sag,p[2]-a*sx-b*cx*slope]
  }
  const n=Math.max(1,Math.round((low+high)*2.75))
  for(let i=0;i<steps;i++){
    m.quad(edge(from,i,low),edge(from,i+1,low),edge(to,i+1,high),edge(to,i,high),tone,n/steps,length*.55,angle,i*n/steps)
  }
}

function spread(b:Batch,base:V,index:number,heading:number,width:number,height:number,bias:number,colour:number,lean:number) {
  const center=[.505,.37,.31,.522,.463,.513][index]
  const bottom=[.98,.98,.99,.872,.985,.905][index]
  const x0=(index%3+.005)/3,x1=x0+.99/3
  const y1=(Math.floor(index/3)+bottom)/2,y0=(Math.floor(index/3)+.003)/2
  const point=(x:number,f:number)=>{
    const p=offset(base,heading,(x-center)*width,f*height)
    return offset(p,heading+1.57,f*lean+bias*(.5-Math.abs(.5-x)),0)
  }
  const left=point(0,0),right=point(1,0),top=point(1,1),other=point(0,1)
  b.put(left,colour,x0,y1)
  b.put(right,colour,x1,y1)
  b.put(top,colour,x1,y0)
  b.put(top,colour,x1,y0)
  b.put(other,colour,x0,y0)
  b.put(left,colour,x0,y1)
}

export function tree(m:Batch,x:number,z:number,r:Random,close:boolean,road?:Pick<Road,'dx'|'dz'>,height?:number,species=0) {
  const seed=Math.floor(r()*4294967296)
  if(typeof document==='undefined'||nearAsphalt(x,z,.38))return
  const rand=seeded(seed)
  const grove=seed<4096 && !road
  const broad=rand()>.54 || grove
  const radius=(road?.098:.18)+rand()*(road?.088:.154)+(grove?.14:0)
  const h=height??((road?4.6:7.25)+rand()*(road?3.35:6.44)+(grove?4.7:0))
  const w=h*(broad?(road?.89:1.10):.83)*(.85+rand()*.35)
  const foot:V=[x,ground(x,z)+(road?.131:-.138),z]
  const angle=rand()*tau
  let sprays=branches.get(m)
  if(!sprays)branches.set(m,sprays=new Batch())
  let limbs=trunks.get(m)
  if(!limbs)trunks.set(m,limbs=new Batch())
  const hue=([0,0,0xffeeb3,0xe6a6a5,0xbed2be,0xacc9c1][species])||[0xd9eec9,0xf3ffc9,0xe6fff2,0xfffbc0,0xf6f0b7,0xcaedcd,0xf1feee][Math.floor(rand()*7)]
  const index=broad?3+Math.floor(rand()*3):rand()>.5?0:1
  const fork=offset(foot,angle,h*.025,h*(broad?.335:.305))
  const sprout=offset(foot,angle,h*.006,h*.143)
  if(close){
    if(road)grate(m,x,z,road,seeded(x*78337+z*811))
    const base=offset(foot,angle,0,.34)
    limb(limbs,foot,base,radius*1.44,radius,12,0xc5b397)
    limb(limbs,base,sprout,radius,radius*.86,12,0xd9d3ce)
    limb(limbs,sprout,fork,radius*.87,radius*.68,10,0xf1eddb)
    for(let k=0;k<5;k++){
      const a=angle+2.4*k,rise=h*(.11+.18*rand())
      const tip=offset(fork,a,w*(.059+.128*rand()),rise)
      limb(limbs,fork,tip,radius*.47,radius*.107,6,0xd5c8ab)
      if(k<3){
        const second=offset(tip,a+.42,w*.08,rise*.27)
        limb(limbs,tip,second,radius*.122,.009,4,0xcdc8b6)
        spread(sprays,tip,rand()>.5?2:index,a+.8,w*(.26+rand()*.17),h*(.32+rand()*.13),0,hue,w*.12)
      }
    }
  }else limb(limbs,foot,fork,radius,radius*.51,5,0xe3dbc5)
  const root=offset(foot,angle,.03,h*(broad?.133:.115))
  const count=close?3:2
  for(let j=0;j<count;j++){
    const a=angle+Math.PI*j/count
    const species=j===0?index:(broad?3+(index+j)%3:j%2)
    spread(sprays,root,species,a,w*(.86+rand()*.18),h*(.81+rand()*.14),.05,hue,(rand()-.5)*.13*w)
  }
}

export function palm(m: Batch, x: number, z: number, height: number): void {
  if(nearAsphalt(x,z,.38))return
  const r = seeded(x * 913 + z * 8737),
    y = ground(x, z)
  const foot: V = [x, y - 0.19, z]
  const lean = r() * tau
  const knee = offset(foot, lean, 0.21, height * 0.66)
  const top = offset(knee, lean - 0.51, 0.08, height * 0.34)
  m.rod(foot, knee, 0.281, 0x8d7459, 8, 0.186)
  m.rod(knee, top, 0.19, 0x957c5f, 8, 0.222)
  for (let j = 0; j < 11; j++) {
    const k = (j + 1) / 13
    const center: V = [
      x + (knee[0] - x) * k,
      foot[1] + k * height * 0.66,
      z + (knee[2] - z) * k,
    ]
    m.rod(
      center,
      [center[0], center[1] + 0.055, center[2]],
      0.299 - k * 0.096,
      0x6f5845,
      7,
    )
  }
  m.bush(top[0], top[1] - 0.48, top[2], 0.39, 0.84, 0.39, 0x795734)
  for (let i = 0; i < 18; i++) {
    const angle = i * 2.4
    const base = offset(top, angle, 0.24, -0.27 - r() * 0.36)
    m.tri(
      offset(base, angle + 1.57, 0.11, 0),
      offset(base, angle - 1.57, 0.11, 0),
      offset(base, angle, 0.22 + r() * 0.19, -0.53 - r() * 0.54),
      i % 2 ? 0x816040 : 0x9e7950,
    )
  }
  const b = foliage(m)
  for (let i = 0; i < 23; i++) {
    const a = lean + i * 2.4
    const crown = i / 22
    const len = (1 - crown * 0.57) * (2.6 + r() * 0.9)
    const lift = -1.52 + crown * 3.76
    const pt = (t: number, k: number): V =>
      offset(
        offset(top, a, len * t, lift * t + Math.sin(t * Math.PI) * 0.91),
        a + 1.57,
        k,
        0,
      )
    const tint =
      i < 3 ? 0xb49556 : i < 10 ? 0x799252 : i % 2 ? 0x9aaf67 : 0xacbb7a
    const width = 0.46 + r() * 0.21
    const row = r() > 0.5 ? 0.5 : 0
    for (let j = 0; j < 4; j++) {
      const t = j / 4,
        q = t + 0.25
      b.quad(
        pt(t, -width),
        pt(t, width),
        pt(q, width),
        pt(q, -width),
        tint,
        0.25,
        0.125,
        row + t * 0.5,
        0.75,
      )
    }
  }
}

// A date palm has a much thicker trunk and a heavier crown than a fan
// palm. The wound spiral is the scar left by each removed frond.
export function datePalm(m:Batch,x:number,z:number,height:number,high:boolean){
  if(typeof document==='undefined')return
  const r=seeded(92846+x*5123+z*571)
  const h=ground(x,z),angle=r()*tau,base:V=[x,h-.15,z]
  const radius=.39+.093*r(),bend=.07+.337*r()
  const stem=(v:number)=>offset(base,angle,bend*v*v,v*height)
  const stalk=[0x685339,0x806449,0x624832,0x956f4a,0x674f37]
  let limbs=trunks.get(m)
  if(!limbs)trunks.set(m,limbs=new Batch())
  const foot=stem(.062)
  limb(limbs,base,foot,radius*1.27,radius,14,0x8b7352)
  limb(limbs,foot,stem(.81),radius,radius*.78,14,0xb59e79)
  limb(limbs,stem(.81),stem(.943),radius*.78,radius*1.21,12,0x714a27)
  limb(limbs,stem(.942),stem(1.003),radius*1.21,radius*.69,12,0x69522a)
  if(high){
    const n=Math.floor(height*4.37)
    for(let j=0;j<n;j++){
      const f=j/n,d=radius*(.994-f*.21+.43*Math.max(0,1-Math.abs(f-.92)*10))
      const p=stem(f)
      for(let i=0;i<10;i++){
        const a=tau*(i+.48*(j%2))/10+r()*.081
        const g=offset(p,a,d+.018,.1)
        const q=offset(p,a,d+.037,.19+r()*.09)
        m.tri(offset(g,a+1.57,-d*.307,0),offset(g,a+1.57,d*.307,0),q,stalk[Math.floor(r()*5)])
      }
    }
  }
  const b=foliage(m)
  const crown=stem(.982),dry=[0x906437,0xb68e5a,0x614329]
  for(let i=0;i<71;i++){
    const a=i*2.399
    const base=offset(crown,a,.41+.229*r(),-.811+.774*i/71)
    const tip=offset(base,a,.377+.33*r(),-.32-.78*r())
    m.tri(offset(base,a-1.57,.168,0),offset(base,a+1.57,.189,0),tip,dry[i%3])
  }
  const amount=high?66:38
  const tint=[0x4e6826,0x475c23,0x3c511e,0x688235,0x738a31,0x8b9a57,0x83893e]
  for(let i=0;i<amount;i++){
    const a=angle+2.399*i+(r()-.5)*.216
    const strength=i/amount
    const span=(3.95+r()*1.09)*(1-.673*strength**3)
    const lift=-3.15+7.11*strength+.62*(r()-.5)
    const wide=.501+r()*.302
    const bias=(r()-.5)*.41
    const pt=(t:number,k:number):V=>{
      const l=t*span*(1-.58*(t-1)*Math.max(0,.66-strength))
      const y=lift*t+1.82*Math.sin(t*2.991)-Math.abs(k)*(.47+.28*t)+k*Math.sin(a)*.378
      const p=offset(crown,a,l,y)
      return offset(p,a+Math.PI*.5,k*(.693+.54*t)+t*bias,0)
    }
    const color=i<3?0x876339:tint[Math.floor(strength*5.61+r()*1.27)]
    const row=r()>.5?.5:0
    const parts=high?8:4
    for(let j=0;j<parts;j++){
      const t=j/parts,q=t+1/parts
      for(const side of [-1,1]){
        const u=Math.min(0,side)
        b.quad(pt(t,u*wide),pt(t,(u+1)*wide),pt(q,(u+1)*wide),pt(q,u*wide),color,.1248,.498/parts,row+.001+t*.498,.7505+(u+1)*.124)
      }
      if(high&&j<5)m.rod(pt(t,0),pt(q,0),.028*(1-t*.89),i<8?0x897237:0x627536,4)
    }
  }
}

export function smallCrown(m:Batch,foot:V,r:Random,size:number,rise:number,tint:number,full=true) {
  if(typeof document==='undefined')return
  let cluster=branches.get(m)
  if(!cluster)branches.set(m,cluster=new Batch())
  const start=r()*tau,number=full?4:2
  for(let n=0;n<number;n++){
    const orientation=start+Math.PI*n/number
    const base=n>=2?offset(foot,orientation+1.327,r()*.161*size,rise*.083):foot
    spread(cluster,base,n%2===0?3:5,orientation,size*(.91+r()*.173),
      rise*(.858+r()*.211),size*.068,tint,(r()-.52)*size*.26)
  }
}
