import * as T from 'three'
import { Form,tau } from './workshop'


// The body and head each occupy a separate region of the packed UV sheet.
// Base coordinates are the original bind pose, so markings stay attached
// to the fabric on the animated figure and in the roster portraits.
type Look={cloth?:number; tint?:number; hair?:number; gray?:number; tone?:number}
const looks:Record<number,Look>={
  [-19]:{cloth:0x202f42,tint:1.1,gray:.4},
  1:{cloth:0x405875},
  2:{cloth:0xe8ad53,tint:3.8,tone:0x985e46,hair:0x201a1b},
  3:{cloth:0x235b4f,tint:2.45,hair:0x271f21,gray:.06},
  4:{cloth:0x994127,tint:2.1,hair:0x33202a,tone:0xe1ad8e},
  5:{hair:0xd8b977},
  6:{gray:.82},
  7:{cloth:0x83332c,tone:0xeac19d},
  8:{tone:0x76442e},
  9:{cloth:0x733632,gray:.32,tone:0xe0ae84,tint:1.6},
  10:{cloth:0x445369,gray:.62},
  11:{cloth:0x345475,tint:1.5},
  12:{cloth:0x342328,tone:0xb68260,hair:0x181316},
  13:{tone:0xd8ad90},
  15:{cloth:0x9f2240,tint:1.4,tone:0x8d5543,hair:0x81322b},
  16:{tone:0xaa6e58},
  17:{cloth:0x7e5876,tone:0xca926b,hair:0x2f1b1e},
  18:{cloth:0x394e61},
  19:{cloth:0x34857e,tint:3.5,tone:0xc08663,gray:.21},
  20:{gray:.53},
  21:{hair:0x8767a8},
  22:{cloth:0x75442e,tone:0xc7906e,hair:0x262123},
  23:{cloth:0xd5c9b0,tone:0xd59976},
  24:{cloth:0x525e58,gray:.23,tone:0xe0bb94},
  25:{cloth:0x272a30,tint:2.,tone:0xd6ac91},
  26:{gray:.64,cloth:0x927263,tone:0xeac5a4},
  27:{cloth:0x32604d,tint:1.4},
  28:{cloth:0x7b2938,tone:0xdba786,gray:.23},
  29:{cloth:0x5f4541,tint:1.6,tone:0xbd8f71},
  30:{cloth:0x724a75,hair:0x25161a,tone:0xf0c9b5},
  31:{cloth:0x162c46,tint:1.4,gray:.22,tone:0x955b45},
  33:{cloth:0x739cb2,tone:0xbf8a61},
  34:{cloth:0x334d5a},
  35:{cloth:0xc36530,tint:1.65},
  37:{cloth:0x524c51,tint:3.82,tone:0xc8937c,gray:.12},
  38:{cloth:0x75584b,tone:0xbd835e},
  39:{cloth:0x702731,gray:.59},
  40:{cloth:0xa18868,tint:3.97,tone:0xa06450},
  41:{tone:0xe6c7ad,cloth:0x354b55,tint:1.6},
  42:{hair:0xb72c28,cloth:0x9d1433,tint:3.9}
}
export function wardrobe(id:number,material:T.MeshLambertMaterial,male:boolean,kitchen=false,formal=false) {
  const look=looks[id]??{}
  if(id<0&&id!==-19&&id!==-20&&!kitchen&&!formal)return
  material.customProgramCacheKey=()=> 'wardrobe'
  material.onBeforeCompile=s=>{
    s.uniforms.characterNumber={value:id}
    s.uniforms.formal={value:formal?1:0}
    s.uniforms.cook={value:kitchen?1:0}
    s.uniforms.coat={value:new T.Color(look.cloth??0).multiplyScalar(look.tint??1)}
    s.uniforms.shadeHair={value:new T.Color(look.hair??0)}
    s.uniforms.tone={value:new T.Color(look.tone??0xffffff)}
    s.uniforms.style={value:new T.Vector4(look.gray??0,male?1:0,id===19?1:0,id===9?1:0)}
    s.vertexShader='varying vec3 actorPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      actorPoint=position;
    `)
    s.fragmentShader='varying vec3 actorPoint;uniform vec3 coat,shadeHair,tone;uniform float characterNumber,cook,formal;uniform vec4 style;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 Al=diffuseColor.rgb;
      float luminance=dot(Al,vec3(.26,.63,.11));
      float head=step(.59998,vMapUv.x);
      float strands=head*step(.50,vMapUv.y);
      float warm=smoothstep(.008,.055,Al.r-Al.g)*smoothstep(-.009,.029,Al.g-Al.b);
      float soft=1.-smoothstep(.014,.088,luminance);
      float hands=smoothstep(.415,.588,abs(actorPoint.x));
      float neck=(1.-smoothstep(.069,.227,abs(actorPoint.x)))*smoothstep(1.16,1.37,actorPoint.y);
      float skin=max(head,max(neck,hands))*warm*(1.-strands);
      vec3 pigment=mix(vec3(1.),tone*vec3(1.33,2.48,3.61),1.-step(.99,tone.g));
      diffuseColor.rgb*=mix(vec3(1.),pigment,skin);
      float edge=abs(actorPoint.x)+max(0.,1.6-actorPoint.y)*.11;
      float line=step(1.639+style.y*.069,actorPoint.y)+step(.069,edge);
      float curls=max(strands,head*clamp(line,0.,1.)*(1.-warm*.85)*soft);
      if(characterNumber==12.){
        float fringe=actorPoint.y-.36*actorPoint.x;
        curls=max(curls,head*max(smoothstep(1.627,1.643,fringe),smoothstep(.068,.079,edge)*step(1.47,actorPoint.y)));
      }
      if(dot(shadeHair,shadeHair)>.0002){
        vec3 colour=shadeHair*clamp(.14+luminance*8.,.13,2.76);
        diffuseColor.rgb=mix(diffuseColor.rgb,colour,curls*(characterNumber==12.?.94:.82));
      }
      float silver=fract(sin(dot(floor(vMapUv*vec2(1160.,35.)),vec2(17.13,9.22)))*423.61);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18+luminance)*vec3(.99,.971,.94),curls*style.x*(.46+silver*.71));
      float fabric=(1.-head)*(1.-skin)*step(vMapUv.y,.7499)*smoothstep(.71,.92,actorPoint.y);
      if(dot(coat,coat)>.0001){
        vec3 dye=coat*(.139+1.9*luminance);
        float amount=fabric*(1.-smoothstep(.66,.984,luminance)*.43);
        diffuseColor.rgb=mix(diffuseColor.rgb,dye,amount*.87);
      }
      if(characterNumber==-20.){
        float x=abs(actorPoint.x),y=actorPoint.y;
        float shell=(1.-head)*(1.-skin)*step(.155,y)*(1.-step(1.51,y));
        float stripe=max(step(abs(y-.36),.036),step(abs(y-1.054),.047));
        stripe=max(stripe,step(abs(x-.124),.024)*step(1.08,y)*step(y,1.425));
        stripe=max(stripe,step(abs(x-.48),.032)*step(1.24,y));
        vec3 canvas=mix(vec3(.03,.042,.059),vec3(.179,.132,.061),step(.78,y));
        vec3 reflective=mix(vec3(1.,.748,.085),vec3(.87,.915,.83),step(abs(y-1.054),.016));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(canvas*(.61+2.46*luminance),reflective,stripe),shell);
      }
      if(formal>.5){
        float bodyOnly=1.-head;
        if(characterNumber==-4.){
          float gown=bodyOnly*(1.-smoothstep(.01,.064,Al.r-Al.g))*step(abs(actorPoint.x),.32);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.99,.912,.79)*(.36+1.92*luminance),gown);
        }else if(characterNumber==-6.){
          float tunic=bodyOnly*(1.-step(1.49,actorPoint.y))*step(.389,actorPoint.y)*(1.-smoothstep(.484,.589,abs(actorPoint.x)));
          vec3 color=vec3(.071,.362,.308)*(.26+2.33*luminance);
          diffuseColor.rgb=mix(diffuseColor.rgb,color,tunic);
        }else if(characterNumber<0.){
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.024,.062,.115)*(.26+2.3*luminance),fabric*.79);
        }
      }
      if(cook>.5){
        float x=abs(actorPoint.x);
        float y=actorPoint.y-style.y*.071;
        float chest=step(x,.155)*step(.71,y)*(1.-step(1.35,y));
        float tie=step(abs(x-.113),.017)*step(1.315,y)*(1.-step(1.457,y));
        float sash=step(abs(y-1.014),.028)*step(x,.245);
        float body=step(.68,y)*(1.-step(1.036,y))*step(x,.212);
        float front=clamp(max(max(chest,body),max(tie,sash)),0.,1.)*(1.-head);
        float seam=smoothstep(.901,.97,sin(actorPoint.x*257.));
        vec3 navy=vec3(.019,.046,.063)*(.99+.37*luminance+.49*seam);
        if(y>1.236&&y<1.274&&actorPoint.x>.029&&actorPoint.x<.095)navy=vec3(.65,.437,.222);
        if(y>.966&&y<.975)navy*=.58;
        vec3 shirt=mix(diffuseColor.rgb,vec3(.64,.608,.504)*(.61+luminance),fabric*.89);
        diffuseColor.rgb=mix(shirt,navy,front);
      }
      if(style.z>.5||style.w>.5){
        vec2 st=actorPoint.xy*vec2(43.,31.);
        vec2 xy=fract(st)-.5;
        float splat=fract(sin(dot(floor(st),vec2(42.32,4.41)))*1923.2);
        float mark=(1.-smoothstep(.013,.047+.20*splat,length(xy)))*step(.886,splat);
        vec3 spot=mix(vec3(.92,.58,.18),vec3(.89,.94,.87),step(.94,splat));
        diffuseColor.rgb=mix(diffuseColor.rgb,spot,fabric*mark*.82);
      }
    `)
  }
}

// Rigid accessories inherit the baked head pose, including when the person
// is looking over a shoulder, on a bike or seated.
export function headwear(id:number,male:boolean,kitchen=false) {
  const f=new Form()
  const top=male?1.59:1.52,z=male?.012:-.056
  if(kitchen&&id<0){
    const at=(t:number,u:number,r:number):[number,number,number]=>[.108*r*Math.sin(t*tau),top+(male?.119:.124)+u,z+.003+.125*r*Math.cos(t*tau)]
    f.grid(36,10,(t,v)=>at(t,.111*v,1.089-.052*v),0xfff3d6)
    f.grid(36,3,(t,v)=>at(t,.111+.009*v,1.037*(1-v)),0xd6cdb6)
    for(const u of [.003,.03])f.line(38,t=>at(t,u,1.091),.0037,0x1c2f3b,6)
  }
  if(id===-20){
    const cap=top+.135
    const yellow=0xf9bc32
    const at=(u:number,h:number,r:number):[number,number,number]=>[.121*Math.cos(u*tau)*r,cap+h,z+.142*Math.sin(u*tau)*r]
    f.grid(30,9,(u,v)=>at(u,.106*Math.sin(1.57*v),Math.cos(1.57*v)),yellow)
    f.grid(30,4,(u,v)=>at(u,.013*v-.008,1.02),0x343438)
    f.grid(32,6,(u,v)=>at(u,-.012-.028*v+.025*v*Math.sin(u*tau),1+.35*v),yellow)
    f.line(36,t=>at(t,.032,.971),.0068,0xffeed5,6)
    for(const sign of [-1,1])f.line(20,t=>[.031*sign,cap+.11*Math.sin(Math.PI*t),z+.137*Math.cos(Math.PI*t)],.008,yellow,6)
    f.box([0,cap+.032,z+.14],[.069,.072,.013],0x322621)
    f.box([0,cap+.031,z+.148],[.038,.02,.006],0xffdec4)
  }
  if(id===19||id===20||id===-19){
    const crown=id===-19?0x14243e:id===19?0xbe5525:0x514739
    const at=(t:number,k:number,r:number):[number,number,number]=>[r*.098*Math.cos(t*tau),top+(male?.146:.124)+k+r*.018*Math.sin(t*tau),z+.014+r*.121*Math.sin(t*tau)]
    f.grid(42,13,(u,v)=>at(u,(male?.088:.093)*Math.sin(1.5708*v),Math.cos(1.5708*v)),crown)
    f.grid(50,4,(u,v)=>at(u,-.028+.056*v,1.04+.034*Math.sin(v*Math.PI)),crown)
    for(let j=0;j<79;j++)f.line(6,u=>at(j/79,-.023+.049*u,1.049+.03*Math.sin(u*Math.PI)),.00158,id===19?0x983a17:0x242829,4)
    if(id===-19){
      f.oval([0,top+.143,z+.098],[.111,.014,.087],0x111417,[.14,0,0])
      f.oval([0,top+.178,z+.143],[.022,.018,.004],0xdcac52,[.13,0,0])
      f.line(36,u=>at(u,-.004,1.096),.0045,0xad8644,7)
    }
    if(id===20)f.oval([0,top+.152,z+.106],[.096,.009,.064],crown,[.21,0,0])
    if(id===19)f.box([0,top+.153,z+.143],[.037,.029,.004],0xe3d7bf,[.15,0,0])
    if(id===19)f.box([0,top+.152,z+.146],[.021,.004,.001],0x414039)
  }
  if([5,10,22,25,28,30,38].includes(id)){
    const color=id===10?0x772920:id===22||id===28?0xb38c58:0x282329
    const y=top+(male?(id===5?.102:.092):.082)
    const a=(val:number)=>Math.sign(val)*Math.pow(Math.abs(val),id===5?.87:.648)
    for(const side of [-1,1]){
      f.line(32,u=>[side*.0331+.027*a(Math.cos(u*tau)),y+.0175*a(Math.sin(u*tau)),z+.12-.009*Math.cos(u*tau)*side],.00173,color,5)
      f.rod([side*.06,y+.004,z+.111],[side*.082,top+.08,z+.004],.0021,color,6)
    }
    f.rod([-.009,y+.004,z+.128],[.009,y+.004,z+.128],.00176,color,6)
  }
  if([2,9,12,15,42].includes(id)){
    const r=id===2?.015:.012
    for(const side of [-1,1])f.line(22,u=>[side*(.078+Math.cos(u*tau)*r),top+.016+Math.sin(u*tau)*r,z+.022],.00165,id===15?0xd9d9d4:0xeab860,6)
  }
  if(!(kitchen&&id<0)&&![-20,-19,2,5,9,10,12,15,19,20,22,25,28,30,38,42].includes(id))return
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  const mesh=f.mesh(mat,'accessories')
  mesh.matrixAutoUpdate=false
  return mesh
}

export function sleeve(id:number){
  const suit=looks[id]
  const tone=suit?.tone??([8,13,31].includes(id)?0x925741:id===18?0x9e624c:0xd49978)
  return {tone,cloth:suit?.cloth??0x364549}
}
