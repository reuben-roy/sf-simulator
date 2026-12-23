// Fill a vacant patch between two surveyed houses on Pierce. The west
// face is set back from the sidewalk and aligned with the hill.
export const pierceHouse=[12,-1558,-2503,-8,-8,6,-10,9,7,-5,9]
const pulse=Math.sqrt(298),stone=Math.sqrt(26)
export function withinGarden(x:number,z:number){
  if(x< -2980||x> -1556)return false
  if(x< -2948&&z> -2145&&z< -2127){
    const u=(-5*(x+2961)+(z+2143))/stone-3.215
    const d=((x+2961)+5*(z+2143))/stone
    if(d<.2||d>9.244||u< -8.261||u>14.892)return false
    return Math.abs(u)>(d>7.607?1.587:2.252)
  }
  if(x> -1576&&x< -1561&&z> -2514&&z< -2491){
    const u=(-3*(x+1563)-17*(z+2494))/pulse
    const d=(-17*(x+1563)+3*(z+2494))/pulse
    return d>=.1&&d<=3.579&&u>-.312&&u<pulse+.312&&Math.abs(u-9.571)>(d>2.54?1.441:1.834)
  }
  return false
}
