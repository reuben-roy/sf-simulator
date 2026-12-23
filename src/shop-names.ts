// One entry per photographed interior. A street keeps the same tenants
// when the streaming origin moves or the player changes resident.
export const shopNames=[
 ['Blue Hour Books','Books by the Bay','Chapter Nine','Broadside Press'],
 ['Fig & Fennel','West Slope Market','New Leaf Produce','Bus Stop Grocer'],
 ['Sea Foam Laundry','Sunday Wash','Easy Spin','Wash House'],
 ['Sole Service','The Last Stitch','Lee Shoe Repair','Boot Works'],
 ['Thistle & Vine','Little Poppy','Camellia Flowers','In Bloom'],
 ['Plum Blossom','Cloud Tea House','Lucky Crane Tea','Jasmine Court'],
 ['Idle Records','Sound Room','Strange Days Vinyl','The Needle Drop'],
 ['Barley & Rye','Buttercup Bakes','Crumb & Co.','Sunday Loaf'],
 ['Twin Chair','Blue Star Barber','Finch & Sons','West End Cuts'],
 ['Our Corner','The Red Stool','Noon Break','The Daily Plate'],
 ['Steam Bowl','Salt & Broth','Little Lantern','Lucky Noodle'],
 ['Found Again','Studio Juniper','The Brass Lamp','Long Ago'],
] as const
export const businesses=['BOOKS','MARKET','LAUNDRY','SHOE REPAIR','FLOWERS','TEA HOUSE','RECORDS','BAKERY','BARBER','LUNCH','NOODLES','VINTAGE']
export const colorsByShop=[
 [0x254340,0x802e2f,0x3d485c,0xa64c2c],
 [0x8a2c1e,0x185139,0x485835,0x19384c],
 [0x21616f,0x375777,0xf2dfbc,0x346068],
 [0x5d3b2f,0x8c3826,0x252f3d,0x5e3734],
 [0x36563e,0x9b4433,0xf5dec4,0x3b513b],
 [0x943329,0x394a45,0x924830,0x284b45],
 [0x233549,0x482f33,0x872722,0x21232a],
 [0x7a472c,0xcf8034,0x783421,0x4b3b37],
 [0x223a51,0x384f63,0x293037,0x823022],
 [0xa34c2f,0x85352a,0x405649,0x583834],
 [0x88392b,0x293d4b,0x98231b,0x832d20],
 [0x564032,0x40504b,0x907342,0x455268],
]
export function shopSlot(seed:number,edge:number,index:number,china:boolean){
  const mix=(Math.imul(seed^(seed>>>11),0x45d9f3b)^Math.imul(edge+1,7919))>>>0
  const stride=[5,7,11,1][(mix>>>13)&3]
  const code=((mix>>>3)+index*stride)%12
  const kind=china?[5,1,4,2,7,9,10,0,3,11,8,6][code]:code
  return kind+12*((mix+index*3+(mix>>>7))&3)
}
