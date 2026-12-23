import {type Challenge,clamp,mix,pad,smooth,turf} from './fetch'
import {rest,runPose} from './pursuit'
import type {V} from './geometry'

export const lawn=-.075

export function runners(r:Challenge,index:number,aspect:number){
  const at=runPose(r,index)
  if(r.stage==='aim'||r.stage==='run'&&r.t<0){
    const a=r.stage==='aim'?1:1-smooth(r.t,-46,0)
    at.d+=.596*a
    at.u+=(index?.077:-.08)*a
    at.pose.raise+=.184*a
  }
  if(aspect<.91&&(r.stage==='pick'||r.stage==='home')){
    at.u=(index?1:-1)*(aspect<.665?.177:.271)
    const main=index===(r.stage==='pick'?r.toss.favorite:r.shot.lead)
    at.d=main?-.047:.133
    at.facing=(index?1:-1)*(Math.PI-.162)
    at.pose.look=at.pose.look*.46
  }
  return at
}
export function followRace(r:Challenge,poses:ReturnType<typeof rest>[],aspect:number,t:number){
      const shotAt=(eye:V,look:V,fov:number)=>({eye:pad(...eye),look:pad(...look),fov,position:[u,y,d] as V,caught,moment,spin:mix(a.spin,b.spin,time)})
      const portrait=aspect<.91,narrow=aspect<.665,vertical=aspect<1.14
      const small=portrait?Math.min(1.42,.76/aspect):1
      const width=narrow?1.09:1
      const {shot}=r
      const {flight,first,end,lead}=shot
      const moment=r.stage==='home'?end+241:r.stage==='run'?r.t:0
      const caught=moment-end

      const tick=clamp(moment,0,end)
      const a=flight[Math.floor(tick)],b=flight[Math.ceil(tick)]
      const time=tick%1
      const d=mix(a.d,b.d,time),u=mix(a.u,b.u,time),y=mix(a.y,b.y,time)+lawn
      const groundAt=turf(u,d)
      const stage=r.stage
      if(stage==='pick'||stage==='home'){
        const chosen=stage==='home'?lead:r.toss.favorite
        const subject=poses[chosen]
        const center=portrait?subject.u*.158:subject.u*(stage==='home'?.57:.151)
        const wide=narrow?1.399*Math.max(1,.458/aspect):portrait?1.352:1.296
        const lower=stage==='home'&&!portrait?-.143:0
        return shotAt([.036*Math.sin(t*.887)+center-(portrait?.015:.176),.307+.014*Math.sin(t*.782),-wide+lower],
          [center,narrow?.074:.093,.02+lower],narrow?59:portrait?52:42)
      }else if(stage==='aim'||moment<10){
        const aiming=stage==='aim'?1:1-smooth(moment,-32,8)
        const bearing=r.toss.aim/15
        return shotAt([narrow?-.069:-.311,1.076+.119*aiming,narrow?-1.379:-1.275],
           [bearing*(narrow?.353:.49),(portrait?.022:.174)+.037*aiming,1.817],portrait?88:76)
      }else{
        const runner=poses[lead],other=poses[1-lead]
        const midway=mix(runner.u,other.u,.414)
        const z=mix(runner.d,other.d,vertical?.146:.377)
        const low=1-smooth(Math.abs(caught),17,72)
        const atBounce=1-smooth(Math.abs(moment-first),8,55)
        const approach=smooth(caught,24,71)
        const framing=mix(2.128,1.628,low)*width*(narrow?1.272:1)
        const cameraU=mix(midway,runner.u,low)-framing
        const q=mix(z,runner.d,low)
        const safe=mix(-1.399,.02,low)
        const hd=low*.24+.374+.22*atBounce
        if(caught<42){
          const gaze=mix(.361+.121*atBounce,.175+.45*(y-groundAt),low)
          return shotAt([cameraU,hd,q+safe+.19*approach],
            [mix(midway,runner.u,low),gaze-.176,q+(vertical?.083:.176)+(vertical?.092:.19)*atBounce],(narrow?70:vertical?58:51)-low*(vertical?7:9.5))
        }else{
          const toward=smooth(caught,42,88)
          const long=Math.min(1,runner.d/3.34)
          const far=vertical?1.878*small:1.339
          return shotAt([mix(cameraU,runner.u-.219*long,toward),mix(hd,.319,toward),q+mix(safe,-far,toward)],
            [mix(midway,runner.u,.76),.143+.127*long,q+.142],narrow?70:vertical?57:46)
        }
      }
}
