import {
  Color,
  DataUtils,
  DirectionalLight,
  EquirectangularReflectionMapping,
  FogExp2,
  MathUtils,
  MeshStandardNodeMaterial,
  RepeatWrapping,
  Vector3,
  type DataTexture,
  type Scene,
  type WebGPURenderer,
} from 'three/webgpu'
import {
  backgroundRotation,
  equirectUV,
  mix,
  normalWorldGeometry,
  pmremTexture,
  texture,
  uniform,
  vec3,
  vec4,
} from 'three/tsl'
import { CSMShadowNode } from 'three/examples/jsm/csm/CSMShadowNode.js'
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js'
import type { CitySunPreset } from './city-contracts'

const presets = {
  rain: {
    azimuth: 248,
    elevation: 17,
    sun: 0xd0deec,
    intensity: 0.92,
    sky: 0x6c7f91,
    exposure: 1.08,
    environment: 0.68,
    haze: 0x889cae,
    density: 0.00052,
  },
  night: {
    azimuth: 128,
    elevation: 38,
    sun: 0x9cbcff,
    intensity: 0.68,
    sky: 0x0f1c36,
    exposure: 1.12,
    environment: 0.4,
    haze: 0x282334,
    density: 0.00024,
  },
  fog: {
    azimuth: 241,
    elevation: 19,
    sun: 0xfff5e7,
    intensity: 0.68,
    sky: 0xcadbea,
    exposure: 1.13,
    environment: 0.92,
    haze: 0xbacbd6,
    density: 0.0014,
  },
  morning: {
    azimuth: 96,
    elevation: 22,
    sun: 0xffefdb,
    intensity: 3.55,
    sky: 0xa8cafa,
    exposure: 1.09,
    environment: 0.8,
    haze: 0xb7d5ef,
    density: 0.00013,
  },
  afternoon: {
    azimuth: 222,
    elevation: 27,
    sun: 0xffe4c1,
    intensity: 4.05,
    sky: 0xabcafa,
    exposure: 1.04,
    environment: 0.74,
    haze: 0xbcd5e9,
    density: 0.000095,
  },
  golden: {
    azimuth: 256,
    elevation: 11.5,
    sun: 0xffa657,
    intensity: 3.8,
    sky: 0xeac7ae,
    exposure: 1.12,
    environment: 0.66,
    haze: 0xf4b67e,
    density: 0.00012,
  },
}

function measureSky(hdr: DataTexture) {
  const { width, height, data } = hdr.image
  const pixels = data as Uint16Array
  const horizon = new Color(0)
  let peak = 0,
    sunPixel = 0,
    samples = 0
  const ceiling = DataUtils.toHalfFloat(8)
  // HDRLoader returns nonnegative half floats, whose bit patterns preserve brightness order.
  for (let i = 0; i < pixels.length; i += 4) {
    if (i < pixels.length / 2 && pixels[i + 1] > peak) {
      peak = pixels[i + 1]
      sunPixel = i / 4
    }
    if (Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) > ceiling) {
      // The directional light already supplies the solar disc's direct irradiance.
      for (let c = i; c < i + 3; c++) pixels[c] = Math.min(ceiling, pixels[c])
    }
    if (i > pixels.length * 0.45 && i < pixels.length * 0.48) {
      horizon.r += DataUtils.fromHalfFloat(pixels[i])
      horizon.g += DataUtils.fromHalfFloat(pixels[i + 1])
      horizon.b += DataUtils.fromHalfFloat(pixels[i + 2])
      samples++
    }
  }
  horizon.multiplyScalar(1 / Math.max(1, samples, horizon.r, horizon.g, horizon.b))
  return {
    horizon,
    longitude: (((sunPixel % width) + 0.5) / width - 0.5) * 2 * Math.PI,
    elevation: (0.5 - (Math.floor(sunPixel / width) + 0.5) / height) * Math.PI,
  }
}

export async function createSkySystem(
  renderer: WebGPURenderer,
  scene: Scene,
  hdrUrl: string,
  preset: CitySunPreset = 'afternoon',
) {
  const hdr = await new HDRLoader().loadAsync(hdrUrl)
  const photo = measureSky(hdr)
  hdr.mapping = EquirectangularReflectionMapping
  hdr.wrapS = RepeatWrapping
  hdr.needsUpdate = true
  scene.environment = hdr
  // Three otherwise ignores envMapIntensity on materials using the shared scene environment.
  const intensity = uniform(1).onObjectUpdate(({ material }) =>
    material instanceof MeshStandardNodeMaterial ? material.envMapIntensity : 1,
  )
  const marineLayer = uniform(0)
  const storm = uniform(0)
  const night = uniform(0)
  const silver = vec3(0.49, 0.6, 0.68)
  const slate = vec3(...new Color(presets.rain.sky).toArray())
  const navy = vec3(...new Color(presets.night.sky).toArray())
  const urbanGlow = vec3(...new Color(presets.night.haze).toArray())
  const overcast = mix(silver, slate, storm)
  const reflection = pmremTexture(hdr).rgb
  const daylight = mix(reflection, overcast, marineLayer.mul(0.68))
  const moonlight = reflection
    .min(2)
    .mul(vec3(0.22, 0.32, 0.5))
    .add(navy)
  scene.environmentNode = mix(daylight, moonlight, night).mul(intensity)
  scene.background = hdr
  const stretch = uniform(1)
  const skyTint = uniform(new Vector3(1, 1, 1))
  const horizonGlow = uniform(0)
  const ray = backgroundRotation.mul(vec4(normalWorldGeometry, 0)).xyz
  const direction = vec3(ray.x, ray.y.mul(stretch), ray.z).normalize()
  const sky = texture(hdr, equirectUV(direction)).rgb
  const glow = ray.y.abs().smoothstep(0.03, 0.55).oneMinus().mul(horizonGlow)
  const tint = mix(skyTint, vec3(1.65, 0.76, 0.31), glow)
  const clear = sky.mul(tint).add(vec3(0.29, 0.11, 0.03).mul(glow))
  const cloud = silver.mul(ray.y.max(0).mul(0.24).oneMinus()).add(sky.min(1).mul(0.13))
  const rainCloud = slate.mul(ray.y.max(0).mul(0.32).oneMinus()).add(sky.min(1).mul(0.065))
  const daySky = mix(clear, mix(cloud, rainCloud, storm), marineLayer)
  const amber = ray.y.abs().smoothstep(0, 0.31).oneMinus().pow(2)
  const nightSky = mix(navy, urbanGlow, amber)
  scene.backgroundNode = vec4(mix(daySky, nightSky, night), 1)
  const fog = new FogExp2(0xffffff)
  scene.fog = fog

  const sun = new DirectionalLight()
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.camera.near = 0.5
  sun.shadow.camera.far = 1800
  sun.shadow.bias = -0.000015
  sun.shadow.normalBias = 0.04
  sun.shadow.radius = 1.4
  const csm = new CSMShadowNode(sun, {
    cascades: 4,
    maxFar: 680,
    mode: 'custom',
    lightMargin: 120,
    customSplitsCallback: (_, __, ___, breaks) => breaks.push(0.025, 0.1, 0.34, 1),
  })
  csm.fade = true
  sun.shadow.shadowNode = csm
  scene.add(sun, sun.target)

  const sunDir = new Vector3(),
    sunColor = new Color(),
    skyColor = new Color()
  function setSunPreset(name: CitySunPreset) {
    const settings = presets[name]
    const elevation = MathUtils.degToRad(settings.elevation)
    const longitude = MathUtils.degToRad(settings.azimuth - 90)
    sunDir.set(
      Math.cos(longitude) * Math.cos(elevation),
      Math.sin(elevation),
      Math.sin(longitude) * Math.cos(elevation),
    )
    sun.position.copy(sun.target.position).addScaledVector(sunDir, 500)
    sun.color.setHex(settings.sun)
    sun.intensity = settings.intensity
    sunColor.copy(sun.color).multiplyScalar(sun.intensity)
    skyColor.setHex(settings.sky).multiplyScalar(settings.environment)
    scene.environmentIntensity = settings.environment
    scene.backgroundRotation.y = scene.environmentRotation.y = photo.longitude - longitude
    stretch.value = MathUtils.clamp(Math.tan(photo.elevation) / Math.tan(elevation), 0.3, 6)
    storm.value = name === 'rain' ? 1 : 0
    night.value = name === 'night' ? 1 : 0
    marineLayer.value = name === 'fog' ? 1 : storm.value * 0.85
    const golden = name === 'golden'
    if (golden) skyTint.value.set(0.43, 0.62, 1.06)
    else if (name === 'rain') skyTint.value.set(0.22, 0.27, 0.34)
    else skyTint.value.setScalar(1)
    horizonGlow.value = golden ? 1 : 0
    renderer.toneMappingExposure = settings.exposure
    fog.color.setHex(settings.haze)
    if (name === 'morning' || name === 'afternoon') fog.color.lerp(photo.horizon, 0.32)
    fog.density = settings.density
    csm.updateFrustums()
  }
  setSunPreset(preset)
  return {
    sunDir,
    sunColor,
    skyColor,
    csm,
    setSunPreset,
    followCamera({ x, z }: Vector3) {
      sun.target.position.set(x, 0, z)
      sun.position.copy(sun.target.position).addScaledVector(sunDir, 500)
    },
    dispose() {
      scene.remove(sun, sun.target)
      for (const light of csm.lights) light.shadow?.dispose()
      csm.dispose()
      sun.dispose()
      scene.environmentNode = scene.backgroundNode = scene.background = scene.environment = scene.fog = null
      hdr.dispose()
    },
  }
}
