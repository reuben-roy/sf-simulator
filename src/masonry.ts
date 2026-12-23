import * as T from 'three'
import {Batch,texture,type V} from './geometry'
import {seeded} from './terrain'
import {districtShader,type Outdoors} from './outdoors'

export const iron=0x253032,bronze=0x735632,gilt=0xe0ac52
export const tau=Math.PI*2
export const limestone=[0xc8c2b5,0xcfc9bc,0xd0cabc,0xbdb9ac,0xc9c5bc]
export const granite=[0xa9a6a0,0xbcb8b0,0xada89e,0xb8b4ac,0xb5aea0]
type Panel=[number,number,number]
type Path=(angle:number,r:number,depth:number)=>V

function windowReflections(air:Outdoors){
  const m=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  m.onBeforeCompile=s=>{
    districtShader(s,air)
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 n=normalize(inverseTransformDirection(normal,viewMatrix));
      vec3 r=reflect(normalize(districtPosition-cameraPosition),n);
      vec2 tile=floor(vec2(districtPosition.x*.674+districtPosition.z*.34,districtPosition.y*.44));
      float id=fract(sin(dot(tile,vec2(61.13,29.72)))*229.13);
      r.y+=sin(districtPosition.y*3.1)*.012+.058*(id-.5);
      float glass=1.-smoothstep(.17,.3,diffuseColor.r);
      vec3 light=cityReflection(r,1.49+id);
      float shine=.31+.78*pow(1.-abs(dot(n,r)),3.);
      light=light*(.36+.42*id)+smoothstep(.09,.7,r.y)*vec3(.139,.201,.296)*(1.-darkness);
      light+=vec3(.893,.491,.239)*darkness*step(.43,id)*.68;
      outgoingLight+=light*glass*shine;
      #include <opaque_fragment>
    `)
  }
  return m
}

// The large shapes share the neighborhood's stone shader. The dark glass
// gets its own reflection pass in one batch for the whole building.
export class Masonry{
  root=new T.Group()
  ashlar=new Batch()
  glass=new Batch()
  ironwork=new Batch()
  random=seeded(563)
  constructor(private paint:T.Material,private air:Outdoors){}
  finish(){
    const m=this.ashlar.mesh(this.paint)
    const g=this.glass.mesh(windowReflections(this.air),false)
    const f=this.ironwork.mesh(this.paint,false)
    m.name='Masonry'
    f.name='Metalwork'
    g.name='Window glass'
    this.root.add(m,f,g)
    return this.root
  }
  wall(x=0,z=0,angle=0){
    return new Wall(this,x,z,angle)
  }
  stone(palette=limestone){return palette[Math.floor(this.random()*palette.length)]}
  drum(y:number,y2:number,b:number,t:number,color:number,sides=36,x=0,z=0){
    this.ashlar.rod([x,y,z],[x,y2,z],b,color,sides,t)
    for(let i=0;i<sides&&t>0;i++){
      const edge=(a:number):V=>[x+t*Math.sin(a),y2,z+t*Math.cos(a)]
      this.ashlar.tri([x,y2,z],edge(tau*i/sides),edge(tau*(i+1)/sides),color)
    }
  }
  flag(x:number,y:number,z:number,w:number,h:number,color:string,us=false,civic=false){
    const cloth=new T.PlaneGeometry(w,h,17,8)
    const tex=texture(c=>{
      c.fillStyle=color;c.fillRect(0,0,256,160)
      if(us){
        c.fillStyle='#fff7df'
        for(let i=1;i<13;i+=2)c.fillRect(0,i*160/13,256,160/13)
        c.fillStyle='#233d68';c.fillRect(0,0,107,86)
        c.fillStyle='#fff7df'
        for(let i=0;i<9;i++)for(let j=0;j<6-i%2;j++){
          c.beginPath();c.arc(8.5+(i%2)*9+j*18,6+i*9.32,2.1,0,tau);c.fill()
        }
      }else if(civic){
        c.fillStyle='#e2b12f';c.fillRect(0,0,256,160)
        c.fillStyle='#f3eee2';c.fillRect(12,12,232,136)
        c.save();c.translate(128,84)
        for(const direction of [-1,1]){
          c.save()
          c.scale(direction,1)
          c.fillStyle='#302f30'
          for(let j=0;j<6;j++){
            c.beginPath();c.moveTo(1,8)
            c.quadraticCurveTo(14,-8,53-j*1.96,-46+j*8)
            c.quadraticCurveTo(41,0,1,16)
            c.fill()
          }
          for(let j=0;j<4;j++){
            c.fillStyle=j%2?'#f69b1c':'#aa4330'
            c.beginPath()
            c.moveTo(0,29);c.lineTo(31-j*4,28);c.lineTo(34-j*8,2-j*4);c.closePath();c.fill()
          }
          c.restore()
        }
        c.fillStyle='#302f30';c.beginPath();c.ellipse(0,-5,8,24,0,0,tau);c.fill()
        c.fillRect(-16,-25,16,5);c.fillStyle='#473b34'
        c.font='bold 11px Georgia';c.textAlign='center'
        c.fillText('S A N   F R A N C I S C O',0,49);c.restore()
      }else{
        c.strokeStyle='#eee4bf';c.lineWidth=2.5;c.strokeRect(7,7,242,146)
        c.fillStyle='#eee4bf'
        for(let j=0;j<3;j++){
          const u=72+53*j
          c.beginPath();c.moveTo(u,112);c.lineTo(u+34,112);c.lineTo(u+34,54);c.fill()
          c.beginPath();c.moveTo(u+30,39);c.lineTo(u+30,55);c.lineTo(u+17,46);c.fill()
        }
      }
    },256,160)
    const mat=new T.MeshLambertMaterial({map:tex,side:T.DoubleSide})
    mat.onBeforeCompile=s=>{
      s.uniforms.time=this.air.uniforms.oceanTime
      s.vertexShader='uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        float phi=modelMatrix[3].x*.27+modelMatrix[3].z*.33;
        float a=time*4.15-uv.x*9.3+uv.y*.754+phi;
        float breeze=sin(time*1.19+phi*.196);
        vec3 transformed=position;
        transformed.x*=.91+.09*breeze;
        transformed.z+=uv.x*(.284*sin(a)+.173*cos(1.632*a)+breeze*.28);
        transformed.y+=uv.x*(.071*cos(.883*a)-.33+.158*breeze);
      `)
    }
    const mesh=new T.Mesh(cloth,mat)
    cloth.translate(w/2,0,0)
    mesh.position.set(x,y-h/2,z)
    mesh.rotation.y=-.253
    mesh.receiveShadow=true
    this.root.add(mesh)
  }
}

export class Wall{
  c:number
  s:number
  constructor(public m:Masonry,public x:number,public z:number,public angle:number){
    this.c=Math.cos(angle);this.s=Math.sin(angle)
  }
  p=(u:number,h:number,d=0):V=>[this.x+u*this.c-d*this.s,h,this.z+u*this.s+d*this.c]
  box(u:number,y:number,d:number,w:number,h:number,l:number,color:number,work=this.m.ashlar){
    work.box(...this.p(u,y,d),w,h,l,color,this.c,this.s,false)
  }
  panel(u:number,y:number,d:number,w:number,h:number,color:number,batch=this.m.ashlar){
    batch.quad(this.p(u-w*.5,y,d),this.p(u+w*.5,y,d),this.p(u+w*.5,y+h,d),this.p(u-w*.5,y+h,d),color)
  }
  bar(u:number,y:number,d:number,w:number,h:number,color=iron){
    this.panel(u,y,d,w,h,color,this.m.ironwork)
  }
  line(a:Panel,b:Panel,w:number,color:number,n=5,t=w){
    this.m.ironwork.rod(this.p(...a),this.p(...b),w,color,n,t)
  }
  band(points:Path,r1:number,r2:number,d:number,color:number,span=Math.PI,sides=14,work=this.m.ashlar){
    for(let i=0;i<sides;i++){
      const a=span*i/sides,b=span*(i+1)/sides
      work.quad(points(a,r1,d),points(b,r1,d),points(b,r2,d),points(a,r2,d),color)
    }
  }
  panes(u:number,y:number,d:number,w:number,h:number,columns:number,rows:number,color=iron){
    const tint=this.m.stone([0x313d43,0x2c363a,0x34444c,0x383d3c,0x485357])
    this.panel(u,y,d,w,h,tint,this.m.glass)
    for(let k=0;k<=columns;k++)this.bar(u-w*.5+w*k/columns,y,d+.046,k%3===0?.117:.063,h,color)
    for(let k=0;k<=rows;k++)this.bar(u,y+h*k/rows,d+.052,w,k%2?.061:.123,color)
  }
  // The fanlight and voussoirs share the same arc as the jambs below.
  arch(u:number,y:number,d:number,w:number,h:number,trim:number,layers=5,color=iron){
    const r=w*.5,Y=y+h-r
    const f=(a:number,l:number,z:number)=>this.p(u+Math.cos(a)*l,Y+Math.sin(a)*l,z)
    this.panes(u,y,d,w,h-r,Math.max(2,layers),Math.max(2,Math.round((h-r)/1.36)),color)
    this.band(f,0,r,d,0x334550,Math.PI,16,this.m.glass)
    this.band(f,r,r+trim,d+.05,0x716c66)
    const count=15
    for(let j=0;j<count;j++){
      const a=Math.PI*(j+.022)/count,b=Math.PI*(j+.978)/count
      const arch=this.m.ashlar
      const protrude=d+.32+(j===7?.08:0)
      const k=r+trim*(j===7?1.37:1)
      arch.quad(f(a,r,protrude),f(b,r,protrude),f(b,k,protrude),f(a,k,protrude),this.m.stone())
      arch.quad(f(a,r,d),f(b,r,d),f(b,r,protrude),f(a,r,protrude),0x625c55)
    }
    this.band(f,r-.079,r,d+.079,color)
    this.band(f,r*.544,r*.544+.061,d+.079,color)
    this.band(f,r+.084,r+.126,d+.356,0xe7dbbc)
    for(let i=0;i<=8;i++){
      const a=i*Math.PI/8
      this.m.ironwork.rod(f(a,.033,d+.064),f(a,r,d+.064),.032,color,4)
    }
    this.bar(u,Y-.063,d+.138,w,.167,color)
    for(const s of [-1,1]){
      this.box(u+s*(r+trim*.5),y,d+.186,trim,h-r,.26,this.m.stone())
      this.box(u+s*(r+trim*.5),Y-.139,d+.22,trim+.183,.204,.357,0xeeeadc)
      this.bar(u+s*(r-.035),y,d+.076,.127,h-r,color)
    }
    this.box(u,y-.17,d+.247,w+trim*2+.14,.168,.431,0xc3c0b7)
  }
  lettering(label:string,u:number,y:number,d:number,w:number,h:number,ink:string,face='Georgia',flip=false){
    const res=Math.min(4096,Math.ceil(134*w/h))
    const map=texture(ctx=>{
      const font='bold 102px '+face
      ctx.font=font;ctx.fillStyle=ink;ctx.textBaseline='middle'
      const runes=Array.from(label)
      const letters=runes.reduce((a,t)=>a+ctx.measureText(t).width,0)
      const tracking=Math.max(4,(res-30-letters)/(runes.length-1))
      const scale=(res-30)/(letters+tracking*(runes.length-1))
      ctx.translate(flip?res-15:15,69);ctx.scale(flip?-scale:scale,1)
      for(const t of runes){
        ctx.fillText(t,0,0)
        ctx.translate(ctx.measureText(t).width+tracking,0)
      }
    },res,134)
    const mat=new T.MeshLambertMaterial({map,side:T.DoubleSide,transparent:true,depthWrite:false})
    const plane=new T.Mesh(new T.PlaneGeometry(w,h),mat)
    plane.position.set(...this.p(u,y,d));plane.rotation.y=-this.angle;plane.receiveShadow=true
    this.m.root.add(plane)
  }
}
