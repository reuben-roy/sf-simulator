import {needCloseups,type Pane} from './shop-pixels'
import * as T from 'three'
import {reflectionUniforms} from './street-reflections'
import {homeShader} from './home-glass'
import {officeGlass} from './office-glass'
import {retailShader} from './shop-glass'
import {shopRow} from './shop-panes'
import { photo } from './pack'
import {shopPhotos,stageShopTextures} from './shop-upload'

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
export function facades(m:T.MeshLambertMaterial,air:Outdoors,aimView?:T.PerspectiveCamera) {
  const reflections=reflectionUniforms()
  const insideShops={value:null as T.Texture|null},paintedSigns={value:null as T.Texture|null},readyShop={value:0}
  const homeDepth={value:null as T.Texture|null},homesReady={value:0}
  let quality=0,requested=0,checking=0,disposed=false
  photo('home-depth').then(map=>{
    if(disposed)return
    homeDepth.value=map
    homesReady.value=1
  }).catch(()=>{/* Retain the frontage texture when the optional projection is unavailable. */})
  let release:(()=>void)|undefined
  function load(renderer?:T.WebGLRenderer){
    const level=renderer?2:1
    requested=level
    function apply(inside:T.Texture,signs:T.Texture){
      insideShops.value=inside
      paintedSigns.value=signs
      readyShop.value=1
      quality=level
    }
    function retry(){
      requested=quality
      checking=performance.now()+6000
    }
    if(renderer){
      shopPhotos().then(maps=>{
        if(!disposed)release=stageShopTextures(renderer,maps,apply,retry)
      }).catch(retry)
    }else{
      Promise.all([photo('displays-small'),photo('signs-small')]).then(maps=>{
        if(!disposed)apply(...maps)
      }).catch(retry)
    }
  }
  m.addEventListener('dispose',()=>{disposed=true;release?.();release=undefined})
  m.onBeforeRender=(renderer,_s,camera,_geometry,obj)=>{
    reflections.select(_geometry)
    const shops=obj.userData.panes as Pane[]|undefined
    if(!shops||disposed||requested>=2)return
    const now=performance.now()
    if(checking>now)return
    checking=now+157
    if(!requested){load();return}
    if(!quality||renderer.capabilities.maxTextureSize<3072)return
    const dest=renderer.getRenderTarget()
    const {width,height}=dest||renderer.domElement
    if(aimView?.visible){
      aimView.updateProjectionMatrix()
      aimView.updateMatrixWorld()
      camera=aimView
    }
    if(needCloseups(shops,camera,width,height))load(renderer)
  }
  load()
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{homeDepth,homesReady,insideShops,paintedSigns,readyShop,wallMap:reflections.wallMap,wallOrigin:reflections.wallOrigin,
      crackedGlass:reflections.crackedGlass,paneCount:reflections.paneCount})
    districtShader(s,air)
    s.uniforms.plasterMap={value:air.plaster}
    s.uniforms.brickMap={value:air.brick}
    s.fragmentShader=s.fragmentShader.replace('void main() {',officeGlass+retailShader+homeShader+'\nvoid main() {')
    s.fragmentShader='uniform sampler2D plasterMap,brickMap;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      bool office=vMapUv.y < -3000.;
      vec2 bayAA=clamp(fwidth(vMapUv)*.48,vec2(.00023),vec2(.4));
      bool displayGlass=vMapUv.y>=${shopRow}.;
      vec2 paneAA=clamp(fwidth(vColor.rg)*.48,vec2(.00023),vec2(.4));
      if(!office&&!displayGlass){
        #include <map_fragment>
      }
      float remote=step(vMapUv.y,-1.)*float(!office);
      float roomLight=0.;
      if(remote>.5){
        vec2 block=floor(vMapUv);
        vec2 ledge=abs(fract(vMapUv)-.5);
        float shade=bayHash(block);
        float pane=bevelBox(ledge,vec2(.327,.34),bayAA);
        float floorBand=1.-.20*smoothstep(.37,.46,ledge.y);
        vec3 cement=vec3(floorBand)*(.76+shade*.06);
        vec3 curtain=vec3(.071,.105,.146)*(.46+.69*shade);
        diffuseColor.rgb=mix(cement,curtain,pane);
        roomLight=step(.821,shade)*pane;
      }
      float band=floor(vMapUv.y);
      float shopId=floor(vMapUv.x);
      vec2 local=fract(vMapUv);
      if(band>=3.&&!displayGlass)diffuseColor.rgb=mix(vec3(.092,.101,.114),shopSign(local,band,shopId),readyShop);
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
      if(office||displayGlass){
        vec3 street=reflectedBlock(eye,unitNormal,floor(vMapUv),displayGlass?vColor.rg:local,displayGlass?paneAA:bayAA,distWall);
        if(office)outgoingLight=officeFinish(outgoingLight,eye,unitNormal,vMapUv,distWall,bayAA,wear,brick,street);
        else outgoingLight=windowDisplay(vMapUv,vColor.rgb,paneAA,eye,unitNormal,distWall,darkness,street);
      }else{
        outgoingLight=mix(outgoingLight,window,glazing);
        outgoingLight+=darkness*(hearth+roomLight*.52)*vec3(1.42,.70,.24);
        if(homesReady>.5 && band==0. && (strip<2. || strip==7.) && distWall<104.){
          outgoingLight=residentialWindow(outgoingLight,eye,unitNormal,reflected,vMapUv,bayAA,distWall);
        }
      }
      if(band>=3.&&!displayGlass)outgoingLight=min(outgoingLight*.552,albedo*.917)+albedo*(.211+darkness*.315+float(band>=5.)*.524);
      #include <opaque_fragment>`)
  }
  return m
}
