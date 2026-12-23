import type {Crossing} from './crossings'

type Answer=Crossing['answers'][number]
export type Dinner={
  name:string
  to:number
  label:string
  minutes:number
  text:string
  title:string
  question:string
  answers:[Answer,Answer]
  morning:[number,string]
}
const reply=(label:string,send:string,give:string,text:string,minutes=5):Answer=>({label,text,minutes,bond:minutes>5?2:1,send,give})

// These decisions belong to one particular Thursday. Earlier possessions
// supply physical evidence, so the same line means something different
// depending on what happened before dinner.
export function dinnerOptions(id:number,items:string[]):Dinner[]{
  switch(id){
    case 1:{
      const split=items.includes('Revised payroll plan')
      return [{
        name:'payroll',to:2,minutes:15,
        label:split?'Let Imani show the revised payroll plan':'Tell Imani why you can wait for a salary',
        text:split?'Theo puts the revised plan under the check. Imani takes a pen to the zero beside his name.':'“Dad’s place is empty. I could live there for a year.” The kitchen calls Imani twice before she answers.',
        title:'The zero on the page',
        question:split?'Your name is finally first on the page. Theo could be asking you to take the whole risk next year. Grace wants to see the numbers.':'Your cofounder can live rent free. You’re still holding the tray. Grace is close enough to hear if you raise your voice.',
        answers:[
          reply('Tell Grace what a month costs','I told her what the shifts actually pay. We both need a salary in writing.','Two salaries in writing','You turn over a check and work backward from your rent. Grace asks Theo to pass the salt and a second pen.',20),
          reply('Put a date on the arrangement','Six weeks. We look at it again in six weeks, even if the account is empty.','Six-week review','The zero gets an expiration date. You slide the page into your apron.')
        ],
        morning:[3,'Your two names are on the same line of my draft now. Please read the small print together.']
      }]
    }
    case 2:{
      const demo=items.includes('Two-band demo')
      return [{
        name:'payout',to:1,minutes:12,
        label:demo?'Hand Theo the two-band demo':'Ask Theo to cover the door while you pitch',
        text:demo?'Imani folds the receipt in two. “You’re the opener. Tell me where your money went.” Theo pulls up a chair.':'Theo takes the pencil. Imani sits for the first time all evening. The next customer gives Theo a name that isn’t on the list.',
        title:demo?'The opening act':'A party of five',
        question:demo?'Imani wants you to play a musician who hasn’t been paid. Your own slide says every payment goes out on time.':'Five people are waiting under the awning. Imani has just started talking. Mina keeps a paper book next to your tablet.',
        answers:demo?[
          reply('Show Grace the missing payment','We showed her the bug. She still wants to see the fix.','Opener’s receipt','You say the number out loud. Grace takes a picture of the receipt instead of the slide.',10),
          reply('Give Imani the microphone','I scrapped slide four. Can we put that receipt in instead?','Marked-up slide four','You ask one question and let her answer. The demo runs three minutes over.')
        ]:[
          reply('Search the paper book','Found them under the old phone number. We need another way to look people up.','Reservation book rubbing','There are two entries with the same number. A handwritten anniversary note singles out the right one.',12),
          reply('Ask Mina for a hand','Mina had already set a place for them. Remind me to thank her.','Handwritten seating chart','Mina knows them by sight. On the way back she shows you the table she always keeps free.')
        ],
        morning:[7,'Your name is on the guest copy. I kept the one with the notes on it behind the register.']
      }]
    }
    case 3:{
      const privateNight=items.includes('Two rehearsal passes')
      const sample=items.includes('Tour budget sample')
      const reference=items.includes('Customer interview slot')
      return [{
        name:'introduction',to:13,minutes:10,
        label:privateNight?'Keep your promise and put the guest list away':sample?'Ask Kit about the tour receipts':reference?'Offer Kit the customer call instead of a pitch':'Ask Kit before introducing anyone',
        text:privateNight?'Grace turns the name cards face down. Kit waves to his mother across a crowded room.':sample?'Grace puts three sugar packets on the table. “One per shoebox. Where would you start?” Kit laughs.':'Grace slips Kit the guest list under his napkin. Nobody has been introduced yet.',
        title:'Your name in pencil',
        question:privateNight?'Grace gave you the night off. You do know a tour manager who would love that software. Your mother is waiting with tea.':'You came to see family. A good booker could save your tour manager three nights of work. Grace has left the decision to you.',
        answers:[
          reply('Write down the tour manager’s number','Here’s Ana’s number. She said to ask about the balcony seats.','Tour manager’s number','You pass a phone number to Grace. The founders get a potential customer and you get your chair back.',10),
          reply('Turn the guest list into a scorecard','I’d like the rest of tonight with Mom. Thank you for asking first.','Guest list with a mahjong score','Your mother is up by forty points before anyone notices what you wrote on the back.')
        ],
        morning:[2,'Thanks for asking him. The woman at the till gave me the sort of introduction I could never get in a conference room.']
      }]
    }
    case 7:{
      const half=items.includes('Half-room plan')
      const map=items.includes('Back-door map')
      return [{
        name:'curtain',to:26,minutes:25,
        label:map?'Put June’s map up by the side door':half?'Pull the curtain on the half-room plan':'Give June the key to the side door',
        text:map?'Mina pins the little map beside the kitchen door. Someone draws a fish in the alley cat’s mouth.':half?'Mina slides the curtain out. The first tile hits the felt. On the other side of the fabric, Grace starts to laugh.':'Mina keeps six tables for regulars. She gives June the little brass key so her date can come in quietly.',
        title:'A quiet entrance',question:'Someone is waiting just outside with a paper bag of almond cookies. You had planned to slip in together. Now Mina needs help keeping the aisle clear.',
        answers:[
          reply('Let your date hold the door','We’re on door duty for the next ten minutes. Save us a pot of jasmine.','Almond cookies','Your date learns four names, drops a cookie and meets the alley cat before you get to the first table.',10),
          reply('Take the window table together','We’re at the window. No speeches tonight, please.','Two cups by the window','For ten minutes you have the whole window to yourselves. Someone leaves a second pot of tea.')
        ],
        morning:[26,'The regulars put the tables back and counted out the tips. One almond cookie left. I wrote your name on it.']
      },{
        name:'private',to:3,minutes:35,label:'Give Grace all twelve tables',
        text:'The deposit clears the restaurant account. Mina calls each regular herself. June carries the tiles up the back stairs.',
        title:'A private room',question:'You paid for a quiet room. The regulars are upstairs moving furniture, and some of them have to climb the stairs one at a time.',
        answers:[
          reply('Move your dinner to the window side','We only need the window tables. Keep the deposit and let them back in.','Signed change of plan','You bring the chairs back down. The clatter of tiles makes it easy to have a private conversation.',20),
          reply('Send dinner up to the regulars','Please send four steamers upstairs on my bill. I’m sorry we pushed them out.','Four extra steamers','You carry the first basket up yourself. June lets you set it down before she tells you who had to go home.',10)
        ],
        morning:[3,'Your staff stayed an extra hour. My assistant confirmed the extra pay with the kitchen. The founders are still talking.']
      },{
        name:'decline',to:3,minutes:8,label:'Turn down the private booking',
        text:'Mina puts the reservation book away. All twelve tables stay open. The staff bring out extra chairs and Grace pulls her coat back on.',
        title:'Dinner for one',question:'The assistant who booked the room has already gone home. You can still eat here if you wait like everyone else.',
        answers:[
          reply('Write your own name on the list','Put me down for one. I have a book and I’m happy to wait.','A place on the list','You finish a chapter. When your name is called, Imani is sitting at the next table.',25),
          reply('Take the food to go','I’ll take those buns for the road. I’ll ask earlier next time.','Takeout slip','Mina slips in a spare napkin. Someone has written the quiet hours of the restaurant on it.')
        ],
        morning:[26,'The regulars want to hold the room one Thursday a month. They asked me to find out what that would really cost.']
      }]
    }
    case 13:{
      const route=items.includes('Kitchen shortcut')
      const house=items.includes('Cottage clipping')
      return [{
        name:'tenminutes',to:26,minutes:10,
        label:house?'Show June Mom’s clipping':route?'Take June’s shortcut and find Mom':'Ask June for ten minutes alone with Mom',
        text:house?'Kit unfolds a clipping of a house with a lemon tree. June knows the block. She keeps a finger on the photograph while he calls his mother.':route?'Kit follows the little map past the recycling bins. The usual chair has a sweater over the back. His mother saved it.':'Kit puts his phone beside June’s tiles. “Ten minutes. Tell them you haven’t seen me.” His mother pulls out a chair.',
        title:'The empty chair',question:'Someone recognizes Kit’s coat. His mother has just taken his hand. Your date wants to know who’s playing the fourth seat.',
        answers:[
          reply('Teach your date the first hand','We played a whole hand without you. Take your time.','Beginner’s scorecard','Your date draws the wrong tile twice and wins anyway. Nobody looks toward the kitchen.',25),
          reply('Send a pot of tea into the kitchen','Your tea is on the counter. I told them the jacket was mine.','Jasmine tea for two','The cook puts out two cups. Your date helps you try on the jacket.')
        ],
        morning:[7,'Your mother left her sweater here. She said you two finally got to talk.']
      }]
    }
    case 26:{
      const cards=items.includes('Two place cards')
      return [{
        name:'fourth',to:13,minutes:15,
        label:cards?'Set out the two place cards and deal Kit in':'Offer Kit a seat beside your date',
        text:cards?'June lays down two name cards. Kit makes a third from the end of a menu and writes “student” on it.':'June sets out four cups. Kit is the only person at the table who knows how nervous she is.',
        title:'Your old teacher',question:'June taught you to play twenty years ago. She has just discarded the tile you need. Her date is trying to remember what a dragon looks like.',
        answers:[
          reply('Take the tile and call the hand','Your date wants a rematch. I’ve promised the same table next Thursday.','Rematch at table eight','The table erupts. June’s date is already gathering up the tiles for another round.',12),
          reply('Ask June for a refresher','Thanks for explaining it one more time. I liked getting to be your student again.','Kit’s place card','You pretend to forget how the winds go. June leans across the table, back in her element.',10)
        ],
        morning:[13,'I found your good scarf on the back of the chair. I liked your date. Can I say that yet?']
      }]
    }
    default:return []
  }
}
