import {seeded} from './terrain'

export type TileLesson={hand:number[],draw:number[],wall:number[]}
export const honors=['East wind','South wind','West wind','North wind','Red dragon','Green dragon','White dragon']
export const numeral=['一','二','三','四','五','六','七','八','九']
export function tileName(n:number){
  return n>=27?honors[n-27]:(n%9+1)+' of '+['dots','bamboo','characters'][Math.floor(n/9)]
}
export function completeHand(tiles:number[]):number[][]|null{
  if(tiles.length!==14||tiles.some(t=>!Number.isInteger(t)||t<0||t>33))return null
  const counts=new Array<number>(34).fill(0)
  for(const n of tiles)if(++counts[n]>4)return null
  const sets:number[][]=[]
  function groups(){
    const n=counts.findIndex(x=>x>0)
    if(n<0)return true
    if(counts[n]>=3){
      counts[n]-=3
      sets.push([n,n,n])
      if(groups())return true
      counts[n]+=3;sets.pop()
    }
    if(n<27&&n%9<7&&counts[n+1]&&counts[n+2]){
      counts[n]--;counts[n+1]--;counts[n+2]--
      sets.push([n,n+1,n+2])
      if(groups())return true
      counts[n]++;counts[n+1]++;counts[n+2]++;sets.pop()
    }
    return false
  }
  for(let i=0;i<counts.length;i++)if(counts[i]>=2){
    counts[i]-=2
    if(groups())return [...sets,[i,i]]
    counts[i]+=2
  }
  return null
}
export function exchange(lesson:TileLesson,index:number,take:number){
  if(!Number.isInteger(index)||index<0||index>=14||!Number.isInteger(take)||take<0||take>=3)return null
  const tiles=[...lesson.hand]
  tiles[index]=lesson.draw[take]
  return completeHand(tiles)
}
export function solve(lesson:TileLesson){
  for(let i=0;i<14;i++)for(let j=0;j<3;j++)if(exchange(lesson,i,j))return {i,j}
  throw Error('Missing exchange.')
}

// A regular at table eight teaches with the end of a hand. Three tiles from
// the wall are visible, so the whole puzzle can be solved without guessing.
export function lesson(id:number,day:number,round=0):TileLesson{
  const rand=seeded(81201*id+381874*day+14783*round)
  function roll(n:number){return Math.floor(n*rand())}
  for(let attempt=0;attempt<64;attempt++){
    const suit=roll(3),base=suit*9
    const arc=base+roll(7)
    const triple=(suit+1)%3*9+roll(9)
    const run=(suit+2)%3*9+roll(7)
    const pair=27+roll(7)
    const last=base+roll(7)
    const tiles=[arc,arc+1,arc+2,triple,triple,triple,run,run+1,run+2,pair,pair,last,last+1,last+2]
    const missing=tiles.splice(roll(14),1)[0]
    const rest=Array.from({length:136},(_,i)=>i%34)
    for(const n of [...tiles,missing])rest.splice(rest.indexOf(n),1)
    for(let n=0;n<9;n++){
      const i=roll(rest.length)
      if(rest[i]===missing||tiles.includes(rest[i]))continue
      tiles.push(rest.splice(i,1)[0])
      break
    }
    if(tiles.length!==14||completeHand(tiles))continue
    for(let i=rest.length-1;i>0;i--){
      const other=roll(i+1)
      ;[rest[i],rest[other]]=[rest[other],rest[i]]
    }
    const draw=[missing]
    for(let j=rest.length-1;j>=0&&draw.length<3;j--){
      if(!draw.includes(rest[j])&&!tiles.includes(rest[j]))draw.push(rest.splice(j,1)[0])
    }
    const j=roll(3)
    ;[draw[j],draw[0]]=[draw[0],draw[j]]
    return {hand:tiles.sort((a,b)=>a-b),draw,wall:rest}
  }
  throw Error('Unable to set up lesson.')
}
