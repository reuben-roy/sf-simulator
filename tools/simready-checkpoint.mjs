import { mkdir, readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const path = process.env.CAPTURE || '.test-output/simready'
const scenes = [
  [
    'docks',
    'Pier 7 freight hall',
    'scene=breakaway&start=docks',
    'Press R to fire into the loading bay. Walk through the wreckage with WASD. Press M to travel.',
  ],
  [
    'yard',
    'Breakwater Yard',
    'scene=breakaway&start=yard',
    'Use G to aim at the clock tower and R to fire. Try the red generator on your right.',
  ],
  [
    'pier',
    'Embarcadero',
    'scene=sunbreak',
    'Drag right to see the port clock. Drive along the waterfront with W to explore the market halls.',
  ],
  [
    'market',
    'Pilar’s market',
    'scene=market',
    'Walk over to the island to sort the fruit. Drag left to see the hand truck by the produce stands.',
  ],
]
for (const row of scenes) {
  const file = (name) =>
    sharp(path + '/' + row[0] + '-' + name + '.jpg')
      .webp({ quality: 87 })
      .toBuffer()
      .then((body) => 'data:image/webp;base64,' + body.toString('base64'))
  row.push(await file('before'), await file('after'))
}
const source = await readFile('dist/index.html', 'utf8')
const marker = '</template><script>',
  closing = '</script></body></html>'
const index = source.lastIndexOf(marker) + marker.length
if (index < marker.length || !source.endsWith(closing))
  throw Error('Unexpected standalone game layout')
const start = `
<style>
:host{display:block;min-height:100dvh;box-sizing:border-box;overflow:auto;background:#142c30;color:#fff3d6;font:16px system-ui,sans-serif}
main{max-width:clamp(560px,calc((100dvh - 285px) * 1.7778),1024px);margin:auto;padding:clamp(14px,3vw,36px)}
nav,footer,section{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
section{justify-content:space-between;margin-bottom:18px}
h1{font:normal clamp(26px,4vw,42px) Georgia;margin:0}
small{color:#e6be71;letter-spacing:2px;font-size:11px;font-weight:bold}
button,a{font:inherit;font-weight:600;font-size:14px;cursor:pointer;text-decoration:none;color:inherit;border:1px solid #71918e;border-radius:24px;padding:10px 15px;background:none}
button:hover,a:hover{border-color:#ffdca1}
button[aria-pressed=true]{background:#f9eed9;color:#142c30;border-color:transparent}
a{background:#ffbb61;color:#122827;padding-inline:24px;border:0;margin-left:auto}
img{display:block;width:100%;aspect-ratio:16/9;border-radius:10px;margin:15px 0}
p{margin:14px 0;line-height:1.5;color:#c6d8d5}
@media(max-width:600px){button,a{font-size:12px;padding:9px 11px}a{margin:0}}
</style>
<main>
<section><h1>Meanwhile, SF</h1><small>CHECKPOINT 19 &nbsp; / &nbsp; WATERFRONT</small></section>
<nav>${scenes.map((s) => '<button>' + s[1] + '</button>').join('')}</nav>
<img alt="">
<footer><button>Original</button><button>Rebuilt</button><a>Play this scene →</a></footer>
<p></p>
</main>`
const loader = `
if(!location.search){
  const root=document.getElementById('app').attachShadow({mode:'open'})
  root.innerHTML=${JSON.stringify(start)}
  const scenes=${JSON.stringify(scenes)}
  const buttons=root.querySelectorAll('button'),img=root.querySelector('img')
  let area=Math.max(0,scenes.findIndex(s=>location.hash.slice(1).split('-')[0]===s[0])),after=location.hash.endsWith('-original')?0:1
  function show(){
    const s=scenes[area]
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===area||i===scenes.length+after)))
    img.src=s[4+after]
    img.alt=s[1]+(after?' rebuilt':' original')
    root.querySelector('a').textContent=s[2].startsWith('scene=breakaway')?'Play as Vale →':'Play this scene →'
    root.querySelector('a').href='?'+s[2]+(after?'':'&props=classic')
    root.querySelector('p').textContent=after?s[3]:'Play the original scene or select Rebuilt for the new architecture and NVIDIA props.'
  }
  buttons.forEach((b,i)=>b.onclick=()=>{if(i<scenes.length)area=i;else after=i-scenes.length;location.replace('#'+scenes[area][0]+(after?'':'-original'));show()})
  show()
}else{
  document.documentElement.dataset.edition='19-waterfront'+(new URLSearchParams(location.search).get('props')==='classic'?'-classic':'')
`
const html =
  source.slice(0, index) +
  loader +
  source.slice(index, -closing.length) +
  '\n}' +
  closing
await mkdir('checkpoints', { recursive: true })
await writeFile('checkpoints/19-waterfront.html', html)
