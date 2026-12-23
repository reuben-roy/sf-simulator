import * as T from 'three'
import {districtShader,type Outdoors} from './outdoors'
import {marketTrees,palms,missionCorner,circle,shaft,streetSeats} from './plaza'
import {Form,type Finishes,type Finish} from './workshop'
import {ground,seeded} from './terrain'
import type {Batch,V} from './geometry'
import {tree,palm} from './trees'
import type {Furniture} from './streetscape'

export const level=(x:number,z:number)=>ground(...missionCorner.at(x,z))+.168
export const high=(x:number,z:number,y:number):V=>[x,level(x,z)+y,z]

export function plazaTrees(m:Batch,furniture:Furniture[],x:number,z:number){
  if(Math.hypot(x-missionCorner.cx,z-missionCorner.cz)>214)return
  const r=seeded(4718)
  for(const [a,b,h] of marketTrees)tree(m,...missionCorner.at(a,b),r,true,undefined,h)
  for(const [a,b] of palms)palm(m,...missionCorner.at(a,b),11+r()*5.4)
  for(const [a,b] of streetSeats)furniture.push({type:'seat',name:'A seat on the plaza',p:missionCorner.at(a,b+.12)})
}

function pavement(air:Outdoors){
  const mat=new T.MeshLambertMaterial({map:air.cement,side:T.DoubleSide})
  mat.onBeforeCompile=s=>{
    districtShader(s,air)
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=vMapUv;
      vec2 brick=(p*mat2(.707,.707,.707,-.707))*vec2(3.276,6.553);
      brick.x+=step(.5,fract(brick.y*.5))*.5;
      vec2 edge=vec2(.5)-abs(fract(brick)-.5);
      vec2 aa=fwidth(brick);
      vec2 bevel=smoothstep(vec2(.013,.026)-aa*.47,vec2(.025,.05)+aa*.44,edge);
      float mortar=mix(.45,1.,bevel.x*bevel.y);
      float tint=fract(sin(dot(floor(brick),vec2(12.9898,78.233)))*43758.543);
      vec3 raw=texture2D(map,p*.23).rgb;
      float grit=dot(raw,vec3(.46,1.1,.321));
      float ragged=texture2D(map,p*.068).r;
      vec3 tile=mix(vec3(.277,.105,.069),vec3(.477,.242,.167),tint);
      float border=min(min(abs(p.x),abs(p.y))-9.65,abs(p.x)>41.?0.:4.);
      float orbit=p.x<0.?length(p-vec2(${circle.x},${circle.z})):max(abs(p.x-${shaft.x})-.953,abs(p.y+${-shaft.z}));
      float inset=1.-smoothstep(.12,.16,abs(orbit-(p.x<0.?9.74:6.138)));
      float lightBand=1.-smoothstep(.11,.129,abs(border-1.437));
      float line=max(inset,lightBand);
      tile=mix(tile,vec3(.657,.561,.422),line);
      vec2 seam=abs(fract((p+2.15)*.394)-.5);
      float join=1.-smoothstep(.0,.011+length(fwidth(seam))*.45,min(seam.x,seam.y));
      vec3 slab=vec3(.529,.521,.456)*(1.-join*.44);
      float inTile=smoothstep(.077,.103,border)*(1.-smoothstep(38.4,38.52,max(abs(p.x),abs(p.y))));
      float contact=smoothstep(.0,.77,orbit-(p.x<0.?7.58:4.87));
      diffuseColor.rgb=mix(slab,tile*mortar,inTile)*(.61+grit*.586)*(.736+ragged*.692)*(.54+.46*contact);
      diffuseColor.rgb*=1.-dampness*.39;
    `).replace('#include <opaque_fragment>',`
      vec3 v=normalize(districtPosition-cameraPosition);
      vec3 r=reflect(v,vec3(0.,1.,0.));
      outgoingLight+=cityReflection(r,1.4+3.7*(1.-dampness))*(.018+dampness*.29)*(.37+pow(1.-abs(v.y),4.));
      outgoingLight+=sunWarmth*pow(max(0.,dot(r,sunVector)),122.)*(.115+.31*dampness);
      #include <opaque_fragment>`)
  }
  return mat
}

export function brickCourt(root:T.Group,air:Outdoors,kit:Finishes){
  const surface=new Form(),f=new Form()
  const concrete:Finish=[0xada294,-.183],rail:Finish=[0x455150,.54]
  for(const sign of [-1,1]){
    const w=sign===1?37.74:41.023
    const x=(u:number)=>sign*(7.933+(w-7.933)*u),z=(v:number)=>-sign*(7.946+33.098*v)
    surface.grid(23,24,(u,v)=>high(x(u),z(v),-.005),0xffffff,(u,v)=>[x(u),z(v)])
  }
  for(const [x,z] of [...marketTrees,...palms]){
    const y=level(x,z)
    f.box([x,y+.012,z],[1.47,.029,1.47],0x39312b)
    for(const s of [-1,1]){
      f.box([x+s*.741,y+.041,z],[.093,.127,1.573],concrete)
      f.box([x,y+.041,z+s*.741],[1.44,.129,.087],concrete)
    }
    for(let i=-6;i<=6;i++){
      const stop=Math.abs(i)<4?.392:0
      for(const dir of [-1,1])
        f.box([x+dir*(.738+stop)*.5,y+.04,z+i*.111],[.738-stop,.041,.056],rail)
    }
  }
  for(const [x,z] of streetSeats){
    const h=level(x,z)
    for(const k of [-1.13,0,1.13]){
      f.box([x+k,h+.14,z],[.129,.546,.592],0x635e57)
      f.rod([x+k,h+.231,z-.182],[x+k,h+.965,z-.384],.04,rail)
      f.rod([x+k,h+.448,z+.267],[x+k,h+.662,z+.217],.032,rail)
      f.rod([x+k,h+.662,z+.217],[x+k,h+.642,z-.322],.027,rail)
    }
    for(let j=0;j<5;j++){
      f.box([x,h+.411+j*.006,z-.189+j*.111],[2.671,.069,.1],[j%2?0x8e6146:0xab7455,-2])
      if(j<4)f.box([x,h+.563+j*.115,z-.248-j*.032],[2.671,.095,.069],[j%2?0xbb7958:0x936143,-2],[-.245,0,0])
    }
  }
  root.add(surface.mesh(pavement(air),'Brick plaza',false),f.mesh(kit.paint,'Ironwork and benches'))
}
