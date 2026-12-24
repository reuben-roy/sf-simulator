import type {Road,XY} from '../terrain'

// Fictional service streets join the existing Cargo Way junction. Append
// after the survey so existing lane-clearance and address indices stay put.
export function yardStreets(roads:Road[]){
  if(typeof location==='undefined')return []
  const query=new URLSearchParams(location.search)
  if(query.get('city')!=='aftermath'&&query.get('scene')!=='breakaway'&&
    !(typeof document!=='undefined'&&document.documentElement?.dataset?.edition==='12-aftershock'&&!query.has('scene')))return []
  const port=roads.find(r=>r.name==='Cargo Way'&&Math.abs(r.b[0]-3350.75)<.5&&Math.abs(r.b[1]-2982.57)<.5)
  if(!port)return []
  const result:Road[]=[]
  function road(name:string,...points:XY[]){
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i]
      const len=Math.hypot(a[0]-b[0],a[1]-b[1])
      result.push({name,a,b,len,width:4.84,major:false,service:true,dx:(b[0]-a[0])/len,dz:(b[1]-a[1])/len,seed:(roads.length+result.length)*29123})
    }
  }
  const west=3654,east=3930,spine=3762
  road('Breakwater Rd',port.b,[3502,2883],[west,2802],[spine,2802],[east,2802])
  road('Crane Way',[west,2732],[spine,2732],[east,2732])
  road('Dry Dock Rd',[west,2644],[spine,2644],[3832,2644])
  road('Slip St',[west,2802],[west,2732],[west,2644])
  road('Hoist St',[spine,2802],[spine,2732],[spine,2644])
  road('East Apron',[east,2802],[east,2732])
  return result
}
