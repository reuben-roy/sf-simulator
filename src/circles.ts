import type { World, Act } from './world'
export type Invitation = {
  host: number
  key: string
  title: string
  text: string
  contribute: string
  paid: string
  gift: string
  thanks: string
  pay: number
  price: number
}
const invitations: Invitation[] = [
  {
    host: 12,
    key: 'night',
    title: 'A night at Half Step',
    text: 'A band lost its opening act. The owner has two more problems, a broken monitor and an empty guest list.',
    contribute: 'Run the door',
    paid: 'The house fills early. You count ticket stubs on the floor with the band and take home a share.',
    gift: 'Cover the sound rental',
    thanks:
      'The band gets its monitor. The owner puts your name and a plus-one on the guest list for the rest of the month.',
    pay: 108,
    price: 135,
  },
  {
    host: 30,
    key: 'portola',
    title: 'The neighborhood archive',
    text: 'A cabinet of family photographs from a shuttered studio needs sorting. The library can pay for one helper.',
    contribute: 'Catalog the portraits',
    paid: 'You recognize the corner where the old trolley turned. Three more families get their photographs back.',
    gift: 'Donate a scanner',
    thanks:
      'A grandmother brings in a tin of negatives and leaves with a picture of her sister. The library puts your name in the credits.',
    pay: 77,
    price: 90,
  },
  {
    host: 8,
    key: 'bread',
    title: 'The spare bread route',
    text: 'Saturday mornings are getting busy. A driver has called out and the baker wants an hour with his dad.',
    contribute: 'Cover the delivery route',
    paid: 'Three cafés, one box of warm rolls and an unexpected thank you from the baker’s father.',
    gift: 'Send breakfast to the shelter',
    thanks:
      'You fill the van with sandwiches. The baker promises to match next week’s delivery.',
    pay: 92,
    price: 68,
  },
  {
    host: 5,
    key: 'workshop',
    title: 'A seat at demo night',
    text: 'The open studio is putting together an evening for new founders. A dozen people want five minutes on that stage.',
    contribute: 'Coach the presenters',
    paid: 'A shy student gets the biggest round of applause. She slips her first business card into your hand.',
    gift: 'Pay for live captions',
    thanks:
      'The captioner gets a full fee. Two deaf founders ask for the microphone after the last pitch.',
    pay: 120,
    price: 205,
  },
  {
    host: 27,
    key: 'courts',
    title: 'The Sunday league',
    text: 'A long waiting list, one court and a bag of half-inflated balls. The league needs another pair of hands.',
    contribute: 'Referee two games',
    paid: 'The final goes to overtime. A parent offers you a ride and there’s a small referee fee in your bag.',
    gift: 'Buy a team of uniforms',
    thanks:
      'The team votes for sunrise orange. Your name goes on a folded paper thank-you signed by everyone.',
    pay: 64,
    price: 175,
  },
  {
    host: 19,
    key: 'grove',
    title: 'A wall of lettering',
    text: 'The shops want a hand-painted history of the street on the wall around the corner. The plan is one letter per neighbor.',
    contribute: 'Paint a stretch of wall',
    paid: 'Your first stroke wobbles. A small bird emerges from the mistake. The merchants split the commission.',
    gift: 'Underwrite the materials',
    thanks:
      'Now there is enough gold leaf for the whole block. Someone paints a tiny portrait of you at the bottom.',
    pay: 98,
    price: 145,
  },
  {
    host: 38,
    key: 'square',
    title: 'The last evening edition',
    text: 'A community paper has one issue left in the budget. Neighbors are gathering to decide what deserves the front page.',
    contribute: 'Report from the steps',
    paid: 'You call three shopkeepers and a nurse on a break. The editor runs their words side by side.',
    gift: 'Fund a second print run',
    thanks:
      'The paper makes it to every café on the block. A handwritten correction arrives with five new subscribers.',
    pay: 86,
    price: 160,
  },
  {
    host: 10,
    key: 'chinatown',
    title: 'Family portrait day',
    text: 'Someone offered the photographer a storefront for a Saturday. For one afternoon, every portrait is free.',
    contribute: 'Help with the lights',
    paid: 'An uncle who swore he would never smile in a photograph breaks first. Your share of the tips covers dinner.',
    gift: 'Buy a box of frames',
    thanks:
      'People leave with their portraits ready for the wall. A little girl asks to frame her drawing too.',
    pay: 73,
    price: 78,
  },
]
export function invitationsFor(w: World) {
  const l = w.people[w.lead],
    week = Math.floor(w.now / 10080)
  return invitations.filter((inv) => {
    const trust =
      w.bonds[[inv.host, w.lead].sort((a, b) => a - b).join('/')] || 0
    return (
      (w.lead === inv.host || trust >= 2 || l.visits[inv.key] >= 2) &&
      l.marks['favor' + inv.key] !== week
    )
  })
}
export function inviteActions(
  w: World,
  inv: Invitation,
  connect: () => void,
): Act[] {
  const l = w.people[w.lead],
    week = Math.floor(w.now / 10080)
  const make = (gift: boolean): Act => ({
    group: 'invitation',
    id: 'offer-' + inv.key + (gift ? '-give' : '-work'),
    label: gift ? inv.gift : inv.contribute,
    minutes: gift ? 25 : 145,
    cost: gift ? -inv.price : inv.pay,
    energy: gift ? 2 : -16,
    outcome: gift ? inv.thanks : inv.paid,
    other: w.lead === inv.host ? undefined : inv.host,
    effect: () => {
      l.marks['favor' + inv.key] = week
      connect()
      if (!gift) l.practice++
      else l.marks.lead = Math.floor(w.now / 1440) + 5
    },
  })
  return [make(false), make(true)]
}
