import type {StreetWall} from './stoops'

// Keep the module coordinates in the original building mesh. When the solver
// clips it, the office, sill and reflection stay with the right shard.
export const curtainBase=-4096
export const curtainStride=128
// Reserve 1024 rows per pattern so matching bays on different blocks
// can be damaged independently without changing the visible floor grid.
export const wallUV=(style:number,seed=0)=>curtainBase+curtainStride*style+4-((seed>>>16)&15)*1024
export const wallStyle=(row:number)=>Math.floor(((row-curtainBase+16384)%1024)/curtainStride)

// 0 clear unitized curtain wall, 1 metal ribbons, 2 bronze fins,
// 3 stone piers, 4 loft sash, 5 brick, 6 fluted terra cotta.
export function elevation(seed:number,modern:boolean,warehouse:boolean,h:number){
  if(modern)return [0,1,2,1,3,0,0,2][(seed>>>10)&7]
  if(warehouse)return seed%4===3?4:5
  return h>=42?((seed>>>11)%3===0?6:3):[4,6,4,3,5][(seed>>>11)%5]
}
const zinc=0xa8b4b7, iron=0x414e51, bronze=0x8e7356, stone=0xcfc3af, ink=0x293335
const frame=[0x83949a,0xc7c5ba,bronze,stone,0xd8ccaf,0x925846,0xe1d4bf]
const moduleWidth=[1.55,1.69,1.52,2.49,3.44,2.97,2.26]
type Glazing=Pick<StreetWall,'at'|'walls'|'seed'|'shade'|'lintel'>

// The entire facade keeps one UV grid, even in the skyline mesh. Moving
// between districts must not change the number or position of the windows.
export function glazing({at,walls,seed,shade,lintel}:Glazing,w:number,top:number,count:number,style:number){
  const columns=Math.max(1,Math.round(w/moduleWidth[style]))
  const base=style===4?shade:frame[style]
  walls.quad(at(w,lintel),at(0,lintel),at(0,top),at(w,top),base,columns,count,wallUV(style,seed),seed%16381)
  return {base,columns}
}

export function glazedWall(wall:StreetWall,w:number,top:number,count:number,style:number,near:number,face:boolean){
  const {solid,at,lintel:bottom,edge,seed}=wall
  const metal=style<3, heavy=style===3||style===6
  const rhythm=style===2?3:4
  const {base,columns}=glazing(wall,w,top,count,style)
  const span=w/columns,rise=(top-bottom)/count
  if(near>145)return
  // Three sides of each profile share the existing trim batch. The broad
  // face catches sun, the return is dark, and the sill is visible from above.
  function pier(x:number,width:number,d:number,c:number,side:number,offset=0){
    const a=Math.max(0,x-width*.5),b=Math.min(w,x+width*.5)
    if(b-a<.01)return
    solid.quad(at(a,bottom,d),at(b,bottom,d),at(b,top,d),at(a,top,d),c)
    for(const u of [a,b])solid.quad(at(u,bottom,offset),at(u,bottom,d),at(u,top,d),at(u,top,offset),side)
  }
  function spandrel(y:number,h:number,d:number,c:number,shadow:number,over=0){
    const a=-over,b=w+over
    solid.quad(at(a,y,d),at(b,y,d),at(b,y+h,d),at(a,y+h,d),c)
    solid.quad(at(a,y),at(b,y),at(b,y,d),at(a,y,d),shadow)
    solid.quad(at(a,y+h,d),at(b,y+h,d),at(b,y+h),at(a,y+h),c)
  }
  const detail=near<82||near<109&&face
  for(let i=0;i<=columns;i++){
    const end=i===0||i===columns
    const strong=end||i%rhythm===0
    if(!strong&&!detail&&!heavy)continue
    const x=i*span
    if(metal){
      const depth=style===2?.295:style===1?.119:.187
      pier(x,end?.48:strong?.125:.053,strong?depth:.074,strong?frame[style]:iron,ink)
      if(strong&&detail) pier(x,end?.24:.046,depth+.038,style===2?0xc3a278:0xd0d3cb,iron,depth)
    }else{
      const thickness=style===5?.39:heavy?.48:.35
      const width=Math.min(span*.32,thickness)*(end?1.75:1)
      if(style!==5||end) pier(x,width,heavy?.27:.163,base,style===5?0x673c30:0x877b6c)
      if(detail&&heavy)for(const sign of [-1,1])pier(x+sign*width*.31,.057,.318,0xe1d7c7,0x867c6c,.27)
    }
  }
  for(let f=0;f<count;f++){
    const y=bottom+rise*f
    if(f===0||!detail&&f%5!==0)continue
    if(metal){
      const thick=style===1||f%7===0
      spandrel(y-.069,thick?.204:.08,thick?.181:.082,thick?base:iron,ink)
      if(thick&&detail)spandrel(y-.119,.034,.208,style===2?bronze:zinc,iron)
    }else{
      const major=f===count-1||f%4===0
      if(style!==5||major)spandrel(y+(major?.035:.107),major?.187:.078,major?.328:.208,major&&style===5?stone:base,0x665b4d)
      if(major&&detail)spandrel(y-.041,.051,.248,0xb3a283,0x695d4d)
    }
  }
  if(metal&&count>=10&&near<118){
    // Recessed louvred plant floors break up long expanses of glazing.
    for(let f=count-1;f>3;f-=10+(seed%3)){
      const y=bottom+rise*f
      spandrel(y+.09,rise-.15,.088,ink,ink)
      for(let j=1;j<=7;j++)spandrel(y+rise*j/8,.067,.139,style===2?bronze:0x68787e,ink)
    }
  }
  spandrel(bottom-.079,.215,.311,metal?frame[style]:stone,metal?iron:0x716858,.08)
  spandrel(top-.416,.39,.298,metal?iron:style===5?stone:base,metal?ink:0x827566,.19)
  spandrel(top-.105,.208,metal?.408:.531,metal?frame[style]:edge,metal?ink:0x655749,.32)
  if(!metal&&detail){
    spandrel(top-.56,.093,.339,stone,0x726557,.212)
    spandrel(top+.087,.081,.553,0xe5d7bf,0x827565,.337)
    if(face&&w>4)for(let i=0;i<columns;i++){
      const x=(i+.5)*span
      if(style===4||style===5)wall.rail(x-span*.466,x+span*.466,bottom+.143,.092,.265,stone)
      for(const s of [-1,1])wall.rail(x+s*span*.379-.065,x+s*span*.379+.065,top-.371,.264,.421,stone)
    }
  }
}
