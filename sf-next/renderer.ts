import { AgXToneMapping, Matrix4, PCFShadowMap, PerspectiveCamera, Scene, WebGPURenderer } from 'three/webgpu'
import type { CorridorData, EngineHandle, SunPresetName } from './contracts'
import type { CityEngineHandle, CitySunPreset, CityTerrainData } from './city-contracts'
import { createSlidingUrbanGI, createUrbanGI } from './gi-volume'
import { createPostPipeline } from './post'
import { createSkySystem } from './sky'

export async function createEngine(
  canvas: HTMLCanvasElement,
  corridor: CorridorData,
  skyHdrUrl: string,
  initialPreset: SunPresetName = 'afternoon',
): Promise<EngineHandle> {
  return buildEngine(canvas, skyHdrUrl, initialPreset, (sky) =>
    createUrbanGI(corridor, sky.sunDir, sky.sunColor, sky.skyColor),
  )
}

export async function createCityEngine(
  canvas: HTMLCanvasElement,
  terrain: CityTerrainData,
  skyHdrUrl: string,
  initialCenter: [number, number],
  initialPreset: CitySunPreset = 'afternoon',
): Promise<CityEngineHandle> {
  return buildEngine(canvas, skyHdrUrl, initialPreset, (sky) =>
    createSlidingUrbanGI(terrain, ...initialCenter, sky.sunDir, sky.sunColor, sky.skyColor),
  )
}

async function buildEngine<G extends EngineHandle['gi']>(
  canvas: HTMLCanvasElement,
  skyHdrUrl: string,
  initialPreset: CitySunPreset,
  makeGI: (sky: Awaited<ReturnType<typeof createSkySystem>>) => G,
) {
  const renderer = new WebGPURenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  await renderer.init()
  const isWebGPU = 'isWebGPUBackend' in renderer.backend && !!renderer.backend.isWebGPUBackend
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.toneMapping = AgXToneMapping
  renderer.info.autoReset = false
  const scene = new Scene()
  const camera = new PerspectiveCamera(52, 1, 0.15, 18000)
  const projection = new Matrix4()
  function resize(w: number, h: number) {
    const width = Math.max(1, w),
      height = Math.max(1, h)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }
  resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height)
  const sky = await createSkySystem(renderer, scene, skyHdrUrl, initialPreset).catch((error) => {
    renderer.dispose()
    throw error
  })
  const { sunDir, sunColor, skyColor, csm } = sky
  const gi = makeGI(sky)
  let post: ReturnType<typeof createPostPipeline> | undefined
  try {
    post = createPostPipeline(renderer, scene, camera)
  } catch (error) {
    console.warn('Post-processing unavailable. Rendering the scene directly.', error)
  }

  return {
    renderer,
    scene,
    camera,
    sunDir,
    sunColor,
    skyColor,
    gi,
    isWebGPU,
    resize,
    setSunPreset(preset: CitySunPreset) {
      sky.setSunPreset(preset)
      gi.updateSun(sunDir, sunColor, skyColor)
    },
    renderFrame() {
      sky.followCamera(camera.position)
      if (!projection.equals(camera.projectionMatrix)) {
        csm.updateFrustums()
        projection.copy(camera.projectionMatrix)
      }
      renderer.info.reset()
      if (post) post.render()
      else renderer.render(scene, camera)
    },
    getStats() {
      const { render, memory } = renderer.info
      return {
        backend: isWebGPU ? 'WebGPU' : 'WebGL2',
        isWebGPU,
        drawCalls: render.drawCalls,
        triangles: render.triangles,
        geometries: memory.geometries,
        textures: memory.textures,
        cascades: csm.cascades,
        // Version one holds neutral probes while the first tiles stream in.
        giReady: gi.texture.version > 1,
        postEnabled: !!post,
      }
    },
    dispose() {
      post?.dispose()
      gi.dispose()
      sky.dispose()
      renderer.dispose()
    },
  }
}
