import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {relief} from '../src/window-depth'
import {fronts} from '../src/fronts'

test('a gap between two displays never gets a stretched triangle across it',()=>{
  const sample=new Uint8Array(36+2*9*9)
  new Float32Array(sample.buffer,0,9).set([9,9,8,3,3,1.5,3.25,1,0])
  const z=new Uint16Array(sample.buffer,36)
  z.fill(1100)
  const flat=relief(sample.buffer)
  assert.equal(flat.faces.length,12)
  for(let n=0;n<z.length;n++)if(n%9<4)z[n]=700
  const {faces,points}=relief(sample.buffer)
  assert.ok(faces.length>12)
  for(let n=6;n<faces.length;n+=3){
    const a=points[faces[n]*3+2]
    assert.ok(a<-.25)
    assert.equal(a,points[faces[n+1]*3+2])
    assert.equal(a,points[faces[n+2]*3+2])
  }
  assert.throws(()=>relief(sample.buffer.slice(0,-4)))
})
test('street views fit the actual storefront and project back to the source window',()=>{
  for(const id of ['cafe','bread','mina','grove','workshop']){
    const buf=gunzipSync(readFileSync(new URL('../art/through-'+id+'.bin',import.meta.url)))
    const data=buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength) as ArrayBuffer
    const geo=relief(data)
    const {width,points,faces,count,height,d,central,uv}=geo
    const far=fronts.find(f=>f.id===id)!
    const [nx,ny,,, ,eye,near]=new Float32Array(data,0,8)
    const offset=new Float32Array(data,32,count)
    assert.ok(width<=far.width&&width>far.width*.91)
    assert.ok(central>6&&central<faces.length)
    assert.ok(faces.length<450000)
    for(let j=6;j<faces.length;j+=9){
      const i=faces[j],x=points[i*3],y=points[i*3+1],z=points[i*3+2]
      assert.ok(z<-.27&&Math.abs(x)<width*.51)
      const layer=Math.floor((i-4)/(nx*ny))
      const ratio=near/(d-z),cx=offset[layer]
      const u=(cx+(x-cx)*ratio)/width+.5
      const v=(eye+(y-eye)*ratio)/height
      assert.ok(Math.abs(u-uv[2*i])<.00001)
      assert.ok(Math.abs((1-v+layer)/count-uv[2*i+1])<.00001)
    }
  }
})
