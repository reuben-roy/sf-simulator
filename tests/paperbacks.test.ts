import assert from 'node:assert/strict'
import {test} from 'node:test'
import {execute,fresh,replay,player} from '../src/world'
import {pending} from '../src/crossings'
import {inHand,spine,stock,storiesOnLoan} from '../src/chapbooks'

const shop='travel:cafe:bus'
const swap=[shop,'book:0121']
test('Grace leaves her copy, Honey answers her, and the note survives another swap',()=>{
  const g=replay({first:3,steps:swap})
  assert.equal(g.library!.bag[3].from,42)
  assert.equal(g.library!.bag[3].guess,1)
  assert.ok(player(g).items.includes(spine(inHand(g))))
  const shelf=stock(g)[0]
  assert.equal(shelf.serial,6)
  assert.equal(shelf.from,3)
  assert.equal(shelf.slip,2)
  const steps=[...swap,'turn:42','crossing-2-0',shop,'book:0011']
  const h=replay({first:3,steps})
  assert.equal(h.lead,42)
  assert.equal(h.texts.filter(t=>t.from===42&&t.to===3).length,2)
  assert.equal(inHand(h).serial,shelf.serial)
  assert.equal(inHand(h).slip,2)
  assert.equal(h.library!.bag[3].serial,1)
  assert.equal(stock(h)[0].serial,45)
  assert.equal(stock(g)[0].serial,6)
  const back=replay({first:3,steps:[...steps,'turn:3']})
  assert.equal(pending(back)?.from,42)
  assert.ok(player(back).items.includes('A reading list from Honey'))
  assert.deepEqual(stock(back),stock(h))
})

test('each starting reader can exchange every volume, and no one is asked to text themselves',()=>{
  const stories=new Set<number>()
  for(let id=1;id<=42;id++){
    const w=fresh(id)
    player(w).at='cafe'
    const incoming=w.lead+3
    stories.add(inHand(w).story)
    for(const [index,book] of stock(w).entries()){
      stories.add(book.story)
      const u=structuredClone(w)
      const own=book.from===id
      if(own)assert.throws(()=>execute(u,'book:'+index+'011'))
      execute(u,'book:'+index+'01'+Number(!own))
      assert.equal(stock(u)[index].serial,incoming)
      assert.ok(player(u).items.includes(spine(inHand(u))))
      assert.equal(inHand(u).serial,book.serial)
      assert.equal(u.crossings.length,Number(!own))
      assert.throws(()=>execute(u,'book:0010'))
      assert.equal(stock(w)[index].serial,book.serial)
    }
  }
  assert.equal(stories.size,storiesOnLoan.length)
})
test('an unanswered book stays quiet and cannot be duplicated by a bad save token',()=>{
  const w=replay({first:3,steps:[shop]})
  const untouched=structuredClone(w)
  for(const token of ['book:3201','book:0900','book:0090','book:0002','book:000','book:0000:again','book:']){
    assert.throws(()=>execute(w,token))
    assert.deepEqual(w,untouched)
  }
  execute(w,'book:1020')
  assert.equal(w.crossings.length,0)
  assert.throws(()=>execute(w,'turn:21'))
  const other=replay({first:3,steps:swap})
  assert.notDeepEqual(stock(other),stock(w))
  assert.ok(!fresh(3).library)
})
