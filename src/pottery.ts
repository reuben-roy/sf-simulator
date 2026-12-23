import type {Act,World} from './world'

export type Vessel={
  wall:number[]
  height:number
  dip:number
  glaze:number
  bands:number
}
export type Piece={
  serial:number
  potter:number
  code:string
  ready:number
  invited:boolean
  taken?:number
}
export const glazes=[
  {name:'Celadon',base:0x72a79c,light:0xbed3b0,deep:0x2f615a,band:0x17393a,chip:'#75aca2'},
  {name:'Cobalt',base:0x164382,light:0x3f83a8,deep:0x101c3e,band:0xf8e9cb,chip:'#264b8d'},
  {name:'Oat milk',base:0xe7d7bf,light:0xfcf0d5,deep:0xbb9674,band:0x294c7d,chip:'#eee3ce'},
  {name:'Persimmon',base:0xb84e2e,light:0xe89047,deep:0x893421,band:0x452e20,chip:'#be4e30'}
]
export const freshClay=():Vessel=>({wall:[47,57,65,69,71,72,73,74,74],height:83,dip:8,glaze:0,bands:0})
export const limit=(v:number,l:number,h:number)=>Math.min(h,Math.max(l,v))
export const knots=9
export const mm=(v:number)=>Math.round(v)
export const shapeNames=['Foot','Lower wall','Lower wall','Belly','Belly','Upper wall','Shoulder','Lip','Rim']

// Distance to the rotation axis, in millimetres. Use harmonic mean tangents
// to keep the profile smooth through a change of direction without overshoot.
export function widthAt(v:Vessel,t:number){
  const x=limit(t,0,1)*(knots-1)
  const a=Math.min(knots-2,Math.floor(x)),f=x-a
  const r=v.wall,delta=r[a+1]-r[a]
  const slope=(s:number)=>s*delta<=0?0:2*s*delta/(s+delta)
  const front=a===0?delta:slope(r[a]-r[a-1])
  const back=a===knots-2?delta:slope(r[a+2]-r[a+1])
  return r[a]+f*((1-f)**2*front+f*((3-2*f)*delta-(1-f)*back))
}
export function pullClay(start:Vessel,level:number,out:number,up:number):Vessel{
  const height=mm(limit(start.height+up,62,159))
  const wall=start.wall.map((r,i)=>{
    const influence=Math.exp(-.147*(i-level)**2)
    const thinning=.213*(height-start.height)*Math.min(1,i*.38)
    return mm(limit(r+influence*out-thinning,34,Math.min(137,64+17*i)))
  })
  // A finger can lean the wall, never draw a second disconnected sheet.
  for(const sign of [-1,1]){
    for(let i=level+sign;i>=0&&i<knots;i+=sign){
      const previous=wall[i-sign]
      wall[i]=limit(wall[i],previous-17,previous+17)
    }
  }
  const stretch=(wall[8]-101)*.24+(height-122)*.13
  const dip=mm(limit(Math.max(start.dip,stretch,Math.abs(wall[8]-wall[6])*.31-3),0,16))
  return {...start,height,dip,wall}
}
export function refine(v:Vessel){
  const wall=v.wall.map((r,j,a)=>j>0&&j<knots-1?mm((a[j-1]+r*2+a[j+1])*.25):r)
  return {...v,wall,dip:0}
}
const pair=(n:number)=>n.toString(36).padStart(2,'0')
export function packClay(v:Vessel){
  const {glaze,wall,dip,bands,height}=v
  if(wall.length!==knots||![...wall,dip,bands,height,glaze].every(Number.isInteger)||
    !glazes[glaze]||dip<0||dip>16||height<62||height>159||bands<0||bands>4095||
    wall.some((r,i)=>r<34||r>Math.min(137,64+17*i)||i>0&&Math.abs(r-wall[i-1])>17))
    throw Error('The clay would fold here.')
  return glaze.toString()+pair(height)+dip.toString(36)+bands.toString(36).padStart(3,'0')+wall.map(pair).join('')
}
export function unpackClay(code:string):Vessel{
  if(!/^[0-3][a-z0-9]{24}$/.test(code))throw Error('Incomplete pottery ticket.')
  const get=(i:number,n=2)=>parseInt(code.slice(i,i+n),36)
  const result={glaze:+code[0],height:get(1),dip:get(3,1),bands:get(4,3),wall:Array.from({length:knots},(_,j)=>get(7+j*2))}
  if(packClay(result)!==code)throw Error('Invalid pottery ticket.')
  return result
}

export const latest=(w:World,id=w.lead)=>w.pottery?.findLast(p=>p.potter===id)
export const drying=(w:World)=>w.pottery?.findLast(p=>p.potter===w.lead&&p.taken===undefined)
export function companion(w:World,p:Piece){
  if(!p.invited)return
  return w.crossings.find(c=>c.object==='stoneware'&&c.index===p.serial)?.choice
}
export const ticket=(p:Piece)=>'Kiln ticket № '+p.serial
export const vesselName=(p:Piece)=>glazes[+p.code[0]].name+' bowl № '+p.serial
export function potteryActions(w:World,onSite:boolean):Act[]{
  const mine=drying(w)
  if(mine){
    if(mine.ready>w.now||(!onSite&&w.lead!==6))return []
    const together=companion(w,mine)
    const extra=together===0?' June has made a gravy boat to match. The spout leans exactly as far as the rim of your bowl.':
      together===1?' June has made a second one the size of a tea cup. “For the olives,” she says.':''
    return [{
      group:onSite?'here':'personal',id:'collect-pot-'+mine.serial,label:'Pick up the fired bowl',hint:'Open studio · Dogpatch',
      minutes:onSite?6:35,energy:5,
      outcome:'Your initials are still legible under the foot. You wrap the bowl in yesterday’s sports section.'+extra,
      effect(){
        mine.taken=w.now
        const l=w.people[w.lead]
        l.items=l.items.map(s=>s===ticket(mine)?vesselName(mine):s)
      }
    }]
  }
  if(!onSite||w.lead===6||w.people[w.lead].marks.wheel===Math.floor(w.now/1440))return []
  return [{
    group:'here',id:'studio-class',label:'Throw a clay bowl',hint:'Wheel, clay & firing',minutes:55,energy:9,cost:-6,
    outcome:'You take the window seat. The student to your left is on his fifth teapot.',
    effect(){w.people[w.lead].marks.wheel=Math.floor(w.now/1440)}
  }]
}

export function throwPot(w:World,action:Act|undefined,code:string,invite:boolean):Act{
  if(!action||action.id!==(w.lead===6?'routine':'studio-class')||drying(w)||invite&&w.lead!==6)
    throw Error('The studio is closed for this class.')
  const shape=unpackClay(code)
  const serial=w.step+1,who=w.lead
  const ready=(Math.floor((w.now+action.minutes)/1440)+1)*1440+540
  const p:Piece={serial,potter:who,code,ready,invited:invite}
  const lip=shape.dip>3?'The rim slopes to one side.':'You drag a little chamois along the lip until it’s even.'
  const line=invite?' You ask June if she recognizes the shape.':''
  return {
    ...action,id:'pot:'+Number(invite)+code,other:invite?26:undefined,
    label:'Leave the bowl on the drying shelf',
    outcome:lip+line+' You write “'+glazes[shape.glaze].name+'” on the ticket. Pick it up after nine the next morning.',
    effect(){
      action.effect?.()
      const items=w.people[who].items
      items.push(ticket(p))
      ;(w.pottery??=[]).push(p)
      if(!invite)return
      const body='Do you remember the bowl we broke in your mother’s kitchen? I finally made a replacement. Only fifty years late.'
      w.texts.push({from:who,to:26,index:serial,time:w.now,body})
      w.crossings.push({from:who,to:26,index:serial,time:w.now,object:'stoneware',title:'What broke on the kitchen floor',
        text:'Vivian still thinks she dropped it. You were balancing a stack of plates on your head to make her laugh. Your mother made the two of you sweep in your socks so she could hear every piece.',
        answers:[
          {label:'Make a matching gravy boat',minutes:45,bond:3,text:'You pinch a spout into the lip and curl a spare coil into a handle. The two pieces go into the kiln together.',
            send:'That was me. I was trying to make you laugh. I owe you a gravy boat.'},
          {label:'Make a little bowl for olives',minutes:35,bond:2,text:'You use the last scrap of clay on your table. You used to pick all the black olives out of the salad before dinner.',
            send:'I dropped it. You took the blame. You can have the olives this time.'}
        ]
      })
    }
  }
}
