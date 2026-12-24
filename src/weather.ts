import * as T from 'three'
import type {Outdoors} from './outdoors'
import { tod } from './world'

export const conditions=['Local daylight','Marine layer','Pacific rain','Golden hour preview','Rainy night preview','Sunbreak · After the rain'] as const
export type Conditions=0|1|2|3|4|5

// Lighting previews never advance a shift or reset a
// promised meeting. The weather controls are also available when time is paused.
export function lighting(now:number,weather:Conditions,air:Outdoors,sky:T.FogExp2,sun:T.DirectionalLight,light:T.HemisphereLight,baseFog:number){
  const clearing=weather===5
  const t=weather===3?1090:weather===4?1280:clearing?508:tod(now)
  const night=t>=1140||t<375
  const golden=t>1010&&!night
  const low=t<555||t>990
  const morning=t<765
  const rain=weather===2||weather===4
  const mist=weather===1
  const overcast=mist||rain
  const sunrise=morning&&!night&&!overcast&&!clearing?1-T.MathUtils.smoothstep(t,421,510):0
  const dusk=golden?.33:sunrise*.49
  const u=air.uniforms
  sky.density=mist?.0127:rain?.0046:baseFog
  sky.color.setHex(night?0x25384e:mist?0xbac4c9:rain?0x878f9d:golden?0xffd1a6:low?0xe8dfd4:0xd7e2e8)
  u.raining.value=Number(rain)
  u.dampness.value=rain?1:sunrise*.947
  u.cloudCover.value=overcast?1:0
  u.darkness.value=night?1:dusk
  u.sunVector.value.set(morning?.75:-.92,golden?.16:low?.38:.9,morning?-.5:.37).normalize()
  u.skyImage.value=night||golden?air.dusk:t<465?air.dawn:air.clouds
  u.cityImage.value=night?air.light:air.reflection
  u.sunWarmth.value.setHex(night?0x111625:rain?0x686e81:mist?0x858783:golden?0xffbd76:0xffeada)
  sun.color.setHex(night?0xaabfdc:overcast?0xd9e1ec:golden?0xffb274:low?0xffdfb9:0xffedda)
  sun.intensity = night?.285:rain?.64:mist?.71:golden?4.64:low?3.84:3.25
  light.color.setHex(night?0x6887ac:rain?0xb2c6e0:golden?0xd2cdde:0xd8e8ff)
  light.groundColor.setHex(night?0xb18b72:golden?0xe4b693:0xc9c1bc)
  light.intensity=night?.66:overcast?1.73:golden?1.23:1.78
  if(clearing){
    // Low morning sun off the Bay, with streets still holding standing water.
    sky.density=Math.min(baseFog,.00079)
    sky.color.setHex(0xf0daca)
    u.sunVector.value.set(.943,.276,.368).normalize()
    u.sunWarmth.value.setHex(0xffc789)
    u.darkness.value=0
    u.dampness.value=1
    sun.color.setHex(0xffd09a)
    sun.intensity=5.45
    light.color.setHex(0xc5d6f2)
    light.groundColor.setHex(0xe5b896)
    light.intensity=1.78
  }else if(sunrise){
    const altitude=T.MathUtils.clamp((t-378)*.00247,.031,.25)
    sky.density=baseFog<.0003?baseFog+sunrise*.000021:Math.min(.00235,baseFog+.00068*sunrise)
    sky.color.lerp(new T.Color(0xffc593),sunrise)
    u.sunVector.value.lerp(new T.Vector3(.988,altitude,-.138),sunrise).normalize()
    u.sunWarmth.value.lerp(new T.Color(0xffab55),sunrise)
    sun.color.lerp(new T.Color(0xffbe7f),sunrise)
    sun.intensity+=2.48*sunrise
    light.color.lerp(new T.Color(0xb1c5ea),sunrise)
    light.groundColor.lerp(new T.Color(0xe6a87c),sunrise)
    light.intensity-=.42*sunrise
  }
  return night
}
