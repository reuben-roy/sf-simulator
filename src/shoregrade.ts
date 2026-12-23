// South and east edge of the cove, from the same survey that controls
// walking. Over this short stretch the 32 m height field straddles the bay.
const beach=[
  [-538.83,-4145.85],[-504.55,-4114.77],[-466.75,-4090.35],
  [-421.92,-4071.48],[-386.76,-4063.71],[-350.72,-4064.82],
  [-326.11,-4070.37],[-272.49,-4101.45],[-223.266,-4140.3],
  [-168.768,-4190.25],[-134.49,-4225.77],
]
const slopes=beach.slice(1).map(([x,z],i)=>{
  const [a,b]=beach[i],grade=(z-b)/(x-a)
  return {x,z,grade,vertical:1/Math.hypot(1,grade)}
})
function smooth(x:number){
  const a=Math.max(0,Math.min(1,x))
  return a*a*(3-2*a)
}
export function coveHeight(x:number,z:number,height:number){
  const line=slopes.find(s=>x<=s.x)!
  const d=(z-line.z-(x-line.x)*line.grade)*line.vertical
  const t=smooth((32-d)/25)*smooth((z+4301)/58)*smooth(Math.min(-134.49-x,x+538.83)/14)
  return height+(Math.max(-2,.163+d*.109)-height)*t
}

export const coveShader=`
  if(p.x> -538.83 && p.x< -134.49 && p.y> -4301. && p.y< -4015.){
    float ds=0.;
    ${slopes.map(({x,z,grade,vertical})=>
        'if(p.x<='+x+')ds=(p.y+'+(-z)+'-(p.x+'+(-x)+')*('+grade.toFixed(7)+'))*'+vertical.toFixed(7)+';'
      ).join('else ')}
    float fade=smoothstep(0.,25.,32.-ds)*smoothstep(0.,58.,p.y+4301.)*smoothstep(0.,14.,min(-134.49-p.x,p.x+538.83));
    sand=mix(sand,max(-2.,.163+.109*ds)-.08,fade);
  }
`
