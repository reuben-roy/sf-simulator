import {
  CanvasTexture,
  Color,
  DataArrayTexture,
  DataTexture,
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshPhysicalNodeMaterial,
  MeshStandardNodeMaterial,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
  type Node,
  type Texture,
} from 'three/webgpu'
import {
  attribute,
  cameraPosition,
  cameraViewMatrix,
  float,
  luminance,
  mix,
  normalMap,
  normalWorld,
  normalWorldGeometry,
  output,
  positionWorld,
  positionLocal,
  texture,
  uniform,
  uniformArray,
  uv,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import {
  DECAL_INDEX,
  DECAL_MATERIALS,
  SOLID_INDEX,
  SOLID_MATERIALS,
  VERTEX_ATTRS,
  type AssetManifest,
  type MaterialLibrary,
  type UrbanGIVolume,
} from './contracts'
import type { CityMaterialLibrary, SlidingUrbanGI } from './city-contracts'

async function get(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Asset ${url} returned ${response.status}`)
  return response
}

// Flip every layer on decode so GL normal Y matches increasing UV.y.
async function pixels(url: string, size: number) {
  const bitmap = await createImageBitmap(await (await get(url)).blob(), {
    colorSpaceConversion: 'none',
    imageOrientation: 'flipY',
    premultiplyAlpha: 'none',
  })
  try {
    if (bitmap.width !== size || bitmap.height !== size) throw new Error('Unexpected texture size for ' + url)
    const frame = new VideoFrame(bitmap, { timestamp: 0 })
    try {
      const bytes = new Uint8Array(4 * size * size)
      await frame.copyTo(bytes, { format: 'RGBA' })
      return bytes
    } finally {
      frame.close()
    }
  } finally {
    bitmap.close()
  }
}

function configure<T extends Texture>(map: T, color: boolean, repeat: boolean): T {
  map.colorSpace = color ? SRGBColorSpace : NoColorSpace
  map.generateMipmaps = true
  map.anisotropy = 8
  map.minFilter = LinearMipmapLinearFilter
  map.magFilter = LinearFilter
  if (repeat) map.wrapS = map.wrapT = RepeatWrapping
  map.needsUpdate = true
  return map
}

function surfaceNormal(detail: Node<'vec4'>, strength: Node<'float'>) {
  const xy = detail.rg.mul(2).sub(1)
  const z = float(1).sub(xy.dot(xy)).max(0.001).sqrt()
  // normalMap unpacks [0,1] before applying Three's derivative-based tangent frame.
  return normalMap(vec3(detail.rg, z.mul(0.5).add(0.5)), vec2(strength))
}

export function createCityMaterialLibrary(
  baseUrl: string,
  gi: SlidingUrbanGI,
  sunDirNode: any,
  sunColorNode: any,
): Promise<CityMaterialLibrary & MaterialLibrary> {
  return createMaterialLibrary(baseUrl, gi, sunDirNode, sunColorNode)
}

export async function createMaterialLibrary(
  baseUrl: string,
  gi: UrbanGIVolume,
  sunDirNode: any,
  sunColorNode: any,
): Promise<MaterialLibrary & CityMaterialLibrary> {
  const base = baseUrl.replace(/\/?$/, '/')
  const manifest: AssetManifest = await (await get(base + 'manifest.json')).json()
  if (
    manifest.version !== 1 ||
    manifest.solid.length !== SOLID_MATERIALS.length ||
    manifest.decals.length !== DECAL_MATERIALS.length ||
    SOLID_MATERIALS.some((name, i) => manifest.solid[i].name !== name) ||
    DECAL_MATERIALS.some((name, i) => manifest.decals[i].name !== name)
  ) {
    throw new Error('Asset layers do not match geometry. Rebuild the SF assets.')
  }

  async function layers(entries: { color: string; detail: string }[], key: 'color' | 'detail', size: number) {
    const stride = size * size * 4
    const bytes = new Uint8Array(stride * entries.length)
    await Promise.all(
      entries.map(async (entry, i) => {
        bytes.set(await pixels(base + entry[key], size), i * stride)
      }),
    )
    return configure(new DataArrayTexture(bytes, size, size, entries.length), key === 'color', true)
  }
  async function single(path: string, color = false, repeat = false) {
    const size = manifest.solidSize
    const data = await pixels(base + path, size)
    return configure(new DataTexture(data, size, size), color, repeat)
  }

  const [solidArray, solidDetailArray, decalArray, decalDetailArray, leafColor, leafDetail, wearMap] =
    await Promise.all([
      layers(manifest.solid, 'color', manifest.solidSize),
      layers(manifest.solid, 'detail', manifest.solidSize),
      layers(manifest.decals, 'color', manifest.decalSize),
      layers(manifest.decals, 'detail', manifest.decalSize),
      single(manifest.foliage.leafColor, true),
      single(manifest.foliage.leafDetail),
      single(manifest.wear.detail, false, true),
    ])
  const color = attribute(VERTEX_ATTRS.color, 'vec4')
  const mat = attribute(VERTEX_ATTRS.mat, 'vec2')
  const layer = mat.x.round().toInt()
  const parameters = uniformArray(
    manifest.solid.map((s) => new Vector3(s.tileMeters, s.roughnessScale, s.metalness)),
    'vec3' as const,
  ).element(layer)
  const tiledUV = uv().div(parameters.x)
  const albedo = texture(solidArray, tiledUV).depth(layer)
  const detail = texture(solidDetailArray, tiledUV).depth(layer)
  const probe: ReturnType<UrbanGIVolume['sampleTSL']> & { shore?: Node<'float'> } = gi.sampleTSL(
    positionWorld,
    normalWorld,
  )
  const { skyVis, bounce } = probe
  const indirect = vec3(bounce).mul(1 / Math.PI)
  const asphalt = layer.lessThanEqual(SOLID_INDEX.asphaltOld)
  const ground = positionWorld.xz
  const wetness = uniform(0)
  const nightFactor = uniform(0)
  const facingUp = normalWorldGeometry.y.smoothstep(0.76, 0.93)
  const pavement = layer.lessThanEqual(SOLID_INDEX.granite).or(layer.equal(SOLID_INDEX.concrete))
  const wetRoad = wetness.mul(facingUp).mul(pavement.select(1, 0))
  const wetDecal = wetness.mul(facingUp).mul(layer.equal(DECAL_INDEX.leaves).select(0, 1))
  const basin = ground
    .dot(vec2(0.683, 0.337))
    .sin()
    .add(ground.dot(vec2(-0.488, 1.13)).cos().mul(0.82))
    .add(ground.dot(vec2(1.873, -0.815)).sin().mul(0.48))
    .add(ground.dot(vec2(2.18, 3.619)).cos().mul(0.19))
  const puddle = basin.smoothstep(0.74, 1.32)
  const wetRoughness = mix(0.56, 0.215, puddle)
  const absorption = puddle.mul(0.08).add(0.28)
  const projected = asphalt.select(ground, ground.add(positionWorld.y.mul(vec2(0.43, 0.91))))
  const patches = texture(wearMap, projected.div(28)).r
  const grit = texture(wearMap, projected.yx.div(4.3)).r
  const dirt = patches.add(grit.mul(0.47)).sub(0.47).mul(mat.y).clamp(-0.12, 0.55)
  // Stretch the wear along the leading street axes of the corridor.
  const along = layer.equal(SOLID_INDEX.asphalt).select(vec2(0.75, 0.66), vec2(0.987, -0.16))
  const across = vec2(along.y.negate(), along.x)
  const tracks = texture(wearMap, vec2(ground.dot(along), ground.dot(across)).div(vec2(28, 4))).r
  const wear = patches.sub(0.37).mul(0.72).add(grit.sub(0.37).mul(0.5)).add(tracks.sub(0.37).mul(0.38))
  const roadTone = wear.clamp(-0.28, 0.38).oneMinus().mul(0.76)
  const baseColor = albedo.rgb
    .mul(color.rgb)
    .mul(asphalt.select(roadTone, dirt.oneMinus()))
    .mul(wetRoad.mul(absorption).oneMinus())
  const roughness = detail.b.mul(parameters.y).add(dirt.mul(0.2))
  const solid = new MeshPhysicalNodeMaterial()
  solid.colorNode = baseColor
  solid.normalNode = surfaceNormal(detail, mix(1.18, 0.12, wetRoad.mul(puddle)))
  const dryRoughness = asphalt.select(roughness.clamp(0.8, 0.98), roughness.clamp(0.18, 1))
  const dampWall = facingUp.oneMinus().mul(wetness).mul(layer.equal(SOLID_INDEX.metalDark).select(0, 1))
  solid.roughnessNode = mix(dryRoughness.max(dampWall.mul(0.72)), wetRoughness, wetRoad)
  solid.specularIntensityNode = mix(asphalt.select(0.24, 1), 1, wetRoad)
  solid.metalnessNode = parameters.z
  solid.aoNode = color.a.mul(detail.a).mul(skyVis)
  solid.emissiveNode = indirect.mul(baseColor).mul(parameters.z.oneMinus())

  const decal = new MeshStandardNodeMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  })
  const decalUV = uv().clamp(0.001, 0.999)
  const ink = texture(decalArray, decalUV).depth(layer)
  const relief = texture(decalDetailArray, decalUV).depth(layer)
  const pigment = ink.rgb.mul(color.rgb).mul(wetDecal.mul(absorption).oneMinus())
  decal.colorNode = pigment
  decal.opacityNode = ink.a.mul(color.a)
  decal.normalNode = surfaceNormal(relief, mix(0.75, 0.1, wetDecal.mul(puddle)))
  const iron = layer.equal(DECAL_INDEX.manhole).or(layer.equal(DECAL_INDEX.drain))
  decal.roughnessNode = mix(relief.b.max(iron.select(0.45, 0.65)), wetRoughness, wetDecal)
  decal.aoNode = relief.a.mul(skyVis)
  decal.emissiveNode = indirect.mul(pigment)

  const leaf = new MeshStandardNodeMaterial({ alphaTest: 0.42, side: DoubleSide })
  const foliage = texture(leafColor, uv())
  const veins = texture(leafDetail, uv())
  // The fourth vertex component is crown AO. Keep it out of the alpha test.
  const green = foliage.rgb.mul(color.rgb)
  leaf.colorNode = green
  leaf.opacityNode = foliage.a
  leaf.normalNode = surfaceNormal(veins, float(0.55))
  leaf.roughnessNode = veins.b.clamp(0.4, 0.95)
  leaf.aoNode = color.a.mul(skyVis)
  const sun: Node<'vec3'> = sunDirNode.isNode ? sunDirNode : uniform(sunDirNode)
  const light: Node<'vec3'> = sunColorNode.isNode ? sunColorNode : uniform(sunColorNode)
  const viewDir = cameraPosition.sub(positionWorld).normalize()
  const forward = viewDir.negate().dot(sun).max(0).pow(3).mul(0.45)
  const wrap = normalWorld.dot(sun).negate().add(0.4).div(1.4).max(0).mul(0.15)
  const transmission = forward.add(wrap).mul(veins.a).mul(color.a).mul(skyVis)
  leaf.emissiveNode = green.mul(indirect.add(light.mul(transmission).mul(vec3(1, 0.92, 0.69))))

  const glass = new MeshPhysicalNodeMaterial({
    transparent: true,
    depthWrite: false,
    roughness: 0.055,
    ior: 1.52,
    clearcoat: 0.38,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.9,
  })
  const storefront = color.a.greaterThan(0.65)
  const facing = viewDir.dot(normalWorld).abs().saturate()
  const fresnel = facing.oneMinus().pow(5)
  glass.opacityNode = storefront.select(mix(0.44, 0.92, fresnel), float(1))
  const slat = uv().y.add(viewDir.y.mul(0.065)).mul(17)
  const contrast = slat.fwidth().smoothstep(0.15, 0.48).oneMinus()
  const blinds = slat
    .mul(2 * Math.PI)
    .cos()
    .mul(contrast)
    .mul(0.36)
    .add(0.64)
  const curtain = uv().x.sub(0.5).abs().smoothstep(0.29, 0.49)
  const room = storefront.select(0, blinds.mul(0.64).add(curtain.mul(0.46)).mul(color.a))
  const interior = vec3(0.064, 0.038, 0.018).mul(room).mul(fresnel.oneMinus())
  glass.colorNode = vec3(0.012, 0.022, 0.032).mul(color.rgb).add(interior)
  const cell = positionWorld.div(vec3(4.2, 3.4, 4.2)).floor()
  const seed = cell.mul(vec3(0.1031, 0.103, 0.0973)).fract()
  const scrambled = seed.add(seed.dot(seed.yzx.add(33.33)))
  const occupancy = scrambled.x.add(scrambled.y).mul(scrambled.z).fract()
  const warmth = positionWorld.dot(vec3(0.7549, 0.5698, 0.4383)).fract()
  const warm = mix(vec3(...new Color(0xffb65e).toArray()), vec3(...new Color(0xffe6b9).toArray()), warmth)
  const lamps = occupancy.lessThan(0.45).select(occupancy.mul(1.1).add(0.25), 0)
  // Both triangles of a window start at its lower left corner. Share that room across the pane.
  const roomLight = warm.mul(lamps).toVarying().setInterpolation('flat')
  const glow = roomLight.mul(blinds.mul(0.55).add(0.45)).mul(fresnel.oneMinus())
  glass.emissiveNode = indirect.add(0.16).mul(interior).add(glow.mul(nightFactor))
  glass.aoNode = mix(skyVis, 1, fresnel)

  const carPaint = new MeshPhysicalNodeMaterial({
    vertexColors: true,
    metalness: 0.35,
    roughness: 0.34,
    clearcoat: 0.72,
    clearcoatRoughness: 0.14,
    envMapIntensity: 0.95,
  })
  const carRubber = new MeshStandardNodeMaterial({ color: 0x222123, roughness: 0.91 })
  const carGlass = new MeshPhysicalNodeMaterial({
    color: 0x13232d,
    metalness: 0.12,
    roughness: 0.12,
    clearcoat: 0.7,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.15,
  })
  carPaint.aoNode = carRubber.aoNode = carGlass.aoNode = skyVis
  const glint = luminance(output.rgb).sub(1).max(0)
  carPaint.outputNode = carGlass.outputNode = vec4(output.rgb.div(glint.div(2.2).add(1)), output.a)

  const timeUniform = uniform(0)
  const water = new MeshPhysicalNodeMaterial({
    roughness: 0.095,
    ior: 1.333,
    envMapIntensity: 1.18,
  })
  function swell(angle: number, meters: number, drift: number, fine = false) {
    const rad = (angle * Math.PI) / 180
    const along = vec2(Math.cos(rad), Math.sin(rad))
    const across = vec2(-Math.sin(rad), Math.cos(rad))
    const st = vec2(ground.dot(along).sub(timeUniform.mul(drift)), ground.dot(across).mul(0.62)).div(meters)
    if (fine) {
      const normal = texture(solidDetailArray, st)
        .depth(float(SOLID_INDEX.asphaltOld).toInt())
        .rg.mul(2)
        .sub(1)
      return along.mul(normal.x).add(across.mul(normal.y.mul(0.62)))
    }
    // Differencing mip-filtered heights cancels the map's DC bias even at the horizon.
    const slope = texture(wearMap, st.add(vec2(0.055, 0))).r.sub(texture(wearMap, st.sub(vec2(0.055, 0))).r)
    return along.mul(slope)
  }
  const camDist = cameraPosition.sub(positionWorld).length()
  const attenuation = float(1).div(float(1).add(camDist.mul(0.0022)))
  const slope = swell(19, 7.3, 0.36, true)
    .add(swell(-47, 21.7, 0.57).mul(0.78))
    .add(swell(73, 63.1, -0.84).mul(0.56))
    .mul(attenuation.mul(0.22))
  const waveNormal = vec3(slope.x, 1, slope.y).normalize()
  water.normalNode = waveNormal.transformDirection(cameraViewMatrix)
  const grazing = waveNormal.dot(viewDir).saturate().oneMinus().pow(5)
  const deep = vec3(...new Color(0x0a2636).toArray())
  const shallow = vec3(...new Color(0x144653).toArray())
  // The physical material reflects the HDR sky at the water IOR. Fade the body color underneath.
  water.colorNode = mix(deep, shallow, (probe.shore ?? float(0)).mul(0.48)).mul(grazing.oneMinus())
  const sparkle = waveNormal.dot(sun.add(viewDir).normalize()).saturate().pow(920)
  water.emissiveNode = light.mul(sparkle.mul(0.055).mul(attenuation))

  const createMotorpoolMaterial: CityMaterialLibrary['createMotorpoolMaterial'] = (
    atlasTex,
    tintHex,
    isGlass,
    isWheel = false,
  ) => {
    const body = new MeshPhysicalNodeMaterial()
    const coat = attribute('coating', 'vec4')
    const part = coat.x.round()
    const ao = coat.w.mul(0.86).add(0.14)
    body.aoNode = ao.mul(skyVis)
    body.outputNode = carPaint.outputNode
    if (isGlass) {
      body.transparent = true
      body.depthWrite = false
      body.side = DoubleSide
      body.forceSinglePass = true
      body.color.setHex(0x152934)
      body.roughness = 0.09
      body.clearcoat = 0.82
      body.clearcoatRoughness = 0.07
      body.envMapIntensity = 1.32
      body.opacityNode = mix(part.lessThan(3).select(0.52, 0.21), 0.97, fresnel)
      return body
    }
    const atlas = texture(atlasTex, uv())
    if (isWheel) {
      const rim = coat.z.smoothstep(0.08, 0.6)
      body.colorNode = mix(atlas.rgb.mul(0.42).min(0.043), atlas.rgb, rim)
      body.metalnessNode = coat.z
      body.roughnessNode = mix(0.91, coat.y.clamp(0.24, 0.6), rim)
      return body
    }

    // The low nibble selects a part. The atlas alpha carries the continuous paint mask.
    const paint = atlas.a
      .smoothstep(0.64, 0.91)
      .max(part.equal(1).select(0.88, 0))
      .mul(part.lessThan(2).select(1, 0))
    const dyed = uniform(new Vector3().setFromColor(new Color(tintHex))).mul(
      atlas.rgb.mul(1.46).clamp(0.064, 1.16),
    )
    const trim = atlas.rgb.mul(mix(1, 0.74, coat.z))
    const shell = mix(trim, dyed, paint)
    const rear = part
      .equal(4)
      .and(positionLocal.z.lessThanEqual(0))
      .and(positionLocal.y.greaterThanEqual(0.49))
    const amber = part.equal(5).or(part.equal(4).and(positionLocal.z.greaterThan(0)))
    const lamp = part.equal(3).or(part.equal(6))
    const lenses = rear.select(
      vec3(0.371, 0.009, 0.013).mul(atlas.r.mul(0.38).add(0.64)),
      amber.select(
        mix(atlas.rgb, vec3(0.78, 0.207, 0.024), 0.71),
        lamp.select(vec3(0.52, 0.57, 0.59).mul(atlas.g.mul(0.4).add(0.61)), shell),
      ),
    )
    const finish = part.equal(7).select(vec3(0.74, 0.75, 0.72), lenses)
    body.colorNode = finish.mul(ao)
    body.metalnessNode = mix(coat.z, 0.38, paint)
    body.roughnessNode = mix(coat.y.clamp(0.21, 0.94), 0.32, paint)
    body.clearcoatNode = paint.mul(0.81)
    body.clearcoatRoughness = 0.14
    body.emissiveNode = indirect.mul(finish).mul(ao)
    return body
  }

  const createPersonMaterial: CityMaterialLibrary['createPersonMaterial'] = (map) => {
    const person = new MeshStandardNodeMaterial({
      map,
      roughness: 0.82,
      metalness: 0,
      alphaTest: 0.41,
      side: DoubleSide,
    })
    person.aoNode = skyVis
    person.emissiveNode = indirect.mul(texture(map, uv()).rgb).mul(vec3(1.05, 0.91, 0.8))
    return person
  }

  const textures: Texture[] = [
    solidArray,
    solidDetailArray,
    decalArray,
    decalDetailArray,
    leafColor,
    leafDetail,
    wearMap,
  ]
  const materials = new Set([solid, decal, leaf, glass, water, carPaint, carRubber, carGlass])
  const signMaterial: MaterialLibrary['signMaterial'] = (input, emissive = 0) => {
    const map = 'isTexture' in input ? input : new CanvasTexture(input)
    if (!('isTexture' in input)) textures.push(map)
    map.colorSpace = SRGBColorSpace
    map.anisotropy = 8
    const sign = new MeshStandardNodeMaterial({ roughness: 0.65, metalness: 0.05 })
    const print = texture(map, uv()).rgb
    sign.colorNode = print
    sign.aoNode = skyVis
    sign.emissiveNode = print.mul(indirect.add(emissive))
    materials.add(sign)
    sign.addEventListener('dispose', () => materials.delete(sign))
    return sign
  }
  return {
    manifest,
    solidArray,
    solidDetailArray,
    decalArray,
    decalDetailArray,
    leafColor,
    leafDetail,
    wearMap,
    solid,
    decal,
    leaf,
    glass,
    carPaint,
    carRubber,
    carGlass,
    water,
    setWetness(wet) {
      wetness.value = Math.min(1, Math.max(0, wet))
    },
    setNightFactor(night) {
      nightFactor.value = Math.min(1, Math.max(0, night))
    },
    updateTime(seconds) {
      timeUniform.value = seconds
    },
    createMotorpoolMaterial,
    createPersonMaterial,
    signMaterial,
    dispose() {
      for (const material of materials) material.dispose()
      for (const map of textures) map.dispose()
    },
  }
}
