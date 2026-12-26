import { districtShader, type Outdoors } from './outdoors'
import {poolsGLSL,waterMap} from './road-water'
import * as T from 'three'
import { type V, texture, surface, Batch } from './geometry'
import { ground, seeded, type Road, along } from './terrain'

// Generate tileable aggregates at several wavelengths once. All the grit,
// joints and cracks stay in world space when the camera or shadows move.
function grain(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  seed: number,
  base: number,
  roughness: number,
) {
  const random = seeded(seed)
  const data = ctx.createImageData(width, height)
  const rgba = data.data
  for (let i = 0; i < rgba.length; i += 4) {
    const v = base + (random() + random() - 1) * roughness
    rgba[i] = v
    rgba[i + 1] = v
    rgba[i + 2] = v
    rgba[i + 3] = 255
  }
  ctx.putImageData(data, 0, 0)
  const stamp = document.createElement('canvas')
  stamp.width = 258
  stamp.height = 258
  const scratch = stamp.getContext('2d')!
  ctx.save()
  for (const [n, strength] of [
    [4, 0.12],
    [16, 0.11],
    [64, 0.1],
    [256, 0.11],
  ]) {
    const noise = scratch.createImageData(n + 2, n + 2)
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const v = base + Math.round((random() - 0.5) * 138)
        const off = ((j + 1) * (n + 2) + i + 1) * 4
        noise.data[off] = noise.data[off + 1] = noise.data[off + 2] = v
        noise.data[off + 3] = 255
      }
    for (let i = 0; i < n + 2; i++)
      for (const j of [0, n + 1]) {
        const index = (j * (n + 2) + i) * 4,
          s = ((j ? 1 : n) * (n + 2) + i) * 4
        noise.data.copyWithin(index, s, s + 4)
      }
    for (let j = 0; j < n + 2; j++)
      for (const i of [0, n + 1]) {
        const index = (j * (n + 2) + i) * 4,
          s = (j * (n + 2) + (i ? 1 : n)) * 4
        noise.data.copyWithin(index, s, s + 4)
      }
    scratch.putImageData(noise, 0, 0)
    ctx.globalAlpha = strength
    ctx.drawImage(stamp, 1, 1, n, n, 0, 0, width, height)
  }
  ctx.restore()
  return random
}
function fissure(
  c: CanvasRenderingContext2D,
  r: () => number,
  x: number,
  y: number,
  a: number,
  n: number,
  w: number,
) {
  c.beginPath()
  c.moveTo(x, y)
  const d = 3 + w * 2
  for (let i = 0; i < n; i++) {
    const b = a + (r() - 0.5) * 1.6
    x += d * Math.cos(b)
    y += d * Math.sin(b)
    a += (r() - 0.5) * 0.4
    c.lineTo(x, y)
    if (r() < 0.07) {
      c.lineTo(x + d * Math.cos(b + 1.1) * 2, y + d * Math.sin(b + 1.1) * 2)
      c.moveTo(x, y)
    }
  }
  c.strokeStyle = '#362e2632'
  c.lineWidth = w * 3
  c.stroke()
  c.strokeStyle = '#2d292481'
  c.lineWidth = w
  c.stroke()
}
function speckle(
  c: CanvasRenderingContext2D,
  r: () => number,
  count: number,
  w: number,
  h: number,
) {
  for (let i = 0; i < count; i++) {
    c.fillStyle = i % 2 ? '#28211923' : '#fff5cf57'
    const s = 0.6 + r() * 2.2
    c.fillRect(w * r(), h * r(), s, s * 0.76)
  }
}
function sidewalk(c: CanvasRenderingContext2D) {
  const r = grain(c, 1024, 512, 16475, 224, 46)
  c.fillStyle = '#5e514628'
  for (let i = 0; i < 400; i++)
    c.fillRect(r() * 1024, r() * 512, 0.4 + r() * 0.5, 8 + r() * 33)
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 4; i++) {
      const x = i * 256,
        y = j * 256
      c.fillStyle = ['#b4ab9914', '#93827223', '#ffefd424', '#f6ebd70c'][
        Math.floor(r() * 4)
      ]
      c.fillRect(x, y, 256, 256)
      if ((i === 0 && j === 0) || (i === 2 && j === 1))
        fissure(c, r, x + 62 + r() * 80, y, 1.37, 34, 1.17)
      if (i === 3 && j === 0) fissure(c, r, x + 250, y + 172, 3.7, 14, 0.87)
      for (let edge = 0; edge < 2; edge++) {
        c.save()
        c.translate(x, y)
        if (edge) c.transform(0, 1, 1, 0, 0, 0)
        c.fillStyle = '#605a5131'
        c.fillRect(0, 0, 256, 4)
        c.fillStyle = '#292d2b93'
        c.fillRect(0, 0, 256, 1.45)
        c.fillStyle = '#fffae3bb'
        c.fillRect(0, 3.2, 256, 1.6)
        c.fillStyle = '#403c3733'
        c.fillRect(0, 254, 256, 2)
        c.fillStyle = '#4e494438'
        c.fillRect(0, 8, 256, 0.8)
        c.fillStyle = '#fffbdea1'
        c.fillRect(0, 9, 256, 0.7)
        c.restore()
      }
    }
  const falloff = c.createLinearGradient(0, 0, 0, 512)
  falloff.addColorStop(0, '#332d2847')
  falloff.addColorStop(0.22, '#3e372d03')
  falloff.addColorStop(0.82, '#41382d00')
  falloff.addColorStop(1, '#2926232f')
  c.fillStyle = falloff
  c.fillRect(0, 0, 1024, 512)
  speckle(c, r, 2800, 1024, 512)
  for (let i = 0; i < 32; i++) {
    const x = 12 + r() * 1000,
      y = 35 + r() * r() * 440
    c.save()
    c.translate(x, y)
    c.rotate(r() * Math.PI * 2)
    c.fillStyle = '#201c133f'
    c.beginPath()
    c.ellipse(1.2, 1.5, 5.1, 2.4, 0, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = ['#bf8548', '#8b8950', '#897344', '#d2a661'][i % 4]
    c.beginPath()
    c.moveTo(-5, 0)
    c.quadraticCurveTo(1, -6, 6, 0)
    c.quadraticCurveTo(0, 6, -5, 0)
    c.fill()
    c.fillStyle = '#7c682f'
    c.fillRect(-7, -0.2, 10, 0.7)
    c.restore()
  }
}
function asphalt(c: CanvasRenderingContext2D) {
  const r = grain(c, 1024, 1024, 78624, 204, 103)
  const falloff = c.createLinearGradient(0, 0, 0, 1024)
  for (const [v, a] of [
    [0, 0.46],
    [0.05, 0.09],
    [0.17, 0.03],
    [0.21, 0.14],
    [0.34, 0.045],
    [0.4, 0.15],
    [0.5, 0.02],
    [0.6, 0.13],
    [0.68, 0.015],
    [0.78, 0.12],
    [0.87, 0.015],
    [0.97, 0.16],
    [1, 0.46],
  ])
    falloff.addColorStop(v, 'rgba(18,19,19,' + a + ')')
  c.fillStyle = falloff
  c.fillRect(0, 0, 1024, 1024)
  c.fillStyle = '#24272c15'
  for (let i = 0; i < 370; i++)
    c.fillRect(r() * 1024, r() * 1024, 80 * r() + 10, 1 + 2 * r())
  for (let i = 0; i < 17; i++)
    fissure(
      c,
      r,
      90 + 830 * r(),
      64 + 900 * r(),
      i * 0.77,
      6 + 32 * r(),
      0.7 + r() * 1.3,
    )
  speckle(c, r, 5600, 1024, 1024)
}
function castings(c: CanvasRenderingContext2D) {
  c.fillStyle = 'white'
  c.fillRect(0, 0, 1024, 512)
  c.clearRect(0, 0, 256, 256)
  c.save()
  c.translate(128, 128)
  c.beginPath()
  for (let i = 0; i <= 8; i++)
    c.lineTo(
      131 * Math.cos((i * Math.PI) / 4 + Math.PI / 8),
      131 * Math.sin((i * Math.PI) / 4 + Math.PI / 8),
    )
  c.fillStyle = '#bb3929'
  c.fill()
  c.lineWidth = 8
  c.strokeStyle = '#f9efdc'
  c.stroke()
  c.textAlign = 'center'
  c.fillStyle = 'white'
  c.font = 'bold 75px Arial'
  c.fillText('STOP', 0, 27, 213)
  c.restore()
  c.fillStyle = '#ede9de'
  c.fillRect(256, 0, 256, 256)
  c.fillStyle = '#a33226'
  c.fillRect(256, 0, 256, 87)
  c.fillStyle = '#fdf9f0'
  c.font = 'bold 49px Arial'
  c.textAlign = 'center'
  c.fillText('NO PARKING', 384, 58, 228)
  c.fillStyle = '#424646'
  c.font = 'bold 48px Arial'
  c.fillText('7 AM – 9 AM', 384, 146, 220)
  c.font = 'bold 40px Arial'
  c.fillText('THURSDAY', 384, 192, 216)
  c.font = 'bold 25px Arial'
  c.fillText('STREET CLEANING', 384, 233, 221)
  c.save()
  c.translate(640, 128)
  for (const [k, v] of [
    [122, '#292f32'],
    [115, '#888883'],
    [112, '#53504b'],
    [102, '#353835'],
    [98, '#5c5c56'],
    [58, '#333936'],
    [53, '#68675f'],
  ] as const) {
    c.fillStyle = v
    c.beginPath()
    c.arc(0, 0, k, 0, 2 * Math.PI)
    c.fill()
  }
  for (let i = 0; i < 28; i++) {
    c.rotate(Math.PI / 14)
    c.fillStyle = '#282c2b'
    c.fillRect(-5, 65, 8, 23)
    c.fillStyle = '#85877e'
    c.fillRect(3, 65, 2, 23)
  }
  c.fillStyle = '#2d3130'
  c.font = 'bold 34px Arial'
  c.fillText('S.F.', 0, 10)
  c.restore()
  c.fillStyle = '#272b29'
  c.fillRect(768, 0, 256, 256)
  for (let i = 0; i < 16; i++) {
    c.fillStyle = '#535452'
    c.fillRect(778 + i * 15, 9, 7, 237)
    c.fillStyle = '#828079'
    c.fillRect(778 + i * 15, 9, 2, 237)
  }
  c.fillStyle = '#595955'
  c.fillRect(768, 114, 256, 13)
  c.fillStyle = '#ea4535'
  c.fillRect(0, 256, 256, 256)
  c.fillStyle = 'white'
  c.font = '900 79px Arial'
  c.fillText('MUNI', 128, 348, 216)
  c.fillRect(15, 373, 226, 3)
  c.font = 'bold 63px Arial'
  c.fillText('STOP', 128, 460, 198)
  c.fillStyle = '#495f59'
  c.fillRect(256, 256, 256, 256)
  c.fillStyle = '#faf6e8'
  c.font = 'bold 57px Arial'
  c.fillText('2 HOUR', 384, 328, 208)
  c.fillText('PARKING', 384, 392, 223)
  c.font = 'bold 36px Arial'
  c.fillText('8 AM – 6 PM', 384, 461, 206)
  c.fillStyle = '#d0c7b4'
  c.fillRect(512, 256, 256, 256)
  c.lineWidth = 5
  c.strokeStyle = '#545550'
  c.strokeRect(519, 263, 242, 242)
  c.strokeRect(532, 276, 216, 216)
  c.fillStyle = '#6f6b60'
  c.font = 'bold 30px Arial'
  c.fillText('WATER', 640, 389)
  for (let i = 0; i < 4; i++) {
    c.beginPath()
    c.arc(548 + (i % 2) * 184, 295 + Math.floor(i / 2) * 179, 4, 0, Math.PI * 2)
    c.fill()
  }
  c.fillStyle = '#d4ad54'
  c.fillRect(768, 256, 256, 256)
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 9; j++) {
      const x = 783 + i * 28,
        y = 271 + j * 28
      c.beginPath()
      c.arc(x, y + 2, 7, 0, 2 * Math.PI)
      c.fillStyle = '#856539'
      c.fill()
      c.beginPath()
      c.arc(x, y - 1, 6.5, 0, 2 * Math.PI)
      c.fillStyle = '#ebc977'
      c.fill()
    }
}
const cache = new WeakMap<T.Material, Record<string, T.Material>>()
export function preparePaving(paint:T.Material,air:Outdoors) {
  const mk=(map:T.Texture)=>new T.MeshLambertMaterial({map,side:T.DoubleSide,vertexColors:true})
  const walk=mk(texture(sidewalk,1024,512))
  const road=mk(texture(asphalt,1024,1024))
  const detail=mk(texture(castings,1024,512))
  const soil=mk(air.meadow)
  const lowSpots=waterMap()
  road.addEventListener('dispose',()=>lowSpots.dispose())
  for(const [kind,m] of [['road',road],['walk',walk],['soil',soil]] as const) {
    m.customProgramCacheKey=()=>kind
    m.onBeforeCompile=s=>{
      districtShader(s,air)
      s.uniforms.stone={value:air.cement}
      s.uniforms.plaster={value:air.plaster}
      s.uniforms.cracks={value:air.cracks}
      s.uniforms.tarmac={value:air.tar}
      s.uniforms.aggregate={value:air.normal}
      s.uniforms.organic={value:air.earth}
      if(kind==='soil') s.uniforms.sandMap={value:air.beach}
      else s.uniforms.lowSpots={value:lowSpots}
      s.fragmentShader=`${kind==='soil'?'':poolsGLSL}
      uniform sampler2D cracks,tarmac,aggregate,stone,plaster,organic,sandMap;
      `+s.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec2 asphaltUV=districtPosition.xz*.204;
        float viewDist=length(districtPosition-cameraPosition);
        float fade=smoothstep(14.,84.,viewDist);
        vec3 grain=texture2D(stone,districtPosition.xz*.36).rgb;
        vec3 marbling=texture2D(plaster,districtPosition.xz*.15).rgb;
        float wearNoise=texture2D(tarmac,asphaltUV*.49).g;
        ${kind==='road'?`
        vec3 fissure=texture2D(cracks,asphaltUV).rgb;
        vec3 grit=texture2D(tarmac,mat2(.7,.71,-.71,.7)*asphaltUV*1.87).rgb;
        float section=abs(fract(vMapUv.y)-.5)*2.;
        float polish=smoothstep(.21,.36,section)*(1.-smoothstep(.61,.73,section));
        float occlude=smoothstep(.0,.13,1.-section);
        diffuseColor.rgb*=mix(vec3(.93),fissure*5.7+grit*1.4+.074,.95-fade*.73);
        diffuseColor.rgb*=mix(.53,1.,occlude)*(.76+.74*wearNoise-.08*polish);
        `:kind==='walk'?`
        diffuseColor.rgb*=mix(vec3(.89),grain*3.7+marbling*1.5+.09,.96-fade*.5);
        diffuseColor.rgb*=.64+smoothstep(0.,.068,min(fract(vMapUv.y),1.-fract(vMapUv.y)))*.36;
        `:`
        vec3 loam=texture2D(organic,districtPosition.xz*.39).rgb;
        if(vColor.g>vColor.r) {
          diffuseColor.rgb=(diffuseColor.rgb*vec3(1.25,1.90,1.48)+loam*vec3(.077,.163,.102))*(.48+2.6*wearNoise);
          if(viewDist<6.){
            vec3 stubble=texture2D(map,districtPosition.xz*1.43).rgb;
            float blade=clamp(dot(stubble,vec3(.7,1.85,.46)),.24,1.9);
            diffuseColor.rgb*=mix(.64+.59*blade,1.,smoothstep(1.8,6.,viewDist));
          }
        } else diffuseColor.rgb=vColor.rgb*(.20+2.25*grain+marbling);
        vec2 p=districtPosition.xz;
        float y=districtPosition.y;
        float dunes=(1.-smoothstep(-7970.,-7910.,p.x))*smoothstep(-1820.,-1370.,p.y);
        float east=1.-smoothstep(0.,9.,max(abs(p.x+3594.)-880.,abs(p.y+3994.)-170.));
        float pool=1.-smoothstep(.0,38.,max(abs(p.x+152.)-182.,abs(p.y+4190.)-90.));
        float waterline=1.-smoothstep(1.72,2.36,y+.33*sin(p.x*.23)+wearNoise);
        float beach=max(dunes,max(east*waterline,pool*(1.-smoothstep(3.02,4.37,y))));
        float damp=0.;
        vec2 gritSlope=vec2(0.);
        if(beach>.001) {
          vec3 salt=texture2D(sandMap,p*.433).rgb-.5;
          vec3 rust=texture2D(sandMap,(mat2(.69,.729,-.729,.69)*p)*.076).rgb-.5;
          float eddies=rust.b*.28+marbling.r*.891;
          float drift=p.x*.17+p.y*.046+eddies+sin(p.y*.168)*.67+sin(p.x*.063)*1.75;
          float ridges=sin(drift*7.)*.42+.5*sin(drift*5.3-eddies)+sin(drift*15.)*.22;
          float line=sin(oceanTime*.85-p.y*.032)*.096*exp(-viewDist*.004);
          damp=1.-smoothstep(.846+dunes*.79,1.96+dunes*.44,y+eddies*.32+.29*sin(drift*.98)+line);
          vec3 ochre=mix(vec3(.375,.306,.238),vec3(.649,.522,.377),smoothstep(-.53,.61,sin(drift)+eddies));
          ochre*=1.+(.884*salt.b+.297*rust.b)*(.486+.514*(1.-fade))+.113*ridges*(1.-fade*.91);
          float darken=1.-damp*.591-.29*dampness;
          vec3 current=ochre*darken;
          gritSlope=(salt.rg*.73+rust.rg*.41+vec2(.071*ridges,.023*ridges))*(1.-damp*.83);
          diffuseColor.rgb=mix(diffuseColor.rgb,current,beach);
        }
        `}
      `).replace('#include <opaque_fragment>',`
        ${kind==='soil'?`
        if(beach>.001) {
          vec3 n=normalize(inverseTransformDirection(normal,viewMatrix)+vec3(gritSlope.x,0.,gritSlope.y));
          vec3 eye=normalize(districtPosition-cameraPosition);
          vec3 r=reflect(eye,n);
          float f=pow(1.-clamp(dot(n,-eye),0.,1.),3.);
          float sideLight=dot(n,sunVector)-sunVector.y;
          float sun=pow(max(dot(sunVector,r),0.),97.);
          outgoingLight*=1.+beach*sideLight*.73;
          outgoingLight+=beach*damp*(vec3(.17,.225,.277)*(.16+.49*f)*(1.-darkness)+sunWarmth*.64*sun);
        }
        `:`
        vec3 A=texture2D(aggregate,asphaltUV).rgb*2.-1.;
        vec3 n=normalize(inverseTransformDirection(normal,viewMatrix)+vec3(A.x,0.,A.y)*.34);
        vec3 eye=normalize(districtPosition-cameraPosition);
        vec3 r=reflect(eye,n);
        float fresnel=pow(max(0.,1.-abs(dot(eye,n))),4.);
        float pool=poolAt(districtPosition.xz);
        float wet=dampness*(.71+.29*smoothstep(.12,.32,wearNoise));
        float puddle=dampness*pool*${kind==='walk'?'.35':'1.'};
        vec3 glossy=cityReflection(mix(r,reflect(eye,vec3(0.,1.,0.)),puddle*.89),mix(4.,1.,puddle));
        // Keep the rippled macadam visible between smooth, deeper pools.
        vec3 surface=normalize(mix(n,inverseTransformDirection(normal,viewMatrix),puddle*.982));
        float spec=max(dot(reflect(eye,surface),sunVector),0.);
        float highlight=pow(spec,64.+puddle*63.);
        float lit=smoothstep(.07,.35,dot(outgoingLight,vec3(.96,2.52,.47)));
        outgoingLight*=1.-wet*.41-puddle*.27;
        outgoingLight+=glossy*(.006+.048*fresnel+wet*(.021+fresnel*.173)+puddle*.091);
        outgoingLight+=sunWarmth*(highlight*mix(.037,.41,wet)+puddle*2.31*pow(spec,557.))*(.33+fresnel)*(.16+.84*lit);
        `}
        #include <opaque_fragment>
        ${kind==='soil'?'':`gl_FragColor.a=1.-(.113*wet+.88*puddle);`}`)
    }
  }
  detail.side=T.FrontSide
  detail.alphaTest=.45
  cache.set(paint,{walk,road,detail,soil})
}
function maps(mat:T.Material){
  return cache.get(mat)??{walk:mat,road:mat,detail:mat,soil:mat}
}
// Four shared vertices per slab. Reserve once, avoid nested allocations, and
// store the slab normal and tint once instead of recomputing every triangle.
const rgb = new Map<number, T.Color>()
class Strips {
  private n = 0
  private positions: Float32Array
  private normals: Float32Array
  private colors: Float32Array
  private coords: Float32Array
  constructor(count: number) {
    this.positions = new Float32Array(count * 12)
    this.normals = new Float32Array(count * 12)
    this.colors = new Float32Array(count * 12)
    this.coords = new Float32Array(count * 8)
  }
  quad(a: V, b: V, c: V, d: V, tint: number, du = 1, dv = 1, v = 0, u = 0) {
    let j = this.n * 12
    if (j >= this.positions.length) {
      const grow = (array: Float32Array) => {
        const next = new Float32Array(array.length * 2)
        next.set(array)
        return next
      }
      this.positions = grow(this.positions)
      this.normals = grow(this.normals)
      this.colors = grow(this.colors)
      this.coords = grow(this.coords)
    }
    const ex = b[0] - a[0],
      ey = b[1] - a[1],
      ez = b[2] - a[2],
      fx = d[0] - a[0],
      fy = d[1] - a[1],
      fz = d[2] - a[2]
    const nx = ey * fz - ez * fy,
      ny = ez * fx - ex * fz,
      nz = ex * fy - ey * fx,
      inv = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz || 1)
    let col = rgb.get(tint)
    if (!col) {
      col = new T.Color(tint)
      rgb.set(tint, col)
    }
    for (const p of [a, b, c, d]) {
      this.positions[j] = p[0]
      this.positions[j + 1] = p[1]
      this.positions[j + 2] = p[2]
      this.normals[j] = nx * inv
      this.normals[j + 1] = ny * inv
      this.normals[j + 2] = nz * inv
      this.colors[j++] = col.r
      this.colors[j++] = col.g
      this.colors[j++] = col.b
    }
    let k = this.n * 8
    this.coords[k++] = u
    this.coords[k++] = v
    this.coords[k++] = u + du
    this.coords[k++] = v
    this.coords[k++] = u + du
    this.coords[k++] = v + dv
    this.coords[k++] = u
    this.coords[k] = v + dv
    this.n++
  }
  private triangles:number[]=[]
  triangle(a:[V,number,number,number],b:[V,number,number,number],c:[V,number,number,number],tint:number){
    this.triangles.push(this.n*4)
    this.quad(a[0],b[0],c[0],c[0],tint)
    this.coords.set([a[1],a[2],b[1],b[2],c[1],c[2],c[1],c[2]],this.n*8-8)
  }
  mesh(material: T.Material,soil=false) {
    const g = new T.BufferGeometry()
    const count=this.n*6-this.triangles.length*3
    const indices =
      this.n * 4 < 65536
        ? new Uint16Array(count)
        : new Uint32Array(count)
    let triangle=0
    for (let i = 0, k = 0; i < this.n * 4; i += 4) {
      // The lower diagonal keeps the dirt below the bilinear height field.
      if(soil&&this.positions[i*3+1]+this.positions[i*3+7]>this.positions[i*3+4]+this.positions[i*3+10]){
        indices[k++]=i
        indices[k++]=i+1
        indices[k++]=i+3
        indices[k++]=i+1
        indices[k++]=i+2
        indices[k++]=i+3
        continue
      }
      indices[k++] = i
      indices[k++] = i + 1
      indices[k++] = i + 2
      if(i===this.triangles[triangle]){
        triangle++
        continue
      }
      indices[k++] = i + 2
      indices[k++] = i + 3
      indices[k++] = i
    }
    g.setIndex(new T.BufferAttribute(indices, 1))
    g.setAttribute(
      'position',
      new T.BufferAttribute(this.positions.subarray(0, this.n * 12), 3),
    )
    g.setAttribute(
      'normal',
      new T.BufferAttribute(this.normals.subarray(0, this.n * 12), 3),
    )
    g.setAttribute(
      'color',
      new T.BufferAttribute(this.colors.subarray(0, this.n * 12), 3),
    )
    g.setAttribute(
      'uv',
      new T.BufferAttribute(this.coords.subarray(0, this.n * 8), 2),
    )
    const mesh = new T.Mesh(g, material)
    mesh.receiveShadow = true
    return mesh
  }
}
export class Paving {
  readonly street = new Strips(5500)
  readonly walk = new Strips(8500)
  readonly detail = new Strips(220)
  readonly trim = new Strips(4000)
  readonly land = new Strips(11700)
  add(area: T.Group, paint: T.Material) {
    const m = maps(paint)
    area.add(
      this.land.mesh(m.soil,true),
      this.street.mesh(m.road),
      this.walk.mesh(m.walk),
      this.trim.mesh(paint),
      this.detail.mesh(m.detail),
    )
  }
}
export function signFace(paint:T.Material,bus:boolean){
  const detail=new Strips(2)
  const w=bus?.285:.395,h=bus?.8:.79
  const y=bus?1.972:2.006
  casting({detail},[-w,y,.072],[w,y,.072],[w,y+h,.072],[-w,y+h,.072],bus?4:0)
  return detail.mesh(maps(paint).detail)
}
export function casting(p: Pick<Paving,'detail'>, a: V, b: V, c: V, d: V, index: number) {
  const u = (index % 4) * 0.25 + 0.0035,
    v = index < 4 ? 0.507 : 0.007
  // Street signs are readable from either side. Pavement covers always face up.
  if (index % 4 < 2) p.detail.quad(a, b, c, d, 0xffffff, 0.243, 0.486, v, u)
  p.detail.quad(b, a, d, c, 0xffffff, 0.243, 0.486, v, u)
}
export function utilityPole(
  m: Batch,
  r: Road,
  off: number,
  t: number,
  next: number,
  wires?:()=>void,
) {
  const { dx, dz } = r
  const P = (s: number, k: number, h: number) => surface(...along(r, s, k), h)
  const y = 8.2
  m.rod(P(t, off, 0), P(t, off, y + 0.36), 0.166, 0x6a5a46, 7, 0.111)
  m.box(...P(t, off, y - 0.3), 0.16, 0.16, 2.32, 0x65503d, dx, dz)
  for (const h of [1.23, 1.4, y - 1.1])
    m.rod(P(t, off, h), P(t, off, h + 0.09), 0.17, 0x535450, 7)
  for (const side of [-1, 1]) {
    m.rod(
      P(t, off, y - 1.06),
      P(t, off + side * 0.84, y - 0.26),
      0.036,
      0x50514c,
      4,
    )
    m.rod(
      P(t, off + side * 0.92, y - 0.17),
      P(t, off + side * 0.92, y + 0.125),
      0.062,
      0x394e50,
    )
  }
  if ((Math.round(t) + r.seed) % 3 === 0) {
    const can = off - Math.sign(off) * 0.4
    m.box(...P(t, off, 5.78), 0.15, 0.17, 0.95, 0x475052, dx, dz)
    m.rod(P(t, can, 5.94), P(t, can, 6.79), 0.268, 0x999d98, 10)
    m.rod(P(t, can, 6.74), P(t, can, 6.81), 0.292, 0x525958, 10)
    m.rod(P(t, can, 6.81), P(t, can, 6.86), 0.27, 0x6f7671, 10, 0.013)
    m.rod(P(t, can, 6.84), P(t, can, 7.07), 0.064, 0x384341)
    m.rod(P(t, can, 7.07), P(t, off, 7.19), 0.018, 0x313739, 3)
  }
  wires?.()
  if (next - t > 8) {
    for (const [h, shift] of [
      [8.11, 0.92],
      [8.11, -0.92],
      [7.19, 0],
      [6.22, 0.09],
    ]) {
      const from = P(t, off + shift, h),
        to = P(next, off + shift, h)
      let prev = from
      for (let j = 1; j <= 6; j++) {
        const s = j / 6
        const q: V = [
          from[0] + (to[0] - from[0]) * s,
          from[1] + (to[1] - from[1]) * s - s * (1 - s) * 2.8,
          from[2] + (to[2] - from[2]) * s,
        ]
        m.rod(prev, q, h < 7 ? 0.028 : 0.017, 0x31373a, 3)
        prev = q
      }
    }
  }
}
export function hydrant(m: Batch, r: Road, t: number, off: number) {
  const { dx, dz } = r
  const [x, z] = along(r, t, off),
    y = ground(x, z) + 0.171
  const pipe = (a: number, b: number, rad: number, color: number, top = rad) =>
    m.rod([x, y + a, z], [x, y + b, z], rad, color, 9, top)
  pipe(0, 0.08, 0.185, 0x686866)
  pipe(0.06, 0.74, 0.137, 0xe6e4db)
  pipe(0.67, 0.735, 0.17, 0xcdc7b9)
  pipe(0.735, 0.858, 0.153, 0xdb6530, 0.04)
  pipe(0.844, 0.908, 0.042, 0x635144)
  for (const dir of [-1, 1]) {
    m.rod(
      [x, y + 0.48, z],
      [x + dx * dir * 0.205, y + 0.48, z + dz * dir * 0.205],
      0.082,
      0xcac8c0,
      7,
    )
    m.rod(
      [x + dx * dir * 0.18, y + 0.48, z + dz * dir * 0.18],
      [x + dx * dir * 0.225, y + 0.48, z + dz * dir * 0.225],
      0.099,
      0xb6b9b0,
      7,
      0.015,
    )
  }
  const sign = Math.sign(off)
  m.box(
    x + dz * sign * 0.14,
    y + 0.24,
    z - dx * sign * 0.14,
    0.13,
    0.13,
    0.095,
    0x8a8883,
    dx,
    dz,
  )
}
