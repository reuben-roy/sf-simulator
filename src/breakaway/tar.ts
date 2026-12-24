import * as T from 'three'
import {texture} from '../geometry'
import {districtShader,type Outdoors} from '../outdoors'
import {seeded} from '../terrain'

// Rolled roofing, overlapping seams, repairs and aggregate. One repeating
// membrane for the district. Each building aligns it to its own longest wall.
export function membrane(air:Outdoors){
  const random=seeded(17113)
  const map=texture(c=>{
    const n=1024
    c.fillStyle='#dadbd9';c.fillRect(0,0,n,n)
    const wash=(x:number,y:number,w:number,h:number,value:number,a:number)=>{
      c.globalAlpha=a
      c.fillStyle='rgb('+Math.round(value)+' '+Math.round(value)+' '+Math.round(value)+')'
      c.fillRect(x,y,w,h)
    }
    for(let i=0;i<16;i++){
      const x=i*64
      wash(x,0,64,n,random()<.45?130:255,.034+random()*.17)
      wash(x,0,1,n,90,.54)
      wash(x+1,0,1.1,n,255,.82)
      wash(x+2,0,3,n,63,.12)
      for(let j=0;j<22;j++){
        wash(x+random()*61,random()*n,.5+random()*3,12+random()*86,96+random()*159,.074)
      }
      for(let j=0;j<4;j++){
        const y=Math.floor(random()*n)
        wash(x+1,y,63,1,43,.39)
        wash(x+1,y+1,63,1,247,.49)
        wash(x+1,y+2,63,4,29,.08)
      }
      if(random()<.39){
        const y=random()*918,h=27+random()*46
        wash(x+4,y,55,h,43,.58)
        wash(x+5,y+1,53,h-2,149,.64)
      }
    }
    c.globalAlpha=1
    for(let i=0;i<96;i++){
      const x=random()*n,y=random()*n,r=12+random()*54
      const g=c.createRadialGradient(x,y,0,x,y,r)
      g.addColorStop(0,'#382f2631');g.addColorStop(1,'#382f2600')
      c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
    }
    const p=c.getImageData(0,0,n,n),pixels=p.data
    for(let j=0;j<pixels.length;j+=4){
      const k=(random()+random()-1)*34-(random()<.029?47:0)
      pixels[j]+=k;pixels[j+1]+=k;pixels[j+2]+=k
    }
    c.putImageData(p,0,0)
  },1024,1024)
  const m=new T.MeshLambertMaterial({map,side:T.DoubleSide,vertexColors:true})
  m.onBeforeCompile=s=>{
    districtShader(s,air)
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=normalize(cameraPosition-districtPosition);
      float grazing=1.-abs(eye.y);
      float rim=pow(clamp(grazing,0.,1.),3.);
      vec3 dir=reflect(-eye,vec3(0.,1.,0.));
      float spec=pow(max(0.,dot(dir,sunVector)),38.);
      outgoingLight+=vec3(.23,.32,.43)*rim*(.17+.45*dampness)*(1.-darkness);
      outgoingLight+=sunWarmth*spec*(.089+.18*dampness);
      #include <opaque_fragment>`)
  }
  return m
}
