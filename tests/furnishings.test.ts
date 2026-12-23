import test from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import catalog from '../assets/furnishings.json'

test('the reflection camera sees finite directions on every packed prop',()=>{
  const faults:string[]=[]
  let vertices=0
  for(const prop of Object.keys(catalog.ledger)){
    const bytes=readFileSync(new URL('../art/room-'+prop+'.bin',import.meta.url))
    const end=bytes.readUInt32LE()+4
    const {groups,bytes:sizes}=JSON.parse(bytes.toString('utf8',4,end))
    const geo=gunzipSync(bytes.subarray(end,end+sizes[0]))
    let at=0,missing=0
    for(const {n,l} of groups){
      vertices+=n
      at+=10*n+2*l
      for(let j=0;j<n;j++){
        const r=Math.hypot(geo.readInt8(at),geo.readInt8(at+1),geo.readInt8(at+2))
        if(!(r>125&&r<129))missing++
        at+=3
      }
      at+=n%2
    }
    assert.equal(at,geo.length)
    if(missing)faults.push(prop+' · '+missing)
  }
  console.log({vertices})
  assert.deepEqual(faults,[])
})
