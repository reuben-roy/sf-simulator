import type {Body} from './lineup'
import {clamp} from './suspension'

export function interiorStyle(body:Body){
  if(body==='electric')return 'electric'
  if(body==='wagon'||body==='sedan'||body==='camper')return 'classic'
  if(body==='pickup'||body==='suv'||body==='truck'||body==='van')return 'utility'
  return 'road'
}
export type Trim=ReturnType<typeof interiorStyle>

export function digitalDashboard(c:CanvasRenderingContext2D,mph:number,gear:string,metres:number,power:number){
  const w=c.canvas.width,h=c.canvas.height
  const gradient=c.createLinearGradient(0,0,0,h)
  gradient.addColorStop(0,'#08131c');gradient.addColorStop(.76,'#162d37');gradient.addColorStop(1,'#091b25')
  c.fillStyle=gradient;c.fillRect(0,0,w,h)
  c.fillStyle='#f6fffe';c.font='500 165px Arial';c.textAlign='center';c.fillText(String(mph),w/2,200)
  c.fillStyle='#aad1dd';c.font='bold 26px Arial';c.fillText('MPH',w/2,245)
  c.font='500 42px Arial'
  for(const [n,i] of ['R','N','D'].map((n,i)=>[n,i] as const)){
    c.fillStyle=gear===n?'#8ff6d5':'#587380';c.fillText(n,116+i*62,180)
  }
  c.fillStyle='#a5beca';c.font='26px Arial'
  c.fillText('TRIP',792,129)
  c.fillStyle='#d7efe9';c.font='500 46px Arial'
  c.fillText((metres/1609.34).toFixed(1)+' mi',792,187)
  c.fillStyle='#39505a';c.fillRect(98,277,796,8)
  const zero=329
  c.fillStyle=power<0?'#5fe6b2':'#d2f7ff'
  c.fillRect(zero,277,Math.round(clamp(power,-1,1)*(power<0?231:565)),8)
  c.fillStyle='#b4d4db';c.fillRect(zero-2,271,4,20)
  c.font='bold 18px Arial'
  c.fillText('REGEN',133,315);c.fillText('POWER',855,315)
}

export function vintageDashboard(c:CanvasRenderingContext2D,mph:number,gear:string,metres:number,rpm:number){
  c.fillStyle='#1c1916';c.fillRect(0,0,992,342)
  c.strokeStyle='#c2b69a';c.lineWidth=4
  c.strokeRect(43,65,906,185)
  c.textAlign='center'
  for(let k=0;k<61;k++){
    const x=76+k*14
    if(k%5===0){
      c.fillStyle='#ffefc5';c.font='bold 33px Arial'
      c.fillText(String(k*2),x,122)
    }
    c.fillStyle=k>43?'#fa854c':'#e8c793';c.fillRect(x-1.5,145,3,k%5===0?55:27)
  }
  c.fillStyle='#f16731';c.fillRect(70+mph*7,82,10,160)
  c.fillStyle='#d2c195';c.font='bold 27px Arial';c.fillText('MPH',492,228)
  c.fillStyle='#e78a44';c.fillText(gear,123,303)
  c.fillStyle='#454236';c.fillRect(329,260,332,63)
  c.fillStyle='#fff1c5';c.font='38px monospace';c.fillText((metres/1609.34).toFixed(1).padStart(7,'0'),496,303)
  c.fillStyle='#e4b270';c.font='23px monospace';c.fillText(Math.round(rpm/50)*50+' RPM',828,302)
}
