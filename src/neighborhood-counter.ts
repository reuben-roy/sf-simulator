import {business} from './directory'
import {diningStyle} from './food-fronts'
import {shopNames} from './shop-names'
import type {Act,World} from './world'

export type Dish='taco'|'carnitas'|'cheeseburger'|'mushroom'|'donut'|'pepperoni'|'margherita'|'cheese'|'beef'|'bun'|'soba'|'udon'|'tea'|'coffee'|'pear'|'slice'|'water'|'salad'|'loaf'
type Choice=[name:string,price:number,minutes:number,energy:number,food:number,story:string,serving?:Dish|undefined,keepsake?:string]
const offerings:Choice[][]=[
 [
  ['Read the staff pick',0,15,5,0,'In the margin, a stranger has circled exactly the sentence you would have.'],
  ['Used paperback',5,7,1,0,'Inside the cover someone wrote a phone number, then crossed it out.',undefined,'A dog-eared paperback']
 ],[
  ['A ripe pear',1,5,1,8,'You eat it over the bag to catch the juice.','pear'],
  ['Sesame noodle salad',6,12,4,24,'There’s a small wooden fork tucked under the lid.','salad']
 ],[
  ['Wash and dry',6,55,5,0,'The last ten minutes take forever. The socks come out warm.'],
  ['Read a magazine',0,10,3,0,'It’s seven years old. The rent on the apartment in the classifieds makes you laugh.']
 ],[
  ['Fix a loose heel',10,20,4,0,'A few taps, a dab of glue. You stand up to test it. No more click.'],
  ['Spare laces',3,5,0,0,'Waxed cotton, wound into a figure eight.',undefined,'Spare laces']
 ],[
  ['Pick a single stem',3,5,1,0,'Wrapped in yesterday’s sports section and a twist of twine.',undefined,'A yellow ranunculus'],
  ['Make a small bouquet',14,15,3,0,'You add one bright orange poppy at the last minute.',undefined,'A hand-tied bouquet']
 ],[
  ['Jasmine tea',4,14,8,2,'A curl of steam fogs the window beside you.','tea'],
  ['Coconut bun',3,8,2,13,'A little coconut falls on the saucer.','bun']
 ],[
  ['Try the listening station',0,8,4,0,'The first track ends with the sound of somebody laughing in the booth.'],
  ['A secondhand 45',6,8,1,0,'Someone has written “side B!” in blue pen on the sleeve.',undefined,'A seven-inch single']
 ],[
  ['Morning bun',4,10,4,17,'Orange zest, still warm. A little sugar sticks to your sleeve.','bun'],
  ['Baguette',5,12,3,21,'The crust crackles as you break off the end.','loaf'],
  ['Seed loaf',8,6,0,0,'The baker slips in an extra heel for the walk.',undefined,'Seed loaf']
 ],[
  ['Quick trim',18,25,7,0,'The barber holds up a second mirror so you can see the back.'],
  ['Tidy the neckline',6,8,3,0,'A brush across the shoulders, then a cool towel.']
 ],[
  ['Grilled cheese',9,20,6,31,'Crisp sourdough, sharp cheddar and a pickle spear. The cook cuts it on the diagonal.','cheese'],
  ['Roast beef',15,25,8,43,'They remember the horseradish. The paper under the sandwich goes translucent.','beef'],
  ['Coffee',3,10,9,2,'They leave the pot on the counter in case you want a refill.','coffee'],
  ['Tea',2,10,5,1,'Two tea bags and a lemon wedge on a saucer.','tea']
 ],[
  ['Scallion soba',8,18,5,29,'A ribbon of scallion clings to the last noodle.','soba'],
  ['Mushroom udon',12,24,8,38,'The broth is still hot when you lift the bowl for the last sip.','udon'],
  ['Green tea',2,7,5,0,'The pot is just big enough for two cups.','tea']
 ],[
  ['Look through old photos',0,10,3,0,'A family poses at Ocean Beach with coats buttoned to the chin.'],
  ['Buy a brass key ring',4,5,0,0,'The hotel it came from is gone. Room 206, according to the tag.',undefined,'Brass key ring · 206']
 ]
]

const specials:Record<string,Choice[]>={
  pizzeria:[
    ['Margherita',7,15,4,23,'A blistered crust and a few bright leaves of basil.','margherita'],
    ['Pepperoni',9,16,5,30,'A thin paper plate, translucent with oil. The first bite burns your tongue.','pepperoni'],
  ],
  taqueria:[
    ['Two mushroom tacos',6,14,4,24,'Grilled mushrooms, white onion and the better part of a lime.','taco'],
    ['Carnitas plate',11,20,7,37,'Three soft tortillas, crisp pork and a little pot of salsa verde.','carnitas'],
  ],
  diner:[
    ['Cheeseburger',10,18,5,33,'The sharp edge of a pickle cuts through the cheddar.','cheeseburger'],
    ['Portobello burger',11,19,5,34,'A grilled portobello cap with onions, mayo and a sesame bun.','mushroom'],
  ],
  donuts:[
    ['Chocolate doughnut',3,8,3,14,'A shower of sprinkles lands on your shirt.','donut'],
    ['Morning bun',4,10,4,17,'Orange zest and butter. A little sugar sticks to your sleeve.','bun'],
  ]
}
export function kitchen(slot:number,code?:string){
  if(!code||slot%12!==9&&slot%12!==7)return ''
  const name=business(code)?.label.toLowerCase()??''
  if(/pizz|slice house|pi[e]z/.test(name))return 'pizzeria'
  if(/taco|taquer|mexic|burrito|cocina|cantina|antojito|mariscos|pancho villa|el farolito/.test(name))return 'taqueria'
  if(/burger|shake shack|in.n.out|mcdonald|wendy.s/.test(name))return 'diner'
  if(/do(?:ugh)?nuts?/.test(name))return 'donuts'
  return ''
}
export function menuFor(slot:number,code?:string){
  const special=specials[kitchen(slot,code)]
  return special?[...special,...offerings[9].slice(2)]:offerings[slot%12]
}
export const hasMenu=(slot:number)=>!!offerings[slot%12]?.some(o=>o[6])
export const dish=(slot:number,index:number,code?:string)=>menuFor(slot,code)?.[index]?.[6]
export function counterActions(w:World,slot:number,code?:string):Act[]{
  if(!Number.isInteger(slot)||slot<0||slot>=48)return []
  const shop=code?business(code):undefined
  if(code&&(shop?.kind!=='food'||diningStyle(code)!==slot))return []
  const local=shop?.label??shopNames[slot%12][Math.floor(slot/12)]
  const person=w.people[w.lead]
  return menuFor(slot,code).map(([label,price,minutes,energy,food,story,,item],index)=>({
    id:'counter:'+slot+':'+index+(code?':'+code:''),
    group:'counter',label,minutes,cost:-price,energy,food,
    reason:item&&person.items.includes(item)?'Already in your bag':undefined,
    hint:item?'Keep in Bag':food>=8?'+'+food+' fullness':energy?'+'+energy+' energy':undefined,
    outcome:local+' · '+story,
    effect:()=>{
      if(item)person.items.push(item)
      if(slot%12===6&&index===0)person.marks.playing=w.now+minutes+45
      const key='counter:'+(code||slot)
      person.visits[key]=(person.visits[key]||0)+1
    }
  }))
}
