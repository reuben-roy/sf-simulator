import type {Act,World} from './world'
import {person} from './people'

export type SmallStory={
  title:string; jacket:[string,string]; writer:string; hue:string; ink:string; scene:number
  start:string; question:string; guesses:[string,string]; correct:0|1; end:string
}
export const storiesOnLoan:SmallStory[]=[
  {
    title:'One Light Left',jacket:['One Light','Left'],writer:'Lo Cruz',hue:'#183d46',ink:'#ffaf66',scene:0,
    start:'All of Bernal went dark. All but one window. From the roof, Ada watched it climb from the first floor to the second, then the third. In each window it stopped just long enough for somebody to wave.',
    question:'Who’s carrying the light?',guesses:['The super','The birthday girl'],correct:1,
    end:'Three flights of stairs, nine candles, one wish. They opened every door so the neighbors could sing. Ada heard the “and many more” all the way up on the roof.'
  },{
    title:'The Empty Chair',jacket:['The Empty','Chair'],writer:'J. P. Venn',hue:'#812f29',ink:'#ffda9c',scene:1,
    start:'Every Sunday at four, a man came in for a haircut. Same barber, same chair, same photo of a man who looked a lot like him. The barber clipped a clean cape around his neck. She never picked up the scissors.',
    question:'Who’s in the photograph?',guesses:['Her father','His favorite actor'],correct:0,
    end:'“Your sideburns are uneven again, Dad,” she said. He made an indignant face. Her brother made the very same face. They could still crack each other up that way.'
  },{
    title:'A Negative Tide',jacket:['A Negative','Tide'],writer:'Mae Tao',hue:'#233467',ink:'#78d4c8',scene:2,
    start:'Two empty shoes stood at the tide line. Forty paces apart. Both left feet, both full of sand. An older woman pointed a camera at each shoe in turn, then asked me what time the sun would set.',
    question:'What does she need the shoes for?',guesses:['To frame a photograph','To mark a goal'],correct:1,
    end:'At five the grandchildren came running. She had just enough light left to get the whole team into a picture. Then she handed me the camera and went in goal.'
  },{
    title:'Downstairs Again',jacket:['Downstairs','Again'],writer:'N. Nolan',hue:'#644062',ink:'#f8b9a2',scene:3,
    start:'Each time Ester dropped a quarter into the machine, the woman in the dryer opposite waved. Ester could only see her when the clothes parted. So she poured in the rest of the roll and pulled up a stool.',
    question:'What’s on the other side?',guesses:['A dance studio','A second laundromat'],correct:0,
    end:'The dryers had polished steel doors. In the round reflection of the front window her wife was practicing the last turn of the afternoon. Ester knew exactly when to wave back.'
  },{
    title:'The Sweet End',jacket:['The Sweet','End'],writer:'Pia West',hue:'#276044',ink:'#f8cb57',scene:4,
    start:'The kid from the Sunset ordered a cake that said HAPPY IRTHDAY. Every year the baker put the missing B back in. Every year the kid paid full price, sighed and scraped it off.',
    question:'Where does the missing B belong?',guesses:['On a second cake','On a little jersey'],correct:1,
    end:'This time the baker waited. The kid pulled out a tiny second baseman made of sugar and stuck a B on his chest. “He just made the team,” he said.'
  },{
    title:'Two O’Clock Fog',jacket:['Two O’Clock','Fog'],writer:'Marlowe Lai',hue:'#47586c',ink:'#ffd598',scene:0,
    start:'The fog came up over Twin Peaks at two. A driver without a passenger eased to the curb and opened the rear door. Fifteen seconds later the driver closed it and thanked the empty seat.',
    question:'Who gets the next ride?',guesses:['A wedding guest','A piano'],correct:0,
    end:'“You make it look easy,” the learner said, getting out of the front seat. “My mother has a train six feet long and I’m supposed to do it without stepping on it.”'
  },{
    title:'The Last Stop',jacket:['The Last','Stop'],writer:'Kara Day',hue:'#873f27',ink:'#ffd1be',scene:5,
    start:'A man in a white shirt rode the 49 to the end of the line. He had six red roses when he got on at Mission and 16th. He had seven when he got off. Nobody sat beside him.',
    question:'Where did the seventh come from?',guesses:['His sleeve','The driver'],correct:0,
    end:'The magician had been practicing with a full bus for two weeks. When my son started to clap he blushed harder than the roses.'
  },{
    title:'In the Stacks',jacket:['In the','Stacks'],writer:'Rue Brooks',hue:'#214447',ink:'#c1e9b0',scene:1,
    start:'The pencil marks were always on page 82. In recipe books, travel guides, even in a history of Sutro Baths. There was a new mark every Thursday. This week there were two.',
    question:'What does a mark mean?',guesses:['A reader finished','Someone wants to meet'],correct:1,
    end:'There were two people waiting at table 82. Each had brought the other a book. Under the library rules this was as close as they could get to a dinner date.'
  }
]

export type Copy={serial:number;story:number;from:number;slip:0|1|2;guess?:number;reader?:number}
export type Library={shelf:Copy[];bag:Record<number,Copy>}
export const slips=['I turned the page too soon.','Read it aloud to somebody.','I’d buy the last line a coffee.']
export const counterCopies:Copy[]=[42,21,39].map((from,i)=>({serial:i+1,story:i,from,slip:i as Copy['slip']}))
export const stock=(w:World)=>w.library?.shelf??counterCopies
export const inHand=(w:World):Copy=>w.library?.bag[w.lead]??{serial:w.lead+3,story:3+(w.lead*7)%5,from:w.lead,slip:0}
export const titleOf=(copy:Copy)=>storiesOnLoan[copy.story].title
export const spine=(copy:Copy)=>'Paperback · '+titleOf(copy)
export function reading(w:World,swap:Act|undefined,slot:number,guess:number,slip:number,write:boolean):Act{
  const volume=stock(w)[slot]
  if(!swap||swap.id!=='localcafe'||!volume||!Number.isInteger(slot)||![0,1].includes(guess)||
    ![0,1,2].includes(slip)||write&&volume.from===w.lead)throw Error('That paperback is unavailable.')
  const from=w.lead,other=volume.from
  const book=storiesOnLoan[volume.story],next=inHand(w)
  const won=book.correct===guess
  const verdict=won?'You called it.':'The ending catches you by surprise.'
  const answer=book.guesses[guess]
  const address=person(other).name
  return {
    ...swap,id:'book:'+slot+guess+slip+Number(write),label:'Take “'+book.title+'”',other:write?other:undefined,
    outcome:verdict+' '+book.end+'\n\nYou leave “'+titleOf(next)+'” on the shelf.'+(write?' The barista passes your guess to '+address+'.':''),
    effect:()=>{
      swap.effect?.()
      const lib=w.library??={shelf:counterCopies.slice(),bag:{}}
      lib.shelf[slot]={serial:next.serial,story:next.story,from,slip:slip as Copy['slip']}
      lib.bag[from]={...volume,reader:from,guess}
      const l=w.people[from]
      l.items=l.items.filter(t=>t!==spine(next))
      l.items.push(spine(volume))
      if(!write)return
      const sender=person(from).name
      const subject='“'+book.title+'”'
      const body='I picked up your copy of '+subject+' at the Coffee Window. My guess was “'+answer+'.” Did you get it?'
      w.texts.push({from,to:other,index:w.step,time:w.now,body})
      w.crossings.push({
        from,to:other,index:w.step,time:w.now,place:'cafe',object:'bookclub',
        title:'A note in the margin',text:sender+' picked up your copy of '+subject+'. '+book.question+' They picked “'+answer+'.” '+(won?'They got it right.':'You know how it really ends.'),
        answers:[
          {label:'Send the line you loved',minutes:6,bond:2,item:'A pressed flower from '+sender,give:'A reading list from '+address,
            text:'You underline a sentence on the back of a receipt. '+sender+' sends a little pressed flower back through the café.',
            send:book.end+' That’s my favorite part. I left two more titles for you at the counter.'},
          {label:'Trade endings instead',minutes:12,bond:1,give:'An alternate ending from '+address,
            text:'You use the other answer and write your own last line. The barista reads it twice.',
            send:'I want the answer to be “'+book.guesses[1-book.correct]+'.” Write me one more page?'}
        ]
      })
    }
  }
}
