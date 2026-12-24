import * as T from 'three'
import type {PaneStrike} from './structures/model'

// Only damaged panes get an entry. The key is the integer UV of a pane in
// the original elevation. A clipped section can move and rotate and still
// find its own crack in the same place. No extra mesh or per-pane body.
const width=128,rows=32
export function address(x:number,y:number){
  return (x*113+y*283)&(width*rows-1)
}
export class PaneDamage {
  private entries=new Float32Array(width*rows*4)
  readonly texture=new T.DataTexture(this.entries,width,rows,T.RGBAFormat,T.FloatType)
  count=0
  broken=0
  write([x,y,u,v,broken]:PaneStrike){
    const h=address(x,y)
    for(let j=0;j<3;j++){
      const i=((h+j)%(width*rows))*4
      const old=this.entries[i+1]
      if(old&&(old!==y||this.entries[i]!==x))continue
      // A blast may already have removed a pane before the saved
      // individual impacts for this district are restored.
      if(old&&this.entries[i+3]>=1)return
      if(!old)this.count++
      if(broken&&this.entries[i+3]<1)this.broken++
      this.entries[i]=x
      this.entries[i+1]=y
      this.entries[i+2]=u
      this.entries[i+3]=v+broken
      this.texture.needsUpdate=true
      return
    }
  }
}
export const impactShader=`
uniform highp sampler2D crackedGlass;
uniform float paneCount;
vec3 paneImpact(vec3 glass,vec3 inside,vec2 cell,vec2 q,vec2 edge,vec2 aa) {
  if(paneCount<.5)return glass;
  int key=(int(cell.x)*113+int(cell.y)*283)&${width*rows-1};
  for(int j=0;j<3;j++){
    int slot=(key+j)&${width*rows-1};
    vec4 mark=texelFetch(crackedGlass,ivec2(slot%${width},slot/${width}),0);
    if(mark.y==0.)break;
    if(any(notEqual(mark.xy,cell)))continue;
    vec2 delta=q-fract(mark.zw);
    float radius=length(delta);
    float angle=atan(delta.y,delta.x);
    float grain=bayHash(floor(q*53.)+cell);
    float tooth=bayHash(floor(q*17.)+cell);
    vec3 glint=mix(vec3(.14,.207,.239),vec3(.781,.925,1.),grain)*(1.-.63*darkness);
    float blur=max(.001,aa.y);
    if(mark.w>=1.){
      // Vary the depth along the sash. Narrow points of glass catch the
      // light on the broken edge, with the actual room visible behind.
      float along=(edge.x<edge.y?q.y:q.x)*15.;
      vec2 seed=cell+vec2(floor(along),q.x<q.y?4.:13.);
      float a=bayHash(seed),b=bayHash(seed+vec2(1.,0.));
      float remnant=mix(a*a,b*b,fract(along));
      float d=min(edge.x,edge.y)-.013-.118*remnant-.016*(grain-.33);
      vec3 room=inside*.83+vec3(.006,.009,.012);
      vec3 shard=glass*mix(.66,1.13,a)+glint*(.035+.19*a*b);
      vec3 broken=mix(shard,room,smoothstep(-blur,blur,d));
      return mix(broken,glint,lineAA(d,.0028,blur)*(.29+.58*grain));
    }
    float r=radius+.027*sin(angle*5.)+.011*cos(angle*9.);
    float beam=abs(sin(angle*6.+sin(angle*9.)*.42+sin(radius*31.)*.155));
    float crack=lineAA(beam*radius,.005,blur)*lineAA(r,.239,.061);
    float rings=lineAA(r,.085,.008+blur)*step(.35,tooth);
    vec3 web=mix(glass,glint,max(crack,rings));
    return mix(web,vec3(.009,.014,.016),lineAA(radius,.026+.018*grain,blur));
  }
  return glass;
}
`
