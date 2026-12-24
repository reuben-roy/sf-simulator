import {needCloseups,type Pane} from './shop-pixels'
import * as T from 'three'
import {reflectionUniforms} from './street-reflections'
import {officeGlass} from './office-glass'
import {retailShader} from './shop-glass'
import { photo } from './pack'

export type Outdoors = Awaited<ReturnType<typeof outdoors>>

export async function outdoors() {
  const [clouds, dawn, dusk, fog, reflection, light, cracks, tar, normal, cement, plaster, brick, meadow, earth, bark, wood, canopy,beach,ripples] =
    await Promise.all(['clouds','dawn','dusk','overcast','reflections','lights','cracks','tar','tar-normal','cement','plaster','brick','meadow','earth','bark','wood','canopy','beach','ripples'].map(id=>photo(id,!['tar-normal','beach','ripples'].includes(id))))
  for(const t of [clouds,dawn,dusk,fog,reflection,light])t.wrapT=T.ClampToEdgeWrapping
  const uniforms={
    chaseSubject:{value:new T.Vector4(0,0,0,0)},
    oceanTime:{value:0}, dampness:{value:0},raining:{value:0}, cloudCover:{value:0}, darkness:{value:0},
    sunVector:{value:new T.Vector3(0.8,0.5,0.1).normalize()},
    cityImage:{value:reflection},skyImage:{value:clouds}, hazeImage:{value:fog},
    sunWarmth:{value:new T.Color(0xffdaae)},
  }
  return {uniforms, clouds,dawn,dusk,fog,reflection,light,cracks,tar,normal,cement,plaster,brick,meadow,earth,bark,wood,canopy,beach,ripples}
}

export const commonGLSL = `
uniform float oceanTime, raining, darkness, dampness;
uniform vec3 sunVector, sunWarmth;
uniform sampler2D cityImage;
varying vec3 districtPosition;
vec2 polarCity(vec3 r){
  return vec2(.5 + atan(r.z,r.x)*.1591549431,.5 - asin(clamp(r.y,-.9999,.9999))*.318309886);
}
vec3 cityReflection(vec3 dir,float lod) {
  vec3 c=textureLod(cityImage,polarCity(dir),lod).rgb;
  c=mix(c,vec3(dot(c,vec3(.24,.64,.12)))*vec3(.86,.93,1.),raining*.6);
  return c*mix(1.,.15,darkness);
}
`
export function districtShader(s:T.WebGLProgramParametersWithUniforms,air:Outdoors) {
  Object.assign(s.uniforms,air.uniforms)
  // The far and near meshes contain double-sided walls. Bias the lookup
  // toward the light even for faces with the opposite winding.
  s.vertexShader='uniform vec3 sunVector; varying vec3 districtPosition;\n'+s.vertexShader.replace(
    '#include <shadowmap_vertex>',`
    #ifdef HAS_NORMAL
      vec3 originalShadowNormal=transformedNormal;
      if(dot(transformedNormal,mat3(viewMatrix)*sunVector)<0.)transformedNormal=-transformedNormal;
    #endif
    #include <shadowmap_vertex>
    #ifdef HAS_NORMAL
      transformedNormal=originalShadowNormal;
    #endif`).replace(
    '#include <project_vertex>',
    'districtPosition=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>')
  s.fragmentShader=commonGLSL+s.fragmentShader
}
export function facades(m:T.MeshLambertMaterial,air:Outdoors) {
  const reflections=reflectionUniforms()
  const insideShops={value:null as T.Texture|null},paintedSigns={value:null as T.Texture|null},readyShop={value:0}
  let quality=0,requested=0,checking=0,disposed=false
  function load(level:number){
    requested=level
    const size=level===1?'-small':''
    Promise.all([photo('displays'+size),photo('signs'+size)]).then(([inside,signs])=>{
      if(disposed||quality>=level)return
      insideShops.value=inside
      paintedSigns.value=signs
      readyShop.value=1
      quality=level
    }).catch(()=>{if(requested===level){requested=quality;checking=performance.now()+6000}})
  }
  m.addEventListener('dispose',()=>{disposed=true})
  m.onBeforeRender=(renderer,_s,camera,_geometry,obj)=>{
    reflections.select(_geometry)
    const shops=obj.userData.panes as Pane[]|undefined
    if(!shops||disposed||requested>=2)return
    const now=performance.now()
    if(checking>now)return
    checking=now+157
    if(!requested){load(1);return}
    if(!quality||renderer.capabilities.maxTextureSize<3072)return
    const dest=renderer.getRenderTarget()
    const {width,height}=dest||renderer.domElement
    if(needCloseups(shops,camera,width,height))load(2)
  }
  load(1)
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{insideShops,paintedSigns,readyShop,wallMap:reflections.wallMap,wallOrigin:reflections.wallOrigin,
      crackedGlass:reflections.crackedGlass,paneCount:reflections.paneCount})
    districtShader(s,air)
    s.uniforms.plasterMap={value:air.plaster}
    s.uniforms.brickMap={value:air.brick}
    s.fragmentShader=s.fragmentShader.replace('void main() {',officeGlass+'\nvoid main() {')
    s.fragmentShader=retailShader+'uniform sampler2D plasterMap,brickMap;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      bool office=vMapUv.y < -3000.;
      vec2 bayAA=clamp(fwidth(vMapUv)*.48,vec2(.00023),vec2(.4));
      if(!office){
        #include <map_fragment>
      }
      float remote=step(vMapUv.y,-1.)*float(!office);
      float roomLight=0.;
      if(remote>.5){
        float design=floor((vMapUv.y+2048.)/256.);
        vec2 block=floor(vMapUv);
        vec2 ledge=abs(fract(vMapUv)-.5);
        vec2 soft=min(vec2(.3),fwidth(vMapUv)*.38);
        float shade=fract(sin(dot(block,vec2(.4877,1.2)))*177.3);
        float reflection=fract(sin(dot(block*vec2(1.,.03),vec2(.9,.493)))*14.71);
        vec2 opening=design<.5?vec2(.327,.34):design<1.5?vec2(.464,.405):design<2.5?vec2(.368,.48):design<3.5?vec2(.47,.28):vec2(.453,.453);
        float pane=(1.-smoothstep(opening.x-soft.x,opening.x+soft.x+.005,ledge.x))*(1.-smoothstep(opening.y-soft.y,opening.y+soft.y+.005,ledge.y));
        float floorBand=1.-.20*smoothstep(.37,.46,ledge.y);
        vec3 cement=vec3(floorBand)*(.76+shade*.06);
        vec3 curtain=vec3(.071,.105,.146)*(.46+.53*shade+.27*reflection);
        float sunward=max(.0,dot(normalize(districtPosition-cameraPosition),sunVector));
        curtain+=sunWarmth*.24*pow(sunward,13.)*reflection;
        diffuseColor.rgb=mix(cement,curtain,pane);
        roomLight=step(.821,shade)*pane;
      }
      float band=floor(vMapUv.y);
      float shopId=floor(vMapUv.x);
      vec2 local=fract(vMapUv);
      if(band>=3.)diffuseColor.rgb=mix(vec3(.092,.101,.114),shopSign(local,band,shopId),readyShop);
      vec3 albedo=diffuseColor.rgb;
      float strip=floor(fract(vMapUv.y)*8.);
      float glazing=smoothstep(.002,.048,albedo.b-albedo.r)*smoothstep(.02,.14,albedo.b);
      glazing+=.24*(1.-smoothstep(.026,.066,max(albedo.b,albedo.r)));
      bool joinery=band==0.&&(strip==2.||strip==4.||strip==5.||strip==6.);
      if(joinery)glazing*=strip==4.?0.:1.-smoothstep(.035,.096,albedo.r);
      glazing=clamp(glazing,0.,1.);
      vec3 unitNormal=inverseTransformDirection(normalize(vNormal), viewMatrix);
      vec2 uvBrick=vec2(dot(districtPosition.xz,vec2(unitNormal.z,-unitNormal.x)), -districtPosition.y);
      float wear=texture2D(plasterMap,uvBrick*.29).g;
      float distWall=distance(cameraPosition,districtPosition);
      float mortar=band==0. && strip==3. && fract(vMapUv.x)>.5 ? smoothstep(.024,.10,albedo.r-albedo.b):0.;
      vec3 brick=texture2D(brickMap,uvBrick/3.5).rgb;
      vec3 finish=mix(vec3(.86),vec3(.24+wear*2.5),.84);
      float hearth=joinery?0.:smoothstep(.11,.29,albedo.r-albedo.b)*(1.-mortar);
      if(joinery&&strip!=4.)finish=mix(finish,vec3(.965),.61);
      diffuseColor.rgb=mix(albedo*finish,brick*vec3(2.05,2.5,3.3),mortar);
    `).replace('#include <opaque_fragment>',`
      vec3 eye=normalize(districtPosition-cameraPosition);
      float incidence=1.-abs(dot(eye,unitNormal));
      vec3 R=reflect(eye,unitNormal);
      R.y+=.013*sin(districtPosition.y*.75+sin(districtPosition.x*.67));
      vec3 reflected=cityReflection(R,1.+min(4.,distWall*.026));
      vec3 window=outgoingLight*(.72-.22*incidence)+reflected*(.20+pow(incidence,3.)*.64);
      if(office) outgoingLight=officeFinish(outgoingLight,eye,unitNormal,vMapUv,distWall,bayAA,wear,brick);
      else outgoingLight=mix(outgoingLight,window,glazing);
      outgoingLight+=darkness*(hearth+roomLight*.52)*vec3(1.42,.70,.24);
      if(band==2.)outgoingLight=windowDisplay(local,shopId,eye,unitNormal,reflected,distWall,darkness);
      if(band>=3.)outgoingLight=min(outgoingLight*.552,albedo*.917)+albedo*(.211+darkness*.315+float(band>=5.)*.524);
      #include <opaque_fragment>`)
  }
  return m
}
