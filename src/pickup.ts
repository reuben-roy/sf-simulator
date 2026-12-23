import * as T from 'three'
import type {XY} from './terrain'
import type {makeFigure} from './figures'
import {Form} from './workshop'

export function waitingAt(key:string){
  if(key==='ferry')return {id:-9,p:[2251.18,-2764.76] as XY,angle:2.75,who:'the rider',action:'story0-0'}
  if(key==='hall')return {id:31,p:[-861.61,4911.86] as XY,angle:1.38,who:'Denise',action:'story0-1'}
}

function suitcase(){
  const f=new Form()
  const shell=0xba4a25,lip=0xd36932,zipper=0x2a2724,silver=0xe2d7c1
  for(const side of [-1,1]){
    for(const end of [-1,1]){
      const x=.151*side,z=end*.094
      f.box([x,.075,z],[.051,.059,.054],zipper)
      f.rod([x-.02,.033,z],[x+.02,.033,z],.033,zipper,13)
      f.rod([x-.021,.033,z],[x+.021,.033,z],.014,silver,11)
    }
    f.rod([.078*side,.62,-.102],[.078*side,1.052,-.102],.008,silver,9)
    f.rod([.078*side,.62,-.102],[.078*side,.872,-.102],.012,zipper,9)
  }
  f.box([0,.387,0],[.389,.584,.271],shell)
  f.box([0,.387,0],[.396,.591,.033],zipper)
  for(let i=-3;i<=3;i++){
    f.rod([i*.05,.135,.135],[i*.05,.642,.135],.011,lip,9)
    f.rod([i*.05,.135,-.135],[i*.05,.642,-.135],.011,lip,9)
  }
  f.rod([-.084,1.054,-.102],[.084,1.054,-.102],.017,zipper,10)
  f.path([[-.077,.676,.026],[-.066,.712,.026],[.067,.712,.026],[.078,.676,.026]],.012,zipper)
  f.box([.043,.657,.123],[.047,.164,.006],0xe7c788,[.48,.012,-.072])
  f.box([.049,.588,.151],[.079,.124,.012],0xf6dfb1,[0,0,-.069])
  for(let i=0;i<8;i++)f.box([.021+i*.007,.556,.158],[i%3===1?.004:.002,.021,.002],zipper)
  f.oval([0,.003,0],[.243,.011,.167],0x463b31)
  return f.mesh(new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),'Carry-on')
}

export function greeting(fig:ReturnType<typeof makeFigure>,rider:boolean,angle:number){
  const bag=rider?suitcase():undefined
  if(bag){
    fig.root.add(bag)
    bag.position.set(.462,0,.046)
    bag.rotation.y=-.32
  }
  let lift=0
  fig.root.rotation.y=angle
  return {
    update(t:number,dt:number,bearing:number,range:number){
      const root=fig.root
      const turn=(rider?.315:.88)*(1-Math.exp(-dt*4.1))
      const desired=range<16?bearing:angle
      const diff=desired-root.rotation.y
      root.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*turn
      const call=range>2.83&&range<27&&Math.sin(t*1.53+.11)>-.17
      lift+=(Number(call)-lift)*(1-Math.exp(-dt*7.2))
      fig.hail(t,lift)
      // A person can turn to greet you without dragging the suitcase.
      if(bag){
        const a=angle-root.rotation.y
        bag.rotation.y=a-.32
        bag.position.set(.462*Math.cos(a),0,-.462*Math.sin(a))
      }
    },
    dispose(){bag?.geometry.dispose();(bag?.material as T.Material|undefined)?.dispose()}
  }
}
