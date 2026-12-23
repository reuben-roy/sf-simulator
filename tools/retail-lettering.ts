import {businesses,shopNames,colorsByShop} from '../src/shop-names'
import {seeded} from '../src/terrain'

const chinese=['清風書店','祥和雜貨','港灣洗衣','金門鞋店','四季花店','蓮香茶樓','海聲唱片','山頂餅家','新星理髮','大眾小館','福記麵家','古典傢俱']
export function shopLettering(){
  const canvas=document.createElement('canvas')
  const c=canvas.getContext('2d')!
  const w=512,h=218
  canvas.width=w*6;canvas.height=h*8
  c.textAlign='center'
  const r=seeded(26744)
  const cream='#ffebbd'
  for(let index=0;index<48;index++){
    c.save()
    c.translate((index%6)*w,Math.floor(index/6)*h)
    const kind=index%12,v=Math.floor(index/12),design=(kind*3+v)%6
    const color='#'+colorsByShop[kind][v].toString(16)
    const light=kind===2&&v===2||kind===4&&v===2
    const ink=light?'#153735':cream
    const gold=light?'#993f26':'#e0b375'
    c.fillStyle=color;c.fillRect(0,0,w,h)
    const name=shopNames[kind][v],narrow=name.length>=14
    if(design===4){
      c.strokeStyle=gold;c.lineWidth=4
      c.beginPath();c.roundRect(10,9,w-20,83,[14,3,14,3]);c.stroke()
    }else if(design!==1){
      for(const y of [8,91]){
        c.fillStyle=gold;c.fillRect(7,y,498,2)
        if(design===5)c.fillRect(7,y===8?13:86,498,1)
      }
    }
    c.fillStyle=ink
    c.font=['bold 57px Georgia','bold 55px Arial','italic bold 63px Georgia','bold 58px Georgia','bold 49px Arial','bold 64px Georgia'][design]
    const lettering=[0,4,1].includes(design)?name.toUpperCase():name
    c.shadowColor='#1c140f5e';c.shadowOffsetY=2.5
    c.fillText(lettering,256,70,narrow?459:437)
    c.shadowOffsetY=0
    for(const x of [7,505])for(const y of [9,94]){
      c.beginPath();c.arc(x,y,2.8,0,7);c.fillStyle='#1f1d16be';c.fill()
    }
    c.fillStyle=gold;c.fillRect(0,105,512,4)
    c.fillStyle=ink
    c.font=design%2?'bold 57px Georgia':'bold 58px Arial'
    c.fillText(index===36?'LETTERPRESS':businesses[kind],256,164,470)
    c.fillStyle=gold;c.fillRect(0,176,512,3)
    c.fillStyle=v%2?'#9e2a1c':'#213c39';c.fillRect(0,183,512,35)
    c.fillStyle='#ffc886';c.font='bold 31px serif'
    for(let j=0;j<4;j++)c.fillText((index===36?'精美印刷':chinese[kind])[j],64+j*128,211,49)
    for(let n=0;n<390;n++){
      c.fillStyle=r()<.5?'#ffe8aa23':'#1a151322'
      c.fillRect(r()*510,r()*184,.55+r()**3*6,r()*1.7+.5)
    }
    c.restore()
  }
  return canvas.toDataURL().split(',')[1]
}
