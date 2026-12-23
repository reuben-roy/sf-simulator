import * as T from 'three'
import {Form,tau} from './workshop'
import {texture,type V} from './geometry'
import {seeded} from './terrain'

function lace(){
  const map=texture(c=>{
    c.fillStyle='#fff';c.fillRect(0,0,512,426)
    const dot=(x:number,y:number,a:number,b=a,angle=0)=>{
      c.beginPath();c.ellipse(x,y,a,b,angle,0,tau);c.fill()
    }
    for(let j=0;j<8;j++)dot(32+j*64,423,32,37)
    c.globalCompositeOperation='destination-out'
    for(let i=0;i<19;i++)for(const y of [55,393])dot(26+i*25.515,y,6,11,.43)
    for(let j=0;j<8;j++)dot(32+j*64,424,14)
    for(const s of [-1,1]){
      for(let j=0;j<9;j++)dot(256+s*231,91+j*33,9)
      for(const t of [-1,1]){
        c.save();c.translate(256+s*169,221+t*91);c.rotate(.344*s*t)
        for(let i=0;i<6;i++){dot(34,0,18,9);c.rotate(tau/6)}
        dot(0,0,12);c.restore()
      }
    }
    c.translate(256,222);dot(0,0,26)
    for(let i=0;i<13;i++){
      c.rotate(tau/13)
      dot(71,0,32,11,.21)
      dot(122,0,12,7,.21)
      dot(98,21,5.5,6)
    }
  },512,472)
  map.wrapS=map.wrapT=T.ClampToEdgeWrapping
  return map
}

export function garland(){
  const lines=new Form(),paper=new Form(),r=seeded(91817)
  const stamp={value:0}
  const colors=[0xe6a229,0xc32c48,0x008c80,0xde7050,0xfce1ae,0x3188a8,0xb84059]
  function hang(a:V,b:V,sag:number,span=.624){
    const size=Math.hypot(b[0]-a[0],b[2]-a[2])
    const count=Math.round(size/span)
    const at=(t:number):V=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-sag*t*(1-t)*4,a[2]+(b[2]-a[2])*t]
    lines.line(count,at,.012,0x514733,4)
    const start=Math.floor(r()*41)
    for(let i=0;i<count;i++){
      const fall=span*(.69+.144*r())
      const curl=(r()-.5)*.14,weight=r()*.14
      paper.grid(6,5,(u,v)=>{
        const p=at((i+.062+.876*u)/count)
        p[1]-=v*fall
        p[2]+=(curl+.054*Math.sin(u*8+start*.362))*v
        p[0]+=weight*v*v
        return p
      },colors[(i+start)%colors.length],(u,v)=>[u,1-v])
    }
  }
  function finish(){
    const m=new T.MeshLambertMaterial({map:lace(),side:T.DoubleSide,alphaTest:.33,vertexColors:true})
    const ripple=`
      #include <begin_vertex>
      float open=pow(1.-uv.y,1.69);
      transformed.x+=open*.096*sin(position.x*1.79+position.z*.916+clock*3.81);
      transformed.z+=open*(.178*sin(position.x*.948+position.z*.615+clock*2.677)+.08*sin(6.*position.x-clock*1.748));
      transformed.y+=open*(.021*sin(position.x*.691+position.z*1.224+clock*3.398)+.056);
    `
    const drift=(s:T.WebGLProgramParametersWithUniforms)=>{
      s.uniforms.clock=stamp
      s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>',ripple)
    }
    m.onBeforeCompile=drift
    const depth=new T.MeshDepthMaterial({map:m.map,side:T.DoubleSide,alphaTest:.33,depthPacking:T.RGBADepthPacking})
    depth.onBeforeCompile=drift
    const pennants=paper.mesh(m,'Papel picado')
    pennants.customDepthMaterial=depth
    m.addEventListener('dispose',()=>depth.dispose())
    const cord=lines.mesh(new T.MeshLambertMaterial({color:0x43372d,side:T.DoubleSide}),'Twine')
    const group=new T.Group()
    group.add(pennants,cord)
    return {group,wave:(t:number)=>{stamp.value=t}}
  }
  return {hang,finish}
}
