import {useLayoutEffect,useRef,useState} from 'preact/hooks'
import {ArrowLeft,ArrowRight,BookOpen,Check,PenLine,X} from 'lucide-preact'
import type {Paperbacks} from './bookstall'
import type {WalkIn} from './room-move'
import {cover} from './jackets'
import {inHand,slips,stock,storiesOnLoan,titleOf,type Copy} from './chapbooks'
import {bookAct,type Act,type World} from './world'
import {person} from './people'
import './books.css'

function Jacket({copy}:{copy:Copy}){
  const ref=useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{cover(ref.current!.getContext('2d')!,copy)},[copy.serial])
  return <canvas width="504" height="756" ref={ref} aria-label={titleOf(copy)}/>
}
export function PocketBook({copy}:{copy:Copy}){
  const story=storiesOnLoan[copy.story]
  return <details class="pocket-book">
    <summary><Jacket copy={copy}/><span>Read again<small>From {person(copy.from).name}</small></span><BookOpen size={19}/></summary>
    <div>
      <i>{slips[copy.slip]} <small> — {person(copy.from).name}</small></i>
      <p>{story.start}</p>
      {copy.guess!==undefined&&<p>{story.question} <b>You picked “{story.guesses[copy.guess]}.”</b></p>}
      <p>{story.end}</p>
      <small>No. {copy.serial} · {story.writer}</small>
    </div>
  </details>
}

type Props={world:World;room:WalkIn;stand:Paperbacks;play?:Act;finish:(a?:Act)=>void;turn:()=>void}
export function BookClub({world:w,room,stand,play,finish,turn}:Props){
  const shelf=useRef<HTMLDivElement>(null)
  const [index,select]=useState(-1)
  const [guess,pick]=useState(-1)
  const [note,sign]=useState(0)
  const volume=stock(w)[index],book=volume&&storiesOnLoan[volume.story]
  const donor=volume&&person(volume.from)
  const mine=inHand(w)
  const open=(i:number)=>{turn();pick(-1);select(i);stand.pull(i)}
  function leave(){
    if(guess>=0){turn();pick(-1)}
    else if(volume)open(-1)
    else finish()
  }
  function done(write:boolean){
    if(guess<0||!play||write&&volume.from===w.lead)return
    finish(bookAct(w,index,guess,note,write))
  }
  useLayoutEffect(()=>{
    stand.mount(shelf.current!,room.camera)
    return ()=>stand.stop()
  },[])
  useLayoutEffect(()=>{
    const handle=(e:KeyboardEvent)=>{
      if(e.metaKey||e.altKey||e.ctrlKey)return
      const n=Number(e.key)-1
      if(!['Escape','ArrowLeft','ArrowRight'].includes(e.code)&&!(n>=0&&n<=2))return
      e.preventDefault();e.stopImmediatePropagation()
      if(e.repeat)return
      if(e.code==='Escape'){leave();return}
      if(n>=0&&n<=2){
        if(!book)open(n)
        else if(guess<0&&n<2&&play){turn();pick(n)}
        else if(guess>=0)sign(n)
      }else if(guess>=0)sign((note+(e.code==='ArrowLeft'?2:1))%3)
      else open(index<0?e.code==='ArrowLeft'?2:0:(index+(e.code==='ArrowLeft'?2:1))%3)
    }
    document.addEventListener('keydown',handle,true)
    return ()=>document.removeEventListener('keydown',handle,true)
  })
  return <section class={'bookclub'+(volume?' reading':'')} aria-label="Paperback exchange">
    <div ref={shelf} class="spines">
      {stock(w).map((item,i)=><button key={item.serial} disabled={!!volume} aria-label={'Open '+titleOf(item)}
        onPointerEnter={()=>{if(!volume)stand.pull(i)}} onPointerLeave={()=>{if(!volume)stand.pull(-1)}}
        onClick={()=>open(i)}><b>{i+1}</b></button>)}
    </div>
    <header>
      {volume?<button aria-label={guess<0?'Back to shelf':'Change my guess'} onClick={leave}><ArrowLeft size={20}/>{guess<0?'On the shelf':'First page'}</button>:
        <strong><BookOpen size={21}/>The Coffee Window</strong>}
      <button aria-label="Close books" onClick={()=>finish()}><X size={20}/></button>
    </header>
    {!volume?<div class="pick-one"><b>Pick a story</b><span>{play?'Guess the ending, then swap your copy of “'+titleOf(mine)+'.”':'You’ve swapped books today. Stay and read for free.'}</span></div>:
      <div key={index+'-'+(guess<0)} class="paper-spread">
        <aside><Jacket copy={guess<0?volume:mine}/></aside>
        {guess<0?<article>
          <small>FIRST PAGE    /    {book.writer.toUpperCase()}</small>
          <h2>{book.title}</h2>
          <p class="story-type">{book.start}</p>
          <p class="signed-slip">{slips[volume.slip]} <b> — {donor.name}</b></p>
          {play?<><strong>{book.question}</strong><div class="guesses">{book.guesses.map((part,i)=>
            <button onClick={()=>{turn();pick(i)}}>{part}<ArrowRight size={17}/></button>)}</div></>:
            <details><summary>Read the end</summary><p class="story-type">{book.end}</p></details>}
        </article>:
        <article>
          <small><PenLine size={15}/> YOUR COPY    /    {titleOf(mine).toUpperCase()}</small>
          <h2>Leave a note</h2>
          <p>Whoever takes your book will find this inside.</p>
          <div class="write-note">
            {slips.map((s,i)=><button onClick={()=>sign(i)} aria-pressed={note===i}><Check size={16}/>{s}</button>)}
          </div>
          <strong>Take “{book.title}” · 35m</strong>
          <div class="choose-book">{volume.from!==w.lead&&<button onClick={()=>done(true)}>Send my guess to {donor.name}<ArrowRight size={16}/></button>}
            <button onClick={()=>done(false)}>Trade quietly</button>
          </div>
        </article>}
      </div>}
  </section>
}
