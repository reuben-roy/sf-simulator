import type {Act,World} from './world'
import type {XY} from './terrain'

export const bottleNames=['Poppy','Coral','Meyer lemon','Ivory','Sea glass','Pacific','Lilac','Midnight']
export const enamel=['#cc3023','#fc768c','#ffc446','#ffefd5','#13978f','#154a83','#ae8dd4','#202031']
export const digits=['Thumb','Index','Middle','Ring','Pinkie']
export const swatches=['Sunset','Sun','Bridge','Flower','Sea','Brush','One color','Gulls']
export const keepsake='Five little paintings · Dee'
export type Brushwork={finger:number;tool:number;ink:number;path:XY[]}
const abc='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_-'
export const capacity=180-'lacquer:'.length
export const unit=(x:number)=>Math.round(Math.max(0,Math.min(1,x))*63)/63
const fail=()=>{throw Error('Invalid design')}

// Each mark carries its finger, tool, polish, and up to eight UV positions.
// Only the marks are saved. Recreate the painting on any size surface.
export function bottle(s:Brushwork[]){
  let code=''
  for(const {finger,tool,ink,path}of s){
    if(![finger,tool,ink].every(Number.isInteger)||!digits[finger]||!swatches[tool]||!enamel[ink]||
       !path.length||path.length>(tool===5?8:1))fail()
    code+=abc[8*finger+tool]+abc[8*(path.length-1)+ink]
    for(const [u,v]of path){
      if(!(u>=0&&u<=1&&v>=0&&v<=1))fail()
      code+=abc[Math.round(63*u)]+abc[Math.round(63*v)]
    }
  }
  return code
}
export function polish(code:string){
  if(!code||code.length>capacity||/[^a-zA-Z0-9_-]/.test(code))fail()
  const work:Brushwork[]=[]
  for(let j=0;j<code.length;){
    const a=abc.indexOf(code[j++]),b=abc.indexOf(code[j++])
    const n=1+(b>>3),path:XY[]=[]
    if(j+2*n>code.length||a<0||b<0)fail()
    for(let i=0;i<n;i++)path.push([abc.indexOf(code[j++])/63,abc.indexOf(code[j++])/63])
    work.push({finger:a>>3,tool:a%8,ink:b%8,path})
  }
  if(bottle(work)!==code)fail()
  return work
}

export function simplifyMark(points:XY[]):XY[]{
  const out=points.slice()
  // Drop the point whose removal displaces the least ink.
  while(out.length>8){
    let best=Infinity,index=1
    for(let i=1;i<out.length-1;i++){
      const [a,b]=out[i-1],[c,d]=out[i],[e,f]=out[i+1]
      const error=Math.abs((a-c)*(f-d)-(b-d)*(e-c))+.004*Math.hypot(a-e,b-f)
      if(error<best){best=error;index=i}
    }
    out.splice(index,1)
  }
  return out
}

export function manicure(w:World,a:Act|undefined,code:string):Act{
  if(w.lead!==2||!a||a.id!=='routine')fail()
  const work=polish(code)
  const gulls=work.some(p=>p.tool===7)
  const saved=w.flags.dee
  if(gulls&&!saved)fail()
  const last=work.at(-1)!
  const finger=digits[last.finger].toLowerCase()
  const view=work.filter(({finger})=>finger===last.finger)
  const scene=view.slice(Math.max(0,view.findLastIndex(p=>p.tool===0||p.tool===6)))
  const detail=scene.some(p=>p.tool===2)?'Dee holds her hand up to the window. “Look. I can stop traffic with one finger.”':
    scene.some(p=>p.tool===7)?'You make two tiny wings with the toothpick. Dee blows on them until the third gull dries.':
    scene.some(p=>p.tool===0)?'The dryer buzzes. Dee’s still on the kitchen floor, tilting her hand to watch the sun go down.':
    scene.some(p=>p.tool===3)?'You finish the last petal. “Great,” says Dee. “Now I have to water my hands.”':
    'A sock lands on your lap. It takes Dee five tries to fold the rest of the laundry with her good hand.'
  return {
    ...a!,id:'lacquer:'+code,label:'Trade hands with Dee',
    outcome:detail+' She copies the design on her '+finger+' onto your thumbs. '+(saved?'The new set goes in your bag.':'You keep a picture of all five. “Next time, bring a toothpick.”'),
    effect(){
      a!.effect?.()
      w.flags.dee=code
      const l=w.people[2]
      if(!l.items.includes(keepsake))l.items.push(keepsake)
    }
  }
}
