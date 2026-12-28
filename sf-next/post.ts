import { RenderPipeline, type PerspectiveCamera, type Scene, type WebGPURenderer } from 'three/webgpu'
import {
  float,
  luminance,
  mix,
  mrt,
  normalView,
  output,
  pass,
  rand,
  screenCoordinate,
  screenSize,
  uv,
  vec2,
  vec4,
} from 'three/tsl'
import { ao } from 'three/examples/jsm/tsl/display/GTAONode.js'
import { bilateralBlur } from 'three/examples/jsm/tsl/display/BilateralBlurNode.js'
import { bloom } from 'three/examples/jsm/tsl/display/BloomNode.js'

export function createPostPipeline(renderer: WebGPURenderer, scene: Scene, camera: PerspectiveCamera) {
  const pipeline = new RenderPipeline(renderer)
  // Inherit MSAA from the renderer so teleports never reproject the previous neighborhood.
  const scenePass = pass(scene, camera)
  scenePass.setMRT(mrt({ output, normal: normalView }))
  const color = scenePass.getTextureNode('output')
  const depth = scenePass.getTextureNode('depth')
  const normal = scenePass.getTextureNode('normal')
  const gtao = ao(depth, normal, camera)
  gtao.radius.value = 0.65
  gtao.scale.value = 1.15
  gtao.samples.value = 12
  const filtered = bilateralBlur(gtao.getTextureNode(), float(1), 1, 0.045)
  const occlusion = mix(1, filtered.getTextureNode().r, 0.48)
  const highlights = bloom(color, 0.075, 0.28, 2.2)

  const coords = uv()
  const pixel = screenSize.reciprocal()
  const dx = vec2(pixel.x, 0),
    dy = vec2(0, pixel.y)
  const neighbors = color
    .sample(coords.add(dx))
    .rgb.add(color.sample(coords.sub(dx)).rgb)
    .add(color.sample(coords.add(dy)).rgb)
    .add(color.sample(coords.sub(dy)).rgb)
  const detail = color.rgb.sub(neighbors.mul(0.25)).clamp(-0.08, 0.08)
  const sharpened = color.rgb.add(detail.mul(0.18)).max(0)
  const lit = sharpened.mul(occlusion).add(highlights.rgb)
  const offset = coords.sub(0.5)
  const vignette = float(1).sub(offset.dot(offset).mul(0.24))
  const grain = rand(screenCoordinate).sub(0.5).mul(0.008).mul(luminance(lit).saturate().sqrt())
  pipeline.outputNode = vec4(lit.mul(vignette).add(grain).max(0), 1)
  return {
    render: () => pipeline.render(),
    dispose() {
      pipeline.dispose()
      highlights.dispose()
      filtered.dispose()
      gtao.dispose()
      scenePass.dispose()
    },
  }
}
