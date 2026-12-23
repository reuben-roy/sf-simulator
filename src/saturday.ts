import type {Act,World,Run} from './world'
import {person} from './people'
import {place,same} from './places'
import {dedication} from './last-dance'

export const burst=5*1440+940,doors=5*1440+1080,lastSong=doors+138,nextDay=6*1440+555
export const weddingParty=[23,18,25,28,22,10,41]
export type Venue='share'|'band'|'yard'|'restaurant'
export type Booking={
  prints?:import('./album').Print[]
  duet?:string
  asked?:number
  read?:number
  reply?:'lift'|'hands'|'gig'|'silence'
  pause?:number
  pantry?:boolean
  called?:boolean
  hallRequest?:boolean
  deposit?:'offer'|'paid'|'declined'
  photos?:number
  band?:boolean
  ceremony?:Venue
  buffet?:'family'|'ray'|'crew'|'restaurant'|'outdoors'
  trays?:number
  packing?:string
  plates?:number
  paid?:number
  familyCredit?:boolean
  house?:string
  ack?:boolean
  credit?:string
  order?:'one'|'two'
}
export const venues:Record<Venue,string>={share:'a shared hall',band:'the hall with Cora’s band',yard:'the parish courtyard',restaurant:'the back room at Mina’s'}
export const hallNews:Record<Venue,string>={
  share:'Recital at six. After the last bow, the families will fold the bleachers and carry in the wedding tables.',
  band:'The couple hired the live band. The dancers get their whole show, the guests get a first waltz and the musicians get paid.',
  yard:'The recital keeps the hall. The families are setting tables in the courtyard. The wedding guests will eat under strings of lights.',
  restaurant:'The couple accepted the back room at Mina’s. The dancers have the stage until the last bow.'
}
export const targets:Record<number,string>={23:'w23',18:'mission',22:'banquet',25:'hall',28:'hall',10:'hall',41:'banquet'}
export const saturdaySpots=['banquet','hall','mission','mina']
export const isSaturday=(w:World)=>w.now>=burst&&w.now<lastSong
const name=(id:number)=>person(id).name
const involved=(w:World)=>weddingParty.includes(w.lead)
const near=(w:World,key:string)=>same(place(w.people[w.lead].at).xy,place(key).xy)
const pair=(a:number,b:number)=>a<b?a+'/'+b:b+'/'+a
function exchange(w:World,from:number,to:number,body:string,time=w.now){
  if(from===to)return
  w.texts.push({from,to,body,time,index:w.step,spot:'banquet'})
  const k=pair(from,to)
  if(!(k in w.bonds))w.bonds[k]=0
}
function keeps(w:World,who:number,item:string){
  const l=w.people[who]
  if(!l.items.includes(item))l.items.push(item)
}
function entry(w:World,who:number,at:string,title:string,text:string,time:number,cash=0){
  w.log.push({active:w.lead===who,at,who,title,text,time,cash,index:w.step})
}
export function saturdaySpot(w:World,id:number):string|undefined{
  if(!isSaturday(w)||!weddingParty.includes(id))return
  const b=w.wedding
  if(w.now<doors){
    if(id===18&&b?.reply==='lift')return 'banquet'
    if(id===22&&b?.deposit==='paid')return 'mina'
    if(id===10&&b?.photos===10)return 'banquet'
    return targets[id]
  }
  if(id===18&&b?.reply!=='lift')return 'mission'
  if([28,25].includes(id)||id===10&&b?.photos===41)return 'hall'
  return b?.ceremony==='restaurant'?'mina':'hall'
}
function request(w:World,b:Booking,time:number){
  b.asked=time
  exchange(w,23,18,'Any chance you can bring the van? The ceiling just went at 24th Street Hall. Eighty dinners on the counter. I need to get them out.',time)
}
export function roomForRay(w:World){
  const l=w.people[18]
  if(l.hasRoom)return 'room'
  if(l.items.includes('Shop claim ticket'))return 'shop'
  if(l.items.includes('Restored demo'))return 'studio'
  return ''
}
function callBack(w:World,b:Booking,time:number){
  const ready=roomForRay(w)
  if(ready){
    b.reply='lift'
    exchange(w,18,23,ready==='room'?'My stuff is at the new place already. Meet you at the back door.':'I know where to put my things. Keep the loading door open. I’ll miss the first set.',time)
  }else{
    b.reply='gig'
    exchange(w,18,23,'Sorry I went quiet. That van is full of everything I own. I’m on the bill tonight. Can I send a couple of hands?',time)
  }
}
export function bookVenue(w:World,b:Booking,venue:Venue,at=w.now){
  if(b.ceremony)return
  b.ceremony=venue
  w.flags.hall=w.flags['event'+burst]=hallNews[venue]
  if(b.deposit==='offer'&&venue!=='restaurant'){
    b.deposit='declined'
    exchange(w,22,23,'I’ve let the hold go. I’m bringing the boxes of napkins over now.',at)
  }
}
function settle(w:World,b:Booking){
  if(!b.ceremony)bookVenue(w,b,'yard',doors)
  const hall=b.ceremony!
  b.buffet=b.reply==='lift'?'ray':b.pantry?'family':b.reply==='hands'?'crew':hall==='restaurant'?'restaurant':'outdoors'
  const moved=b.buffet!=='outdoors'
  b.plates=b.trays===undefined?(moved?80:56):Math.min(80,b.trays*10+(moved?20:0))
  const lug=b.buffet==='family'?'The cousins hand off the pans in pairs.':b.buffet==='crew'?'The stage crew keeps the tortillas warm in flight cases.':
    b.buffet==='restaurant'?'Mina’s cooks finish the last four pans.':b.buffet==='ray'?'Ray and Luz lift out the last hot pan together.':b.plates===80?'Every carrier reaches the kitchen intact.':'Two neighbors come through the door with enormous stockpots.'
  const table=b.plates===80?'Eighty hot dinners.':b.plates+' of Luz’s dinners, with soup and bread to fill the gaps.'
  b.house=hallNews[hall]+' '+lug+' '+table
  w.flags.hall=b.house
  const credit=b.familyCredit||w.people[23].items.includes('Family menu photo')?'Luz & family':'Luz'
  b.credit=credit
  const dinner=b.paid=80+2*b.plates
  const where=hall==='restaurant'?'mina':'hall'
  w.people[23].cash+=dinner
  keeps(w,23,'First catering receipt')
  entry(w,23,where,'First catering receipt',credit+' · '+b.plates+' plates and the kitchen fee. The couple paid you $'+dinner+'.',doors,dinner)
  if(hall==='band'){
    w.people[28].cash+=60
    keeps(w,28,'Signed band contract')
    entry(w,28,'hall','Second set','The couple pay the players directly. You keep $60 for leading the dance.',doors,60)
  }
  if(b.photos){
    const id=b.photos
    w.people[id].cash+=115
    keeps(w,id,'Wedding photo credit')
    entry(w,id,where,'Photo credit','The couple paid $115 for the photographs. The credit on the cover reads “'+name(id)+'.”',doors,115)
  }
  if(b.reply==='lift'){
    keeps(w,18,'A plate from Luz')
    exchange(w,23,18,'I put a plate aside for you. The band saved you a seat for the last song.',doors)
  }else if(b.asked!==undefined){
    exchange(w,23,18,b.reply==='hands'?'Your two friends saved dinner. Thank you.':'We got through. I wish I’d known sooner. I kept calling the same number.',doors)
  }
  if(b.hallRequest||b.called)exchange(w,25,23,'Send everyone to '+(where==='mina'?'Mina’s. I’ll redirect the early arrivals.':hall==='yard'?'the Madrid Street courtyard. There’s space under the lights.':'the hall on Madrid. The first dance is yours.'),doors)
  for(const id of weddingParty)entry(w,id,id===18&&b.reply!=='lift'?'mission':id===25||id===28||id===10&&b.photos===41?'hall':where,'Six o’clock',b.house,doors)
}
function followUp(w:World,b:Booking){
  const complete=b.plates===80
  const photo=b.photos===41
  const subject=complete?'The word is out about the dinners.':'A guest wants to know who got the soup together at the last minute.'
  exchange(w,photo?41:10,23,subject+' Someone wants your estimate for a lunch for thirty. Can I pass your number along?',nextDay)
  exchange(w,28,25,b.ceremony==='band'?'There’s a bass part with your name on it next month. Paid, too.':b.ceremony==='share'?'Both families put the chairs back. Even the little ones. Keep Tuesday free for us?':'We got to do the last turn twice. Thank you for keeping your word.',nextDay)
  if(b.reply==='lift')exchange(w,40,18,'The booker filled your slot. I kept a microphone up for the encore. Did you get anything to eat?',nextDay)
  if(b.reply==='silence'||b.reply==='gig'){
    if(w.lead===18)exchange(w,23,18,b.reply==='silence'?'I kept checking for your name. Can we get coffee before work?':'I hope the set went well. Can we get coffee before work?',nextDay)
    else exchange(w,18,23,'I owe you an explanation. Coffee on me, if you have ten minutes.',nextDay)
  }
  if(b.deposit==='paid'&&!b.ack)exchange(w,23,22,'I have your receipt. The couple want your address to send a check. Should we bring it in person?',nextDay)
  w.flags.weddingMorning=subject
}

export function advanceSaturday(w:World,before:number){
  if(w.now<burst||before>=nextDay)return
  const b=w.wedding??={}
  if(before<burst){
    if(w.lead!==41)exchange(w,41,23,'The ceiling’s dripping through the seats. Where can I put the cake?',burst)
    if(w.lead!==23)exchange(w,23,22,'The hall just flooded. Do you know who’s around to help move dinner?',burst)
    if(w.lead===25)exchange(w,28,25,'I heard about 24th. We’re still on for tonight, right? The families are already here.',burst)
    else exchange(w,25,28,'Luz needs a dry room by six. I told her it was your booking. Can we talk?',burst)
    if(w.lead===10)exchange(w,41,10,'Everything is soaked except the camera. Are you still coming? I think I can do it.',burst)
    else exchange(w,10,41,'Keep the camera dry. Do you want the pictures tonight, or should I take them?',burst)
    if(w.lead!==23)request(w,b,burst)
  }
  if(b.asked!==undefined&&w.lead!==18&&!b.reply&&b.pause===undefined){
    if(w.now>=b.asked+3)b.read??=b.asked+3
    const at=b.asked+(roomForRay(w)?17:63)
    if(w.now>=at&&at<doors-20)callBack(w,b,at)
  }
  if(before<doors&&w.now>=doors){
    if(b.asked!==undefined&&!b.reply)b.reply='silence'
    settle(w,b)
  }
  if(before<nextDay&&w.now>=nextDay)followUp(w,b)
}

export function weddingIntro(w:World):string{
  const b=w.wedding
  if(!b)return ''
  if(w.now>=nextDay)return w.flags.weddingMorning??''
  if(w.now>=doors)return b.house??''
  if(w.lead===23){
    if(b.reply==='lift')return b.trays!==undefined?'Ray is coming. The carriers are by the door, and the first guests arrive at six.':'Ray is coming. Get the pans off the wet counter. The first guests arrive at six.'
    if(b.reply==='hands')return 'Two stagehands are on their way. They can save the food. There’s still the question of a room.'
    if(b.reply==='gig')return 'Ray can’t come. The food is still hot, and your cousin has a key to the prep kitchen.'
    if(b.read!==undefined)return 'Ray read your message. The phone is still quiet. '+(b.trays===undefined?'Your cousin is holding a stack of foil lids.':'Your cousin double-checks every lid.')
    if(b.asked!==undefined)return 'The message went through. Upstairs a chair scrapes, then a whole lot of water hits the floor.'
    if(b.trays!==undefined)return 'The tap is closed. '+b.trays*10+' hot dinners are sealed. Who has the key to a dry dining room?'
    return 'A pipe just burst. You cooked for eighty people. The food is still dry, but the dining room is filling with water.'
  }
  if(w.lead===18){
    if(b.pause!==undefined&&!b.reply)return 'Luz knows you read it. Your first cymbal is still in its case. Miles waves to you from the stage.'
    if(b.reply==='lift')return 'Luz has your word. The first set goes to the substitute drummer.'
    if(b.reply)return b.reply==='gig'?'The first set is still yours. Luz has your answer.':'There’s still time for soundcheck. The crew has the back-door code.'
    return (roomForRay(w)==='room'?'Your bedding is in your new room.':roomForRay(w)==='shop'?'Omar kept the shelf free for your boxes.':roomForRay(w)==='studio'?'Zia still has a spare studio key.':'Your bedding, kettle and birthday cards are in the van. Miles still thinks you live on Folsom.')+' The first paid set in months starts at six.'
  }
  if(w.lead===25)return 'The couple need a place to eat. Your key fits the parish hall, but Cora’s families have had that room circled on their calendars for months.'
  if(w.lead===28)return 'Your dancers are already in costume. The couple want your stage. Your oldest partner is retiring after tonight.'
  if(w.lead===22)return 'You only know the cook. Mina can still hold a dining room for a $260 deposit. The couple have not said what they want.'
  if(w.lead===10)return 'You could put down the camera and dance with Cora for once. Noa has never covered a wedding alone.'
  if(w.lead===41)return 'Doreen’s camera is dry. You practiced the lighting for weeks, in the one room nobody can use.'
  return 'A pipe let go at the wedding hall on 24th. The food is hot. The couple have 80 people to feed.'
}


export const preparation:Record<number,string>={
  23:'Finish the eighty dinners',18:'Help the band load in',22:'Bring the place cards',
  25:'Set up the chairs',28:'Run the dress rehearsal',10:'Practice your duet',41:'Check the portrait lights'
}
export function atWedding(w:World){
  return isSaturday(w)&&(involved(w)||near(w,'hall')||near(w,'banquet')||w.wedding?.ceremony==='restaurant'&&near(w,'mina'))
}
export function activityPhone(w:World){
  return w.texts.filter(m=>m.spot==='banquet'&&(m.to===w.lead||m.from===w.lead)).sort((a,b)=>a.time-b.time)
}
export function saturdayActions(w:World):Act[]{
  const id=w.lead,l=w.people[id]
  const b=w.wedding
  const out:Act[]=[]
  if(w.now<burst){
    if(w.now>=5*1440+390&&targets[id]&&near(w,targets[id])){
      out.push({id:'saturday:prep',group:'here',label:preparation[id],minutes:burst-w.now,food:25,hint:'Until 3:40 pm',
        outcome:'It’s 3:40. The ceiling at 24th Street Hall has just come down over a row of empty seats. Check your phone.'})
    }
    return out
  }
  if(!b)return out
  const add=(token:string,label:string,minutes:number,other:number|undefined,outcome:string,effect:()=>void,extra:Partial<Act>={})=>{
    out.push({id:'saturday:'+token,group:'wedding',label,minutes,other,outcome,effect,...extra})
  }
  if(w.now>=doors&&w.now<nextDay+1440*5&&b.deposit==='paid'&&id===22&&!b.ack){
    add('ack','Take the couple’s reimbursement',5,23,'The couple cover the $260 deposit. Luz gives you the restaurant’s handwritten receipt.',
      ()=>{b.ack=true;keeps(w,22,'Receipt from Mina’s');exchange(w,22,23,'It cleared. Thanks for following up on the deposit.')},{cost:260})
    add('gift','Make the deposit a wedding present',5,23,'The couple fold your name into the story they tell about the wedding.',
      ()=>{b.ack=true;keeps(w,22,'A wedding toast');exchange(w,22,23,'Please tell them it’s my present. I’ll come by for the pictures.')})
  }
  if(w.now>=nextDay){
    if(w.now<nextDay+1440*5&&id===23&&!b.order){
      const who=b.photos===41?41:10
      add('lunch','Send an estimate under your own name',20,who,
        'Your name goes at the top of an estimate for thirty lunches. You set a deposit and a deadline before you sign.',
        ()=>{b.order='one';keeps(w,23,'Second order · thirty lunches');exchange(w,23,who,'Please send them my number. I can handle thirty at lunch.')})
      add('family','Split the order with your cousin',15,who,
        'You write two names on the estimate. In return you get the use of your cousin’s oven every Friday.',
        ()=>{b.order='two';keeps(w,23,'Fridays in the family kitchen');exchange(w,23,who,'Yes, for both of us. I’ll send a family menu.')})
    }
    return out
  }
  if(!atWedding(w))return out
  if(w.now>=doors){
    const there=b.ceremony==='restaurant'?'mina':'hall'
    if(near(w,there)&&l.marks.reception===undefined){
      const label=b.plates===80?'Sit down with the guests':'Pass the bread and soup'
      add('meal',label,25,id===23?41:23,(b.plates===80?'The last hot plate comes back clean. ':'No one remembers who brought the sourdough. ')+(id===23?'A guest asks you to sign their menu.':'Luz writes her name on the menu before she hands it to you.'),
        ()=>{l.marks.reception=w.now;keeps(w,id,'Luz’s wedding menu')},{food:61,energy:8})
    }
    if(id===18&&w.now<doors+45&&near(w,'mission')&&b.reply!=='lift'&&l.marks.paidSet===undefined&&l.marks.work!==5){
      add('show','Play the opening set',45,40,'Miles calls your name. Forty-five minutes later you fold your share of the door into the lining of your case.',
        ()=>{l.marks.paidSet=w.now;l.marks.work=5;keeps(w,18,'Pay envelope from Miles');exchange(w,18,40,'I counted it twice. My first paid set in months. Thank you.')},{cost:85})
    }
    return out
  }
  if(id===23){
    if(b.asked===undefined&&w.now<doors-15)add('ask','Text Ray for help',4,18,'“Any chance you can bring the van?” The screen says delivered. Four minutes later it changes to read.',()=>request(w,b,w.now))
    if(!b.called&&!b.ceremony){
      add('askhall','Call Father Tomás',5,25,'The line crackles. “I have a key, Luz. I just have to ask the dancers.”',()=>{
        b.called=true
        exchange(w,23,25,'Can we use the parish hall? Dinner is ready. The tables are under water.')
      })
    }
    if(!b.pantry){
      const own=l.items.includes('Kitchen contact'),wide=l.items.includes('Pan templates')
      add('familyhelp',own?'Call the cook Mina recommended':wide?'Fit the pans using Mina’s templates':'Put your cousin on the menu',own?7:wide?12:25,41,
        own?'The other cook has a complete second kitchen free until six. You can keep the trays warm there.':wide?'Your tracing fits the warming oven exactly. Your cousin can hold every pan until the room is ready.':'Your cousin opens up the prep kitchen, then hands you a pen. Two names on every menu.',
        ()=>{b.pantry=true;b.familyCredit=!own&&!wide;exchange(w,23,41,'I have a place to keep the trays warm. Take the cake to the dry side of the doorway.')})
    }
    if(b.deposit==='offer'&&!b.ceremony){
      if(w.people[22].cash>=260)add('takeoffer','Accept Anika’s offer with the couple',8,22,'The couple say yes. Mina takes Anika’s $260 deposit and sends an address for all eighty guests.',()=>{
        b.deposit='paid'
        w.people[22].cash-=260
        entry(w,22,'banquet','A restaurant deposit','The couple chose Mina’s. The $260 deposit came out of your account.',w.now,-260)
        bookVenue(w,b,'restaurant')
        exchange(w,23,22,'The couple said yes to Mina’s. Thank you. We’ll get the deposit back to you after the toast.')
      })
      add('decline','Keep dinner close to the families',5,22,'Half the guests are already on Madrid Street. You give up the hold at Mina’s. Anika keeps the deposit.',()=>{
        b.deposit='declined'
        exchange(w,23,22,'Let the hold go. We’ll keep everyone in the neighborhood. Can you find two more tables?')
      })
    }
  }
  if(id===18&&b.asked!==undefined&&!b.reply){
    const option=roomForRay(w)
    const react=(reply:Booking['reply'],body:string)=>{
      b.read??=w.now
      b.reply=reply
      exchange(w,18,23,body)
    }
    if(w.now<=doors-30)add('lift',option==='room'?'Leave the first set to the substitute':option==='shop'?'Use Omar’s shelf and help Luz':option==='studio'?'Use Zia’s spare key and help Luz':'Tell Miles where you sleep and help Luz',
      option?18:29,23,
      (option?'There’s room for every hot pan. ':'Miles takes the bedding without asking how long. ')+'Someone else gets the $85 opening set. You promise Luz you’ll help with dinner.',
      ()=>react('lift','I can do it. I’ll meet you by the back stairs. Put a towel over the hot handles.'),{hint:'Give up the $85 set'})
    if(w.now<=doors-15)add('hands','Ask the stage crew to help',10,23,'Two stagehands know the back stairs. One asks you to cover his Sunday load-out. You write it on your wrist.',
      ()=>{react('hands','I can send two people to help carry. Can you meet them at the stairs?');keeps(w,18,'Sunday load-out for the crew')})
    add('gig','Tell Luz you have to play',4,23,'“Okay,” she says. The typing dots come and go twice. Miles is pointing at the stage clock.',
      ()=>react('gig','I can’t get there and back before my set. I’m sorry. Keep trying the church.'))
    if(b.pause===undefined)add('quiet','Leave the message on read',16,23,'You put the phone facedown on a flight case and tune the floor tom. Luz can see that you read her message.',
      ()=>{b.read??=w.now;b.pause=w.now})
  }


  if(id===25&&!b.ceremony){
    if(!b.hallRequest)add('key','Ask Cora before lending the key',5,28,'You stay by the locked doors while the dancers finish a turn. Cora holds out her hand for the schedule.',()=>{
      b.hallRequest=true
      exchange(w,25,28,'I have the key. You have the booking. Could the wedding come in after the last dance?')
    })
    add('yard','Keep the booking and open the courtyard',12,23,hallNews.yard,()=>{
      bookVenue(w,b,'yard')
      exchange(w,25,23,'We can set out tables under the lights. The dancers keep the hall. Bring sweaters.')
    })
  }
  if(id===28&&!b.ceremony){
    const f=dedication(w,'hall')
    add('share','Offer the room after the last bow',12,25,hallNews.share+(f?.fresh?' The marigolds stay by the stage for both shows.':''),()=>{
      bookVenue(w,b,'share')
      exchange(w,28,25,'Keep the floor clear until the last bow. Then both families can help us turn the room around.')
    })
    add('band','Negotiate a second set for the band',18,23,hallNews.band+' Your fee for leading the dance will be $60.',()=>{
      bookVenue(w,b,'band')
      exchange(w,28,23,'The couple agreed to pay our band. We can use the same lights. What’s their first song?')
    },{hint:'$60 at six'})
    add('recital','Keep the recital as promised',5,25,hallNews.yard,()=>{
      bookVenue(w,b,'yard')
      exchange(w,28,25,'We promised the full program. Let’s give the couple our lights for the courtyard.')
    })
  }
  if(id===22&&!b.deposit&&!b.ceremony){
    const met=w.plans.some(p=>p.done&&[p.a,p.b].includes(22)&&[p.a,p.b].includes(23))||w.log.some(l=>l.time<burst&&(l.who===23&&l.other===22||l.who===22&&l.other===23))
    add('deposit',met?'Call Luz about Mina’s spare room':'Ask the cook before offering $260',6,23,
      'Mina holds the room. Luz has to get the couple’s consent before any money changes hands.',()=>{
        b.deposit='offer'
        exchange(w,22,23,(met?'Good to see you again, even today. ':'Anika here, from table nine. ')+'I could cover a $260 deposit at Mina’s. Will you ask them before I do?')
      },{reason:l.cash<260?'You need $260 to offer a deposit':undefined,hint:'Only charged if accepted'})
    add('napkins','Find the people setting up tables',12,23,'The names on the place cards are finally turning into faces. A man in a good shirt takes the other end of the first table.',()=>{
      b.deposit='declined'
      exchange(w,22,23,'I found six people for tables and chairs. We’ll help wherever they decide.')
      keeps(w,22,'Handwritten table plan')
    })
  }
  if((id===10||id===41)&&!b.photos){
    const who=id===10?41:10
    for(const n of [41,10]){
      const noa=n===41
      add(noa?'noa':'doreen',noa?(id===41?'Take the wedding yourself':'Hand Noa the camera'):(id===10?'Keep the booking':'Ask Doreen to lead'),8,who,
        noa?'Noa’s name goes on the order. Doreen tucks her glasses into the camera bag and asks Cora for a dance.':'Doreen will shoot the wedding. Noa gets a borrowed flash and the afternoon to photograph friends before graduation.',()=>{
          b.photos=n
          exchange(w,id,who,n===id?'I’ll take it. Put my name on the order with the $115 fee.':'The couple are happy for you to do it. The $115 fee goes to you.')
        },{hint:'$115 to '+name(n)+' at six'})
    }
  }
  if(involved(w)&&w.now<doors){
    const there=id===18&&b.reply!=='lift'?'mission':b.ceremony==='restaurant'?'mina':'hall'
    if(near(w,there))add('doors',there==='mission'?'Stay for soundcheck until six':'Help set up until six',doors-w.now,id===23?28:23,
      there==='mission'?'The house lights fade. The room goes quiet.':'The first guests are walking in.',()=>{},{hint:'Finish preparations'})
    else if(near(w,'mission')&&id===18)add('doors','Help Luz and return by six',doors-w.now,23,'You get back just in time to hear the fill you wrote, played by someone else.',()=>{},{hint:'Dinner comes first'})
    else if(near(w,'banquet'))add('doors','Help in the kitchen until six',doors-w.now,id===23?(b.ceremony==='restaurant'?22:28):23,
      'The last door swings shut. Check the phone to see where everyone ended up.',()=>{},{hint:'Finish preparations'})
  }
  return out
}

// A short entry point to the same Saturday available in a full week.
// Let every resident follow their working week before taking a seat at the table.
export function backgroundWeek(w:World):Act{
  if(w.step!==0||!involved(w))throw Error('This life is already underway.')
  return {id:'saturday:week',group:'story',label:'The week before the wedding',minutes:5*1440,food:68,energy:100,
    outcome:'You kept your usual routine until Saturday morning. The wedding is this evening.'}
}
export function saturdayRun(first:number):Run{
  if(!weddingParty.includes(first))throw Error('No call sheet for this person.')
  return {first,steps:['saturday:week','travel:'+targets[first]+':bus','saturday:prep']}
}
