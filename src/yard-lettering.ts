import * as T from 'three'
import {texture,type V,type Batch} from './geometry'
import {seeded} from './terrain'

export const colours=[0x9d341f,0x2e5953,0xefb863]
const boards=[
  ['#bc402e','#ffed9b','PENNY  PALACE','G A M E S    •    P R I Z E S    •    P L A Y'],
  ['#9d341f','#ffdea1','LA CALABAZA','T A C O S    •    A G U A S    F R E S C A S'],
  ['#2e5953','#f9e7ad','Ginger  House','W O N T O N S    •    N O O D L E S'],
  ['#efb863','#682610','LUCKY  BUN','H A N D M A D E    •    S T E A M E D    B A O'],
  ['#283537','#fbeac5','Two for $6','CHICKEN   /   ROASTED SQUASH'],
  ['#242f2c','#f4ebbd','Noodles   $8','GINGER   /   GREEN ONION'],
  ['#40342a','#f9e4b3','Bao pair   $5','MUSHROOM   /   ROAST PORK'],
  ['#23685d','#fff8e2','FOURTH  ST.  YARD','E A T   /   P L A Y   /   M I S S I O N   B A Y'],
  ['#216650','#fff0ac','LUCKY STARS','T R Y   Y O U R   L U C K'],
  ['#203d60','#ffeeb2','MOONBEAM','T H E   B I G   D I P'],
  ['#8b3d36','#fff4ab','MYSTERY','O N E   D O L L A R'],
  ['#6f5927','#fff0a1','GOLD RUSH','F O U R T H   S T R E E T'],
]
let fixed:T.MeshLambertMaterial|undefined
export function letteringMaterial(){
  if(fixed)return fixed
  const map=texture(c=>{
    const r=seeded(2293)
    boards.forEach(([bg,ink,name,small],i)=>{
      c.save()
      c.translate(0,256*i)
      c.fillStyle=bg;c.fillRect(0,0,1024,256)
      c.strokeStyle=ink;c.lineWidth=4
      c.strokeRect(11,11,1002,234)
      c.lineWidth=1.5;c.strokeRect(19,19,986,218)
      c.fillStyle=ink
      const play=i===0||i===7
      for(const dir of [1,-1]){
        const s=dir===1?63:961
        if(play)for(let j=0;j<5;j++){
          c.beginPath();c.arc(s,42+j*43,10,0,6.29);c.fill()
        }
        if(!play){
          c.beginPath()
          for(let n=0;n<8;n++){
            const theta=n*Math.PI*.25
            c.lineTo(s+Math.cos(theta)*(n%2?6:24),129+Math.sin(theta)*(n%2?8:51))
          }
          c.closePath();c.fill()
        }
      }
      c.textAlign='center'
      c.font=(i===2?'italic ':'')+'bold 146px '+(i===1||i===3||i===7?'Arial':'Georgia')
      c.fillText(name,512,153,811)
      c.font='bold 36px Arial'
      c.fillText(small,512,212,831)
      for(let j=0;j<6600;j++){
        c.fillStyle=r()>.52?'#fff8cc21':'#37201a20'
        c.fillRect(r()*1024,r()*256,1+r()*3,1+r()*2)
      }
      c.restore()
    })
  },1024,boards.length*256)
  map.wrapT=T.ClampToEdgeWrapping
  fixed=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x85837a,side:T.DoubleSide})
  return fixed
}
export function banner(m:Batch,a:V,b:V,c:V,d:V,index:number){
   m.quad(a,b,c,d,0xffffff,.997,.986/boards.length,(boards.length-index-.993)/boards.length,.0015)
}
