import {useEffect,useState} from 'preact/hooks'
import {ArrowRightLeft,Check,Lightbulb,X,RotateCcw} from 'lucide-preact'
import {lesson,solve,exchange,tileName} from './mahjong'
import type {SetOfTiles} from './tiles'
import {type Act,type World,day,tileAct} from './world'
import './table.css'

type Props={world:World;tiles:SetOfTiles;play?:Act;finish:(act?:Act)=>void;sound:(n:number)=>void}
export function TableEight({world:w,tiles,finish,play,sound}:Props){
  const [wrong,failed]=useState(false)
  const [hints,hint]=useState(0)
  const [version,draw]=useState(0)
  const [rules,help]=useState(false)
  const {selected:i,draw:j,won}=tiles
  const both=i>=0&&j>=0
  const next=()=>draw(n=>n+1)
  function pick(which:number){
    if(won)return
    sound(which)
    if(which<14)tiles.selected=which
    else tiles.draw=which-14
    tiles.hint=-1
    failed(false)
    next()
  }
  function clue(){
    const answer=solve(tiles.lesson)
    if(hints%2===0){pick(answer.i);tiles.hint=answer.i}
    else {pick(answer.i);pick(answer.j+14);tiles.hint=answer.j+14}
    hint(h=>h+1)
  }
  function attempt(){
    if(!both||won)return
    if(!exchange(tiles.lesson,i,j)){failed(true);return}
    tiles.hint=-1
    tiles.won=true
    sound(17)
    next()
  }
  const again=()=>{
    tiles.deal(lesson(w.lead,day(w.now),++tiles.round))
    hint(0);failed(false);next()
  }
  function end(){finish(play&&won?tileAct(w,i,j):play)}
  useEffect(()=>{
    function press(e:KeyboardEvent){
      if(e.ctrlKey||e.altKey||e.metaKey)return
      if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Space','KeyH','Escape'].includes(e.code))return
      e.stopImmediatePropagation()
      e.preventDefault()
      if(e.repeat&&!e.code.startsWith('Arrow'))return
      if(e.code==='Escape'){if(rules)help(false);else finish();return}
      if(rules)return
      if(won){if(e.code==='Space')end();return}
      if(e.code==='Space')attempt()
      else if(e.code==='KeyH')clue()
      else if(e.code==='ArrowLeft'||e.code==='ArrowRight')pick((Math.max(0,i)+(e.code==='ArrowLeft'?13:1))%14)
      else pick(14+((j<0?0:j+(e.code==='ArrowUp'?2:1))%3))
    }
    document.addEventListener('keydown',press,true)
    return ()=>document.removeEventListener('keydown',press,true)
  })
  const swap=i<0?'Choose a tile to give up':j<0?'Take one of the three above':wrong?'That leaves a gap. Try another trade.':'Ready to trade'
  const word=(x:number)=>x<0?'…':tileName(x)
  return <div class="tile-lesson" data-lesson={version}>
    <div class="table-heading">
      <button type="button" onClick={()=>help(!rules)} aria-expanded={rules}><strong>Table eight</strong><span>How to play</span></button>
      <button type="button" aria-label="Leave the table" onClick={()=>finish()}><X size={19}/></button>
    </div>
    <div class="tile-spots" aria-label="Mahjong tiles">
      {[...tiles.lesson.hand,...tiles.lesson.draw].map((n,a)=>
        <button key={a} data-mahjong={a} aria-label={(a<=13?'Give up ':'Take ')+tileName(n)} title={tileName(n)}
          aria-pressed={!won&&(a===i||j>=0&&a===14+j)} onClick={()=>pick(a)} disabled={won||rules}/>)}
    </div>
    <div class="table-brief">{won?<><b>Mahjong!</b><small>Four sets and a pair</small></>:<>
      <b>One trade to finish the hand</b>
      <small>Make four sets of three and a pair.</small>
    </>}</div>
    <section class="table-bid">
      <div aria-live="polite">
        <b>{won?play?w.lead===26?'Kit remembers that sound.':'Mina’s mother puts the kettle on.':'Another round?':swap}</b>
        {!won&&<small>{i<0&&j<0?'Select a tile below and a replacement above.':word(tiles.lesson.hand[i])+'  →  '+word(tiles.lesson.draw[j])}</small>}
      </div>
      <div class="table-options">
        {!won&&<><button onClick={clue}><Lightbulb size={16}/>{hints%2?'Next hint':'Hint'}</button>
        <button class="trade" disabled={!both} onClick={attempt}><ArrowRightLeft size={16}/> Trade</button></>}
        {won&&!play&&<button onClick={again}><RotateCcw size={16}/>Play again</button>}
        <button class={won?'trade':''} onClick={end}>{won&&<Check size={17}/>}{won?(play?'Stay for tea · 35m':'Stand up'):(play?'Quick play · 35m':'Stand up')}</button>
      </div>
    </section>
    {rules&&<div class="table-overlay" onClick={()=>help(false)}><section>
      <h3>Mina’s mother sets the last hand</h3>
      <p>In this lesson you get one trade. Tap a tile from your row, then one of the three big tiles in the middle. Choose <b>Trade</b> to see if your hand is complete.</p>
      <p>A set is three identical tiles or three numbers in a row in the same suit. Keep one matching pair. Winds and dragons only match themselves.</p>
      <p>Use ← → to select a tile and ↑ ↓ to choose its replacement. Press Space to trade or H for a hint.</p>
      <button>Back to the table</button>
    </section></div>}
  </div>
}
