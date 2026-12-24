import type {Incidents} from './city'
import {lane} from '../lanes'
import {streets,type XY} from '../terrain'

// One set of paths per loaded timeline. Both maps use the same coordinates
// and the same direction-specific cut intervals as the route planner.
const saved=new WeakMap<Incidents,ReturnType<typeof prepare>>()
function prepare(city:Incidents){
  const outline=new Path2D(),lanes=new Path2D(),service=new Path2D()
  function ring(points:XY[]){
    if(!points.length)return
    outline.moveTo(...points[0])
    for(let i=1;i<points.length;i++)outline.lineTo(...points[i])
    outline.closePath()
  }
  for(const poly of city.footprints.values())ring(poly)
  for(const wall of city.walls)ring(wall.points)
  for(const [edge,cuts] of city.routes.lanes)for(const cut of cuts){
    lanes.moveTo(...lane(edge,cut.begin));lanes.lineTo(...lane(edge,cut.end))
  }
  for(const r of streets())if(r.service){
    service.moveTo(...r.a);service.lineTo(...r.b)
  }
  return {outline,lanes,service}
}
export function paintClosures(ctx:CanvasRenderingContext2D,city:Incidents,scale:number,radar=false){
  let paths=saved.get(city)
  if(!paths){paths=prepare(city);saved.set(city,paths)}
  ctx.save()
  const px=1/scale
  ctx.lineJoin=ctx.lineCap='round'
  if(!radar){
    ctx.strokeStyle='#bab49f'
    ctx.lineWidth=10+1.38*px
    ctx.stroke(paths.service)
    ctx.strokeStyle='#fffcf2'
    ctx.lineWidth=10
    ctx.stroke(paths.service)
  }
  ctx.fillStyle=radar?'#ed845f9c':'#bf4c2461'
  ctx.fill(paths.outline)
  ctx.strokeStyle=radar?'#ffcd87':'#af451d'
  ctx.lineWidth=px*.81
  ctx.stroke(paths.outline)
  ctx.strokeStyle=radar?'#f86c48':'#a83215'
  ctx.lineWidth=Math.max(3.8,px*5)
  ctx.stroke(paths.lanes)
  ctx.strokeStyle='#ffd68a'
  ctx.lineWidth=Math.max(1.56,px*2.5)
  ctx.setLineDash([px*2.4,px*6.6])
  ctx.stroke(paths.lanes)
  ctx.restore()
}
