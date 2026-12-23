export const inscriptions=[
  'There was one empty seat next to me.',
  'I tried to draw the wind. I got the boat instead.',
  'I made this for you. Keep it somewhere you’ll see it.',
  'Thank you. I’ve been meaning to say that for a while.',
] as const
export const pigments=[
  ['Cerulean','#398aba'],['Jade','#167e7d'],['Persimmon','#d14e32'],
  ['Yellow ochre','#dea041'],['Wisteria','#8666aa'],['Indigo','#1c3654'],['Meadow','#819036']
] as const
export const washes=['Sky','Island','Water','Ferry'] as const
export type Mark={x:number;y:number;ink:number;join:boolean}
export type Painting={layers:number[];pen:Mark[];plain:boolean}
export const maxMarks=54
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const validHue=(c:number)=>Number.isInteger(c)&&!!pigments[c]
const unit=(v:number)=>Math.min(127,Math.max(0,Math.round(v*127)))
export function packCard(art:Painting){
  if(!art.plain&&(art.layers.length!==4||art.layers.some(n=>!validHue(n))))throw Error('Finish all four washes.')
  if(art.pen.length>maxMarks||art.plain&&!art.pen.length)throw Error('No room for another mark.')
  let code=art.plain?'----':art.layers.join('')
  for(const [i,p]of art.pen.entries()){
    if(!validHue(p.ink)||p.join&&(!i||p.ink!==art.pen[i-1].ink)||![p.x,p.y].every(n=>Number.isFinite(n)&&n>=0&&n<=1))throw Error('Invalid brush mark.')
    const n=(p.ink<<15)|(Number(p.join)<<14)|(unit(p.x)<<7)|unit(p.y)
    code+=alphabet[n>>12]+alphabet[(n>>6)&63]+alphabet[n&63]
  }
  return code
}
export function unpackCard(data:string):Painting{
  if(!/^(?:----|[0-6]{4})(?:[a-zA-Z0-9_-]{3}){0,54}$/.test(data))throw Error('Invalid painting.')
  const plain=data.startsWith('----'),layers=plain?[]:data.slice(0,4).split('').map(Number)
  const pen:Mark[]=[]
  for(let j=4;j<data.length;j+=3){
    const n=alphabet.indexOf(data[j])*4096+alphabet.indexOf(data[j+1])*64+alphabet.indexOf(data[j+2])
    pen.push({ink:n>>15,join:!!(n&16384),x:(n>>7&127)/127,y:(n&127)/127})
  }
  const result={layers,plain,pen}
  if(packCard(result)!==data)throw Error('Invalid painting.')
  return result
}

// Keep the corners of a line when the pointer sends many samples. The save
// stores quantized strokes in the same small action history as the rest of a day.
export function addMark(pen:Mark[],point:Mark){
  const end=pen.at(-1),previous=pen.at(-2)
  if(!end||end.ink!==point.ink)point.join=false
  if(end&&point.join){
    if(Math.hypot(point.x-end.x,point.y-end.y)<.011)return false
    if(end.join&&previous){
      const dx=point.x-previous.x,dy=point.y-previous.y
      const projection=(end.x-previous.x)*dx+(end.y-previous.y)*dy
      const length=Math.hypot(dx,dy)
      const offset=Math.abs((end.x-previous.x)*dy-(end.y-previous.y)*dx)
      if(projection>0&&projection<length*length&&offset<length*.0088){
        pen[pen.length-1]=point
        return true
      }
    }
  }
  if(pen.length>=maxMarks)return false
  pen.push(point)
  return true
}

export function undoStroke(pen:Mark[]){
  while(pen.pop()?.join){}
}
