import {seeded} from './terrain'

export interface Ticket {table:number;dish:0|1|2}
export const dinnerHour=3*1440+1050
export const dinnerEnd=3*1440+1320

export function tickets(day:number):Ticket[]{
  const r=seeded(day*342385+20914)
  const first=Math.floor(r()*3)
  const second=(first+(r()<.5?1:2))%3
  const order=[first,second,3-first-second] as (0|1|2)[]
  return [5,4,2].map((table,i)=>({table,dish:order[i]}))
}
