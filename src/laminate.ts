import * as T from 'three'
import {seeded} from './terrain'

// A fracture sits on the sloping inner surface of the windshield. Its
// radial runs split and lose energy. Only a hard front impact makes one.
export function fracturedGlass(intensity:number,seed:number){
  const r=seeded(927117+seed*7281)
  const coords:number[]=[],tints:number[]=[]
  const cx=-.392+r()*.13,cy=1.053+r()*.069
  const put=(x:number,y:number)=>coords.push(x,y,1.1-1.127*(y-.88)-.068*x*x)
  function segment(ax:number,ay:number,x:number,y:number,a:number){
    if(y<.951||y>1.47||Math.abs(x)>.782-.21*(y-.87))return false
    put(ax,ay);put(x,y)
    const shade=r()<.12?.043:.88+.33*r()
    tints.push(.88*shade,.94*shade,shade,a,.79*shade,.92*shade,shade,.84*a)
    return true
  }
  function run(x:number,y:number,angle:number,energy:number,opacity:number,depth:number){
    for(let i=0;energy>.003&&i<66;i++){
      const a=angle+(r()-.5)*.72
      const f=Math.min(.004+.047*r(),energy)
      const u=x+f*Math.cos(a),v=y+f*Math.sin(a)*.63
      if(!segment(x,y,u,v,opacity*(.6+.4*r())))break
      energy-=f
      angle+=.19*(r()-.5)
      if(depth&&r()<.29)run(u,v,angle+(r()>.5?1:-1)*(.38+r()*.627),energy*(.09+r()*.39),opacity*.69,depth-1)
      x=u;y=v
    }
  }
  for(let i=0;i<14;i++)run(cx,cy,i*.45+.32*r(),(.044+.58*r()*r())*(.44+intensity),.38+r()*.44,2)
  for(let j=0;j<8;j++){
    const dist=.004+.00114*j*j
    let a=r()*3.14
    let x=cx+Math.cos(a)*dist,y=cy+Math.sin(a)*dist*.62
    for(let i=0;i<17;i++){
      a+=.25+.29*r()
      const u=cx+Math.cos(a)*dist*(1+.5*r()),v=cy+Math.sin(a)*dist*(.57+.14*r())
      if(r()>.13+.034*j)segment(x,y,u,v,.25+.53*r())
      x=u;y=v
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(tints,4))
  const lines=new T.LineSegments(geometry,new T.LineBasicMaterial({transparent:true,depthWrite:false,vertexColors:true,opacity:.83}))
  lines.name='Laminated windshield'
  lines.renderOrder=11
  return lines
}
