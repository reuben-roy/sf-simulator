// The saved value is the index of an exposure on the original reel. Keep these
// bounds stable so a shared print is the same image in every replay.
export const frames = 88
export const fps = 18
export const firstLook = 43
export const frameNumber=(n:number)=>String(n+1).padStart(2,'0')
export function exposure(n:number) {
  if(!Number.isSafeInteger(n)||n<0||n>=frames)throw Error('There is no such frame on the Geary reel.')
  if(n<8)return {
    scene:'The tiled stoop at number 165',
    body:'June, did we ever find out who laid the tiles on those steps?',
    reply:'“My sister did those two crooked rows.” June wants to know what else is on the roll.',
    memory:'Two crooked rows of tile on the steps. Your sister did those. Howard kept the half second before you appeared.'
  }
  if(n<30)return {
    scene:'A single headlight in the fog on Geary',
    body:'You can just make out the headlight. Was that you on Geary?',
    reply:'June recognized the headlight. Her sister used to make her ride with it on, even in the middle of the day.',
    memory:'The headlight is on. Your sister made that the price of borrowing her motorcycle.'
  }
  if(n<41)return {
    scene:'June on a red motorcycle',
    body:'I thought you said that tank was blue. Have a look at this.',
    reply:'“It was blue until my sister painted it.” June asks if you can see the streak of red on her jeans.',
    memory:'Your sister painted the tank that morning. The paint was still wet when you climbed on.'
  }
  if(n<53)return {
    scene:'June looking straight at the camera',
    body:'I found the bit where you turn and look at me. Geary, summer of ’78.',
    reply:'“I was looking at my sister. She was standing right behind you.” June asks for a second print.',
    memory:'Howard thought you were looking at him. Your sister was behind the camera, holding up a sign that said SLOW DOWN.'
  }
  if(n<68)return {
    scene:'June passes a bakery on Geary',
    body:'Do you remember the name of that bakery? I can still smell the bread.',
    reply:'“Forget the bread. They had those little almond cookies.” June says she had a dozen in her jacket.',
    memory:'Your sister gave you a dollar to buy bread at that bakery. You spent the whole thing on almond cookies.'
  }
  return {
    scene:'A red tail light disappearing down Geary',
    body:'This is where the film runs out. Do you remember what happened next?',
    reply:'“I had to walk home.” June laughs for a long time before she hangs up.',
    memory:'Right here. One second later you went over. Your sister ran the whole block without stopping to put on her shoes.'
  }
}
