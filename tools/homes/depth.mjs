// node tools/homes/depth.mjs from the repository root. Project the shipped
// lightmapped meshes through their 5 × 3.12 m front openings. The runtime
// traces the ray to a wall, then projects that hit back into this view.
import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'
import sharp from 'sharp'
import { chromium } from 'playwright'

const width = 512, height = 320
const bundle = await build({
  stdin: { resolveDir: process.cwd(), loader: 'ts', contents: `
    import * as T from 'three'
    import { roomMesh } from './src/home-mesh'
    import { textureFromBytes, inflate } from './src/pack'
    import { roomCount } from './src/home-panes'
    const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    renderer.setSize(${width * 2}, ${height * 2})
    const z = 3.25
    const camera = new T.PerspectiveCamera(2 * Math.atan(1.56 / z) * 180 / Math.PI, 5 / 3.12, z, 10)
    camera.position.set(0, 1.56, z)
    const binary = s => Uint8Array.from(atob(s), v => v.charCodeAt(0)).buffer
    window.count = roomCount
    window.project = async ([data, image]) => {
      const map = await textureFromBytes(binary(image))
      map.anisotropy = 8
      const room = new T.Mesh(roomMesh(await inflate(binary(data))), new T.MeshBasicMaterial({ map }))
      renderer.render(new T.Scene().add(room), camera)
      const frame = renderer.domElement.toDataURL().split(',')[1]
      room.geometry.dispose()
      room.material.dispose()
      map.image.close()
      map.dispose()
      return frame
    }
  ` },
  write: false, bundle: true,
})
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome' })
try {
  const page = await browser.newPage({ offline: true })
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const count = await page.evaluate(() => window.count)
  const frames = []
  for (let i = 0; i < count; i++) {
    const base = 'art/inside-' + String(i).padStart(2, '0')
    const files = await Promise.all(['bin', 'webp'].map(ext => readFile(base + '.' + ext, 'base64')))
    const data = await page.evaluate(f => window.project(f), files)
    const input = await sharp(Buffer.from(data, 'base64')).resize(width, height).png().toBuffer()
    frames.push({ input, left: (i % 2) * width, top: Math.floor(i / 2) * height })
  }
  await sharp({ create: { width: 2 * width, height: Math.ceil(count / 2) * height, channels: 3, background: '#333' } })
    .composite(frames).webp({ quality: 90, effort: 6 }).toFile('art/home-depth.webp')
} finally {
  await browser.close()
}
