import type {World} from './world'

export type Cut=[number,number,number,number]
export type Bake={cut:Cut[];heat:number;oblong:boolean}
const letters='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_'
export const limit=16
export const shades=['Honey','Chestnut','Dark']
export const patterns:Record<string,Cut[]>={
  Ear:[[-.646,.547,.53,-.684]],
  Cross:[[-.481,-.397,.48,.413],[-.497,.418,.483,-.43]],
  Wheat:[[-.408,.698,.412,-.699],[-.203,.342,-.528,.084],[-.044,.084,-.389,-.18],[.137,-.178,-.2,-.44],[.274,-.51,-.01,-.693],[-.182,.367,.247,.477],[.014,.063,.427,.148],[.187,-.201,.583,-.139]],
  Diamond:[[-.718,.2,.188,-.71],[-.18,.713,.71,-.18],[-.715,-.184,.18,.715],[-.18,-.716,.73,.182]]
}

export function encodeBake({heat,oblong,cut}:Bake){
  if(!Number.isInteger(heat)||!shades[heat]||cut.length<1||cut.length>limit)throw Error('Check the loaf.')
  let s=(oblong?'o':'r')+heat
  for(const p of cut){
    if(p.some(n=>!Number.isFinite(n)||Math.abs(n)>1))throw Error('Use the surface of the dough.')
    s+=p.map(n=>letters[Math.round((n+1)*31.5)]).join('')
  }
  decodeBake(s)
  return s
}
export function decodeBake(code:string):Bake{
  if(!/^[or][012](?:[a-zA-Z0-9_-]{4}){1,16}$/.test(code))throw Error('Check the loaf.')
  const cut:Cut[]=[]
  for(let i=2;i<code.length;i+=4){
    const p=Array.from(code.slice(i,i+4),n=>letters.indexOf(n)/31.5-1) as Cut
    const [a,b,c,d]=p
    if(Math.hypot(a,b)>1||Math.hypot(c,d)>1||Math.hypot(a-c,b-d)<.066)
      throw Error('Score the surface of the dough.')
    cut.push(p)
  }
  return {heat:Number(code[1]),oblong:code[0]==='o',cut}
}
export function atWindow(w:World){
  const loaf=w.flags.breadWindow
  if(!loaf)return
  const [code,id,when]=loaf.split(':')
  if(w.now-Number(when)>=1440)return
  return {code,id:Number(id),when:Number(when)}
}
export const windowCard='Early Bird window card'
export const takeHome='A loaf from Early Bird'
export function recipeFor(w:World,item:string,id=w.lead){
  const category=item===takeHome?'loaf':item===windowCard?'label':null
  if(!category)return
  const code=w.flags[category+id]
  if(!code)return
  return {code,when:w.people[id].marks[category]}
}
