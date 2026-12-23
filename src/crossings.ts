import { exposure } from './film'
import { person } from './people'
import type { World } from './world'

type Response = {
  label: string
  minutes: number
  text: string
  bond: number
  item?: string
  give?: string
  pay?: number
  send?: string
}

export type Crossing = {
  from: number
  to: number
  index: number
  time: number
  title: string
  text: string
  answers: Response[]
  resolved?: boolean
  choice?: number
  answeredAt?: number
  frame?: number
  place?: string
  object?: string
}

export function pending(w: World) {
  return w.crossings.findLast((c) => c.to === w.lead && !c.resolved)
}

export function remember(
  w: World,
  other: number,
  id: string,
  choice: string,
  result: string,
) {
  const from = w.lead
  const memory = { from, to: other, index: w.step, time: w.now }
  const name = person(from).name
  if (id === 'plates:pitch' || id === 'plates:regulars') {
    const speaking = from === 2
    const pitch = id === 'plates:pitch'
    w.crossings.push({
      ...memory,
      title: pitch ? 'The name on the receipt' : 'One extra chair',
      text: pitch
        ? speaking
          ? 'The woman who took your order wrote the software your assistant used to book dinner. You have her number now. Your partners want a reference.'
          : 'Mina made room for Imani at your table. The notes on the back of your receipt solve a problem the demo never mentioned.'
        : speaking
          ? 'Imani has been carrying hot plates all evening. You can squeeze in another chair for her, but you promised your date a quiet table.'
          : 'Mina gave up half the room so you could play. Your date notices the staff are eating standing up.',
      answers: pitch
        ? [
            {
              label: 'Ask for a call with the club owner',
              send: 'Can Celeste call me about the night the power went out?',
              minutes: 15,
              bond: 2,
              give: 'Grace’s reference request',
              text: 'You circle your direct number. “Have Celeste call me. I want to hear what happened on her worst night.”',
            },
            {
              label: 'Set aside an hour for both founders',
              send: 'Tomorrow after the lunch rush. Both names are on my calendar.',
              minutes: 10,
              bond: 2,
              give: 'Friday at Grace’s office',
              text: 'You offer a time after the lunch rush and ask for both names on the calendar.',
            },
          ]
        : [
            {
              label: 'Set a place for the staff',
              send: 'There are chairs for everyone. Please sit down while the food is hot.',
              minutes: 30,
              bond: 2,
              give: 'Seat at table eight',
              text: 'Your date produces a folding chair from the corner. Somebody starts serving tea in soup bowls.',
            },
            {
              label: 'Leave two buns wrapped in a napkin',
              send: 'Check behind the register before you lock up. My date drew the little faces.',
              minutes: 5,
              bond: 1,
              give: 'Two warm buns',
              text: 'You slip the napkin behind the till. Your date has drawn a tiny face on each bun.',
            },
          ],
    })
    return
  }
  if (from === 20 && id.startsWith('print:')) {
    const frame = Number(w.flags.geary)
    w.crossings.push({
      ...memory,
      frame,
      title: 'The other side of the camera',
      text:
        exposure(frame).memory +
        ' Howard wants to show the reel at the library.',
      answers: [
        {
          label: 'Write a caption for the screening',
          minutes: 15,
          bond: 2,
          item: 'Geary print',
          give: 'June’s caption',
          text: '“My sister, who took the long way home so I could ride.” You ask Howard to read it out before the lights go down.',
        },
        {
          label: 'Ask him to keep this one between you',
          minutes: 10,
          bond: 1,
          item: 'Two private prints',
          give: 'Private reel',
          text: 'He marks the reel PRIVATE and puts two copies in the mail. You address the second envelope to your sister.',
        },
      ],
    })
    return
  }
  if (from === 19 && id === 'story0-0') {
    w.crossings.push({
      ...memory,
      place: 'grove',object:'storage',
      title: 'The shelf by the onions',
      text: 'Bea asked for a dry spot for her paint box. You sent her a photo of the shelf by the onions. A delivery is due in an hour.',
      answers: [
        {
          label: 'Clear the shelf for Bea',
          minutes: 15,
          bond: 2,
          item: 'Reserved shelf',
          give: 'A dry shelf at Pilar’s',
          text: 'You stack the onions on the bottom rack and tape Bea’s name to the shelf. She texts back a small gold star.',
        },
        {
          label: 'Buy a waterproof bin',
          minutes: 10,
          pay: 14,
          bond: 2,
          item: 'Storage receipt',
          give: 'Waterproof paint bin',
          text: 'You leave the shelf for the delivery. Bea can take the sealed bin with her after the shop closes.',
        },
      ],
    })
    return
  }
  if (from === 19 && id === 'story0-1') {
    w.crossings.push({
      ...memory,
      title: 'One last call',
      text: 'Bea saved the last of her battery for her niece. You still need someone to repair the market sign.',
      answers: [
        {
          label: 'Leave a charger at the counter',
          minutes: 5,
          bond: 1,
          give: 'Pilar’s charger',
          text: 'You tape a note to the cable. Bea can use the outlet by the oranges whenever she needs it.',
        },
        {
          label: 'Sketch the missing letter yourself',
          minutes: 25,
          bond: 0,
          item: 'Pencil letter',
          text: 'You trace the letter onto a grocery bag. It will do until Bea gets here.',
        },
      ],
    })
    return
  }
  if (from === 2 && id.startsWith('story0-')) {
    const demo = id === 'story0-0',
      free = id === 'story0-2'
    w.crossings.push({
      ...memory,
      title: 'The opener’s cut',
      text: demo
        ? 'Imani built a demo for two bands. Your Friday bill has three acts. Do you put down a deposit or test it during soundcheck?'
        : free
          ? 'Imani can’t give up Saturday. She offered Tuesday instead. Your first three-band show is already on the calendar.'
          : 'You showed Imani the three cash envelopes. She spotted the opener’s missing cut. Friday will be the first real test.',
      answers: [
        {
          label: 'Pay Imani a $50 deposit',
          minutes: 10,
          pay: 50,
          bond: 2,
          item: 'Booking deposit',
          give: 'First client deposit',
          text: 'You send Imani $50 from the club account toward the booking tool. She calls Theo with the news.',
        },
        {
          label: free ? 'Hold Tuesday for a trial' : 'Offer a soundcheck trial',
          minutes: 15,
          bond: 1,
          give: 'Half Step soundcheck pass',
          text: 'You put Imani on the guest list. All three bandleaders agree to bring their books.',
        },
      ],
    })
    return
  }
  w.crossings.push({
    ...memory,
    title: 'A moment with ' + name,
    text:
      name +
      ' chose “' +
      choice +
      '”. From ' +
      name +
      '’s journal — “' +
      result +
      '”',
    answers: [
      {
        label: 'Check in with ' + name,
        minutes: 10,
        bond: 1,
        text:
          'You call ' +
          name +
          ' back. You talk until the next bus arrives, and agree to keep each other posted.',
      },
      {
        label: 'Give it some time',
        minutes: 5,
        bond: 0,
        text:
          'You put the phone away for now. You can still reach ' +
          name +
          ' through your contacts.',
      },
    ],
  })
}
