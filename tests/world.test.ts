import assert from 'node:assert/strict'
import { test } from 'node:test'
import { people, person } from '../src/people'
import { home, place, same, work } from '../src/places'
import { decode } from '../src/saves'
import { stories } from '../src/stories'
import {
  arrivals,
  atHome,
  atWork,
  availableStory,
  base,
  bond,
  calendar,
  cityEvent,
  company,
  conversation,
  day,
  disabled,
  execute,
  friends,
  fresh,
  here,
  mails,
  opportunities,
  player,
  replay,
  shift,
  upcoming,
  type Act,
  type World,
} from '../src/world'

function action(actions: Act[], id: string) {
  const a = actions.find((a) => a.id === id)
  assert.ok(
    a,
    'Expected ' + id + ' among ' + actions.map((x) => x.id).join(', '),
  )
  return a
}

function offered(w: World, id: string) {
  return action(opportunities(w), id)
}

function reject(w: World, token: string) {
  const before = structuredClone(w)
  assert.throws(() => execute(w, token), 'Should reject ' + token)
  assert.deepEqual(
    w,
    before,
    'Rejected action must not advance time or alter state',
  )
}

function waitUntil(w: World, start: number) {
  while (w.now < start) {
    const before = w.now
    execute(w, 'hour')
    assert.ok(w.now > before)
  }
}

function visitEvent(id: number, spot: string) {
  const w = fresh(id)
  const event = calendar(w).find((e) => e.spot === spot)
  assert.ok(event)
  while (day(w.now) < day(event.time)) execute(w, 'sleep')
  if (!same(here(w).xy, place(spot).xy)) execute(w, 'travel:' + spot + ':bus')
  waitUntil(w, event.time)
  assert.equal(cityEvent(w)?.spot, spot)
  return w
}

test('all 42 residents can play either decision and carry its consequences into the next day', () => {
  assert.equal(people.length, 42)
  for (const p of people) {
    const w = fresh(p.id)
    assert.deepEqual(here(w).xy, home(p.id).xy)
    assert.equal(player(w).cash, p.cash)
    assert.ok(player(w).items.includes(p.item))
    assert.ok(friends(w).length >= 2, p.name)
    assert.ok(
      mails(w).some((m) => m.to === p.id && m.due !== undefined),
      p.name,
    )
    for (const story of stories[p.id]) {
      if (player(w).progress === 2) while (day(w.now) < 6) execute(w, 'sleep')
      assert.equal(availableStory(w)?.title, story.title)
      const choices = opportunities(w).filter((a) => a.group === 'story')
      assert.ok(
        choices.length >= 2 &&
          choices.some((a) => !disabled(w, a) && (a.cost ?? 0) >= 0),
        p.name,
      )
      for (const a of choices) {
        const fork = structuredClone(w)
        assert.ok(!disabled(fork, a), p.name + ' · ' + a.label)
        execute(fork, a.id)
        assert.equal(fork.now, w.now + a.minutes)
        assert.equal(player(fork).cash, player(w).cash + (a.cost ?? 0))
        assert.equal(fork.log.at(-1)?.text, a.outcome)
        assert.equal(fork.log.at(-1)?.other, story.other)
        assert.equal(bond(fork, story.other), bond(fork, p.id, story.other))
        assert.equal(availableStory(fork), undefined)
        reject(fork, a.id)
      }
      execute(w, choices[0].id)
      execute(w, 'sleep')
    }
    assert.equal(player(w).progress, stories[p.id].length, p.name)
    assert.equal(availableStory(w), undefined)
  }
})

test('personal rituals remember earlier visits and keepsakes survive without duplicating', () => {
  for (const p of people) {
    const w = fresh(p.id)
    const first = offered(w, 'routine').outcome
    const item = offered(w, 'item').outcome
    execute(w, 'routine')
    execute(w, 'item')
    const items = [...player(w).items]
    assert.ok(items.length >= 2)
    reject(w, 'routine')
    reject(w, 'item')
    execute(w, 'sleep')
    assert.notEqual(offered(w, 'routine').outcome, first)
    assert.notEqual(offered(w, 'item').outcome, item)
    execute(w, 'item')
    assert.deepEqual(player(w).items, items)
  }
})

test('travel quotes match arrival time and money, including transfers and fare expiry', () => {
  const w = fresh(2)
  const start = w.now
  const wallet = player(w).cash
  const trips = arrivals(w, place('mission'))
  assert.ok((action(trips, 'travel:mission:walk').energy ?? 0) < 0)
  const bus = action(trips, 'travel:mission:bus')
  assert.ok((bus.cost ?? 0) < 0)
  assert.ok((action(trips, 'travel:mission:ride').cost ?? 0) < bus.cost!)
  execute(w, bus.id)
  assert.equal(w.now, start + bus.minutes)
  assert.equal(player(w).cash, wallet + bus.cost!)
  assert.equal(here(w).key, 'mission')
  assert.equal(arrivals(w, here(w)).length, 0)
  reject(w, bus.id)
  execute(w, 'travel:picnic:bus')
  assert.equal(player(w).cash, wallet + bus.cost!)
  waitUntil(w, player(w).fare + 1)
  execute(w, 'travel:mission:bus')
  assert.equal(player(w).cash, wallet + 2 * bus.cost!)
})

test('work requires the right location and shift, pays once, and rewards practice', () => {
  const w = fresh(3)
  reject(w, 'job0')
  execute(w, 'travel:' + work(w.lead).key + ':bus')
  assert.ok(atWork(w))
  const shiftPay = offered(w, 'job0').cost!
  assert.ok(shiftPay > offered(w, 'job1').cost!)
  const startCash = player(w).cash
  execute(w, 'job0')
  assert.equal(player(w).cash, startCash + shiftPay)
  reject(w, 'job1')
  execute(w, 'travel:' + base(w).key + ':bus')
  for (let i = 0; i < 3; i++) {
    execute(w, 'sleep')
    execute(w, 'practice')
  }
  execute(w, 'travel:' + work(w.lead).key + ':bus')
  assert.ok(offered(w, 'job0').cost! > shiftPay)
  const night = person(32)
  assert.ok(shift(night.id, 24 * 60 + 120))
  assert.ok(!shift(night.id, 24 * 60 + 720))
})

test('checking in earns trust, a delayed introduction and a one-use paid referral', () => {
  const w = fresh(2)
  const to = 12
  const help = 'msg:' + to + ':help'
  const before = friends(w).length
  const original = bond(w, to)
  reject(w, help)
  execute(w, 'msg:' + to + ':news')
  const message = mails(w).at(-1)!
  assert.ok(message.due && message.due > w.now)
  assert.ok(mails(w, to).includes(message))
  reject(w, 'msg:' + to + ':news')
  waitUntil(w, message.due)
  assert.equal(mails(w).at(-1)?.from, to)
  assert.ok(bond(w, to) > original)
  execute(w, help)
  waitUntil(w, mails(w).at(-1)!.due!)
  assert.ok(friends(w).length > before)
  const cash = player(w).cash
  execute(w, 'lead')
  assert.ok(player(w).cash > cash)
  reject(w, 'lead')
})

test('a chance encounter gives a stranger a place in the phone and the shop remembers a return visit', () => {
  const w = fresh(6)
  const stranger = 19
  assert.ok(!friends(w).some((p) => p.id === stranger))
  reject(w, 'msg:' + stranger + ':news')
  execute(w, 'travel:grove:bus')
  waitUntil(w, calendar(w).find((e) => e.spot === 'grove')!.time)
  assert.ok(company(w).some((p) => p.id === stranger))
  execute(w, 'talk:' + stranger)
  assert.ok(friends(w).some((p) => p.id === stranger))
  reject(w, 'talk:' + stranger)
  const first = offered(w, 'localgrove').outcome
  execute(w, 'localgrove')
  reject(w, 'localgrove')
  execute(w, 'travel:' + base(w).key + ':bus')
  execute(w, 'sleep')
  execute(w, 'msg:' + stranger + ':news')
  execute(w, 'travel:grove:bus')
  assert.notEqual(offered(w, 'localgrove').outcome, first)
})

test('a plan can be kept in person, missed once, or declined', () => {
  const w = fresh(2)
  const invite = mails(w).find((m) => m.kind === 'meet')!
  const friend = invite.from
  const original = bond(w, friend)
  const declined = structuredClone(w)
  execute(declined, 'answer:' + friend + ':0')
  assert.equal(upcoming(declined).length, 0)
  execute(w, 'answer:' + friend + ':1')
  assert.equal(upcoming(w).length, 1)
  const plan = upcoming(w)[0]
  reject(w, 'answer:' + friend + ':1')
  assert.ok(bond(w, friend) > original)
  execute(w, 'sleep')
  const missed = structuredClone(w)
  execute(missed, 'sleep')
  assert.equal(upcoming(missed).length, 0)
  assert.ok(missed.plans[0].missed)
  assert.ok(bond(missed, friend) < bond(w, friend))
  const afterMiss = bond(missed, friend)
  execute(missed, 'sleep')
  assert.equal(bond(missed, friend), afterMiss)
  execute(w, 'travel:' + plan.at + ':bus')
  reject(w, 'meet' + plan.start)
  waitUntil(w, plan.start)
  assert.ok(company(w).some((p) => p.id === friend))
  const before = bond(w, friend)
  execute(w, 'meet' + plan.start)
  assert.ok(plan.done && !plan.missed)
  assert.ok(bond(w, friend) > before)
  assert.equal(upcoming(w).length, 0)
  reject(w, 'meet' + plan.start)
})

test('switching lives at a text preserves the original run and both sides of the conversation', () => {
  const run = { first: 2, steps: ['msg:1:news'] }
  const original = replay(run)
  const fork = replay(JSON.parse(JSON.stringify(run)))
  execute(fork, 'turn:1')
  assert.equal(fork.lead, 1)
  assert.equal(fork.now, original.now)
  assert.ok(conversation(fork, 2).some((a) => a.id === 'answer:2:1'))
  execute(fork, 'answer:2:1')
  assert.equal(mails(fork, 2).at(-1)?.from, 1)
  assert.equal(mails(fork, 1).at(-1)?.body, mails(fork, 2).at(-1)?.body)
  assert.equal(original.lead, 2)
  assert.equal(mails(original).at(-1)?.from, 2)
  assert.deepEqual(
    replay({ ...run, steps: [...run.steps, 'turn:1', 'answer:2:1'] }),
    fork,
  )
  assert.deepEqual(replay(run), original)
})

test('each shared event can resolve once, with a consistent outcome for other residents', () => {
  for (const [id, key] of [
    [19, 'grove'],
    [2, 'mina'],
    [25, 'hall'],
    [22, 'park'],
  ] as const) {
    const w = visitEvent(id, key)
    const event = cityEvent(w)!
    const choices = opportunities(w).filter((a) => a.group === 'event')
    assert.ok(choices.length >= 2)
    for (const a of choices) {
      const fork = structuredClone(w)
      execute(fork, a.id)
      assert.equal(cityEvent(fork), undefined)
      assert.ok(player(fork).items.includes(event.title))
      for (const other of event.ids) {
        assert.ok(
          fork.log.some((l) => l.who === other && l.text === a.outcome),
          person(other).name,
        )
      }
      reject(fork, a.id)
    }
  }
})

test('paying for the sign transfers the commission between the same two wallets from either perspective', () => {
  for (const id of [9, 19]) {
    const w = visitEvent(id, 'grove')
    const paint = opportunities(w).find((a) => a.group === 'event' && a.cost)!
    const pilar = w.people[9].cash
    const bea = w.people[19].cash
    execute(w, paint.id)
    assert.ok(w.people[19].cash > bea)
    assert.equal(w.people[19].cash - bea, pilar - w.people[9].cash)
  }
})

test('a trusted connection opens a permanent room and the new rent comes due', () => {
  const w = fresh(21)
  assert.ok(atHome(w))
  reject(w, 'room')
  execute(w, 'story0-0')
  const friend = stories[w.lead][0].other
  const invite = conversation(w, friend).find(
    (a) => a.id === 'answer:' + friend + ':1',
  )
  if (invite) {
    execute(w, invite.id)
  } else {
    execute(w, 'msg:' + friend + ':news')
    waitUntil(w, mails(w).at(-1)!.due!)
  }
  assert.ok(bond(w, friend) >= 5)
  const before = player(w).cash
  execute(w, 'room')
  assert.ok(player(w).hasRoom)
  assert.equal(base(w).key, 'room')
  assert.ok(atHome(w))
  assert.ok(player(w).cash < before)
  reject(w, 'room')
  while (day(w.now) < 30) execute(w, 'sleep')
  assert.ok(player(w).debt > 0)
  assert.ok(atHome(w))
})

test('two months of play preserve progress, debt and one-time events across save replay', () => {
  const run = {
    first: 2,
    steps: ['story0-0', ...Array<string>(60).fill('sleep')],
  }
  const w = replay(run)
  assert.equal(day(w.now), 60)
  assert.equal(player(w).cash, 0)
  assert.equal(player(w).debt, 2 * person(2).rent - person(2).cash)
  assert.equal(availableStory(w)?.title, stories[2][1].title)
  assert.equal(
    w.log.filter(
      (l) => l.title === calendar(w).find((e) => e.spot === 'mina')?.title,
    ).length,
    1,
  )
  assert.ok(calendar(w).some((e) => e.spot === 'park' && e.time > w.now))
  assert.deepEqual(replay(JSON.parse(JSON.stringify(run))), w)
  reject(w, 'eat')
  execute(w, 'meal')
  execute(w, 'odd')
  const owing = player(w).debt
  const cash = player(w).cash
  execute(w, 'debt')
  assert.equal(player(w).debt, owing - cash)
  assert.equal(player(w).cash, 0)
})

test('save import rebuilds a branched run from commands and rejects damaged files', () => {
  const run = { first: 2, steps: ['msg:1:news', 'turn:1', 'answer:2:1'] }
  const file = JSON.stringify({ version: 1, ...run })
  const loaded = decode(file)
  assert.deepEqual(loaded.run, run)
  assert.deepEqual(loaded.world, replay(run))
  assert.throws(() => decode(file.slice(0, -1)))
  assert.throws(() => decode(JSON.stringify({ version: 999, ...run })))
  assert.throws(() =>
    decode(JSON.stringify({ version: 1, first: 2, steps: [null] })),
  )
  assert.throws(() => decode(file + ' '.repeat(1_000_000)))
})

test('malformed saves and invalid, unaffordable or stale actions cannot change the world', () => {
  assert.throws(() => fresh(43))
  assert.throws(() => replay({ first: 0, steps: [] }))
  assert.throws(() => replay({ first: 1, steps: ['a'.repeat(1000)] }))
  assert.throws(() =>
    replay({ first: 1, steps: Array<string>(20000).fill('sleep') }),
  )
  const w = fresh(19)
  for (const token of [
    'unknown',
    'turn:2',
    'msg:19:news',
    'travel:missing:bus',
  ])
    reject(w, token)
  const mealCost = -(offered(w, 'eat').cost ?? 0)
  assert.ok(mealCost > 0)
  const count = Math.floor(player(w).cash / mealCost)
  for (let i = 0; i < count; i++) execute(w, 'eat')
  reject(w, 'eat')
  const crossed = replay({ first: 2, steps: ['msg:1:news'] })
  reject(crossed, 'turn:1:bogus')
  reject(crossed, 'turn:3')
})

test('an automated reply can be revisited even if a wait occupies the same step', () => {
  const run = { first: 2, steps: ['msg:1:news', 'hour'] }
  const w = replay(run)
  const incoming = w.log.find((e) => e.other === 1 && e.index === 2)
  assert.ok(incoming)
  const branch = replay({ first: run.first, steps: [...run.steps, 'turn:1'] })
  assert.equal(branch.lead, 1)
  assert.equal(branch.now, w.now)
  assert.equal(w.lead, 2)
})

test('a late partial shift cannot be paid again after midnight or block the next night', () => {
  const w = fresh(32)
  execute(w, 'travel:w32:bus')
  waitUntil(w, 22 * 60)
  execute(w, 'job1')
  assert.equal(day(w.now), 1)
  reject(w, 'job0')
  waitUntil(w, 1440 + 19 * 60)
  execute(w, 'eat')
  assert.equal(disabled(w, offered(w, 'job1')), '')
})

test('the move limit is enforced before changing a resumable timeline', () => {
  const w = fresh(12)
  w.step = 15000
  reject(w, 'hour')
})

test('knowing a host offers paid work once a week, strangers earn access by returning', () => {
  const friend = fresh(2)
  execute(friend, 'travel:night:bus')
  const act = offered(friend, 'offer-night-work')
  const before = player(friend).cash
  execute(friend, act.id)
  assert.ok(player(friend).cash > before)
  reject(friend, act.id)
  const stranger = fresh(25)
  execute(stranger, 'travel:night:bus')
  reject(stranger, act.id)
  execute(stranger, 'localnight')
  execute(stranger, 'travel:h25:bus')
  execute(stranger, 'sleep')
  execute(stranger, 'travel:night:bus')
  execute(stranger, 'localnight')
  assert.ok(offered(stranger, act.id))
})

test('one choice can be answered and replayed from both sides of the shop counter', () => {
  const steps = ['story0-0', 'turn:9']
  const pilar = replay({ first: 19, steps })
  assert.equal(pilar.now, 465)
  assert.match(pilar.log.at(-1)!.text, /shelf by the onions/)
  const initial = player(pilar).cash
  const option = offered(pilar, 'crossing-1-0')
  const before = bond(pilar, 19)
  execute(pilar, option.id)
  assert.ok(bond(pilar, 19) > before)
  assert.ok(player(pilar).items.includes('Reserved shelf'))
  reject(pilar, option.id)
  const alternate = replay({
    first: 19,
    steps: [...steps, 'crossing-1-1', 'turn:19'],
  })
  assert.equal(alternate.people[9].cash, initial - 14)
  assert.ok(player(alternate).items.includes('Waterproof paint bin'))
  assert.ok(!player(alternate).items.includes('A dry shelf at Pilar’s'))
  const original = replay({
    first: 19,
    steps: [...steps, option.id, 'turn:19'],
  })
  assert.ok(player(original).items.includes('A dry shelf at Pilar’s'))
  assert.equal(original.people[9].cash, initial)
  assert.ok(!opportunities(original).some((a) => a.group === 'crossing'))
})

test('the club owner can fund the founder’s demo only once and both balances survive a switch', () => {
  const before = fresh(2)
  const after = replay({
    first: 2,
    steps: ['story0-0', 'turn:12', 'crossing-1-0', 'turn:2'],
  })
  assert.equal(after.people[12].cash, before.people[12].cash - 50)
  assert.equal(player(after).cash, player(before).cash + 50)
  assert.ok(player(after).items.includes('First client deposit'))
  reject(after, 'crossing-1-0')
})
