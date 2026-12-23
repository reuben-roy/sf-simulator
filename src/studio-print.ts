import {seeded} from './terrain'
import {tau} from './workshop'

export function studioPrint(g:CanvasRenderingContext2D,index:number){
  const c=seeded(43862+index*1471)
    const paper='#edd6ac',indigo='#273e56',sand='#d9995b',red='#b53920',green='#245448'
    const dark=[indigo,green,red][index%3],ink=[red,indigo,green][index%3]
    g.fillStyle=paper;g.fillRect(0,0,810,1100)
    g.fillStyle=dark;g.fillRect(51,50,708,825)
    g.save();g.beginPath();g.rect(51,50,708,825);g.clip()
    g.fillStyle=sand;g.beginPath();g.arc(403,413,312,0,tau);g.fill()
    for(let i=0;i<17;i++){
      g.fillStyle=dark
      g.fillRect(0,406+i*24,810,2+i)
    }
    for(let i=0;i<2;i++){
      g.save()
      g.translate(308+216*i,687+88*i)
      g.scale(1-i*.274,1-i*.281)
      const lip=i===0?59:136
      const height=i===0?431:264
      g.fillStyle=i===0?ink:paper;g.strokeStyle=i===0?paper:ink
      g.beginPath();g.moveTo(-lip,-height);g.lineTo(lip,-height)
      g.bezierCurveTo(lip-69,-204,315,-168,92,-6)
      g.lineTo(-84,0);g.bezierCurveTo(-331,-189,-lip+52,-199,-lip,-height)
      g.fill();g.clip();g.lineWidth=19
      for(let j=0;j<7;j++){
        g.beginPath();g.ellipse(-193,-61,j*41+59,j*41+99,.43,0,tau);g.stroke()
      }
      g.restore()
    }
    g.restore()
    g.fillStyle=dark;g.font='bold 76px Arial';g.textAlign='center'
    g.fillText(['OPEN STUDIO','DOGPATCH','SLIP & FIRE'][index%3],405,973,685)
    g.font='bold 29px Arial';g.fillText('F R I D A Y    •    P U B L I C   C L A S S',405,1036,686)
    for(let i=0;i<17519;i++){
      g.fillStyle=i%2?'#723a2423':'#fff2c831'
      g.fillRect(c()*810,c()*1100,11*c(),3*c()+.68)
    }
}
