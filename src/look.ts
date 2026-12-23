const key='sf.look'
export type Look={horizontal:boolean;vertical:boolean}
export function readLook():Look {
  try{
    const saved=JSON.parse(localStorage.getItem(key)??'{}')
    return {horizontal:saved.horizontal!==false,vertical:saved.vertical!==false}
  }catch{return {horizontal:true,vertical:true}}
}
let current:Look|undefined
export function setLook(options:Look){
  current=options
  try{localStorage.setItem(key,JSON.stringify(options))}catch{}
}
export function lookOptions(){return current??=readLook()}

// A trackpad drag arrives as a mouse pointer. Let the player pull the
// scenery under the pointer or switch each axis to direct aiming.
export function lookDrag(dx:number,dy:number,pointer:string){
  const {horizontal,vertical}=lookOptions()
  const grab=pointer==='touch'
  return {left:(grab||horizontal)?dx:-dx,up:(grab||vertical)?dy:-dy}
}
