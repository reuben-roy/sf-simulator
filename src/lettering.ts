import type { World } from './world'

export type Letter='missing'|'temporary'|'gilded'|'cream'|'blue'|'class'
export const paintColors={
  gilded:['#ffedb1','#ac722b','#fff2a4','#e7ae48','#ffdf75'],
  blue:['#d6f7f6','#67b0c9','#94cde2'],
  cream:['#fff4cf','#f9dc9e','#ffedbe'],
}
export type Finish=keyof typeof paintColors

export function lettering(w:World):Letter {
  if(w.flags.marketLetter==='gilded'||w.flags.marketLetter==='cream'||w.flags.marketLetter==='blue')return w.flags.marketLetter
  if(w.flags.grove?.includes('hooks'))return 'gilded'
  if(w.flags.marketLetter==='class'||w.flags.grove?.includes('letters'))return 'class'
  return w.flags.grove?'temporary':'missing'
}

// The brush exercise and the hanging letter share the same outlines and foil.
export function drawF(c:CanvasRenderingContext2D,finish:Finish,parts=[1,1,1]){
  const strokes=[
    [[20,0],[173,0],[173,55],[154,55],[138,25],[20,25]],
    [[50,83],[119,83],[130,69],[142,69],[142,128],[130,128],[119,105],[50,105]],
    [[11,0],[87,0],[87,14],[71,19],[71,172],[96,177],[96,194],[7,194],[7,178],[28,172],[28,19],[11,14]],
  ]
  const gold=c.createLinearGradient(9,0,115,196)
  const colors=paintColors[finish]
  colors.forEach((t,i)=>gold.addColorStop(i/(colors.length-1),t))
  c.save()
  for(const [i,shape] of strokes.entries()){
    c.save()
    const k=parts[i]
    if(k<1){
      c.beginPath()
      c.rect(-3,-3,i===2?182:183*k,i===2?k*200:203)
      c.clip()
    }
    c.beginPath()
    for(const p of shape)c.lineTo(p[0],p[1])
    c.closePath()
    c.fillStyle=gold
    c.fill()
    c.restore()
  }
  c.restore()
}
