// npm run build && node tests/upscale.mjs
import { chromium, webkit } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { serve } from '../tools/serve.mjs'

const engine = process.env.PW_CHANNEL || 'chrome'
const browser =
  engine === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: engine })
const { server, url } = process.env.GAME_FILE
  ? { url: pathToFileURL(process.env.GAME_FILE).href }
  : await serve()
const dir = process.env.CAPTURE || '.test-output/upscale'
await mkdir(dir, { recursive: true })
const modes = (process.env.MODES || 'native,quality,performance').split(',')
const width = Number(process.env.WIDTH || 1920),
  height = Math.round((width * 9) / 16)
const samples = Number(process.env.SAMPLES || 120)
const reports = []
const scenarios = {
  apartments: '?scene=apartments',
  panhandle: '?scene=apartments',
  drive: '?scene=sunbreak',
  waterfront: '?scene=sunbreak',
  downtown: '?scene=breakaway&start=second',
  collapse: '?scene=breakaway&start=yard',
}
const errors = []
// Measure only animation callbacks that submitted the main canvas. Never
// force a synchronous readback, encode video or capture a still while timing.
function measure() {
  const raf = window.requestAnimationFrame.bind(window)
  for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
    const original = WebGL2RenderingContext.prototype[name]
    WebGL2RenderingContext.prototype[name] = function (...args){
      if(active && this.canvas===active.canvas && args[0]===this.TRIANGLES){
        const count = name.startsWith('drawArrays') ? args[2] : args[1]
        active.triangles += count * (name.endsWith('Instanced') ? args.at(-1) : 1) / 3
        active.calls++
      }
      return original.apply(this,args)
    }
  }
  const clear = WebGL2RenderingContext.prototype.clear
  let active, query, gl, ext
  WebGL2RenderingContext.prototype.clear = function (...args) {
    if (active && !active.drew && this.canvas === active.canvas) {
      active.drew = true
      if (ext) {
        query = gl.createQuery()
        gl.beginQuery(ext.TIME_ELAPSED_EXT, query)
      }
    }
    return clear.apply(this, args)
  }
  window.requestAnimationFrame = (fn) =>
    raf((time) => {
      if (!window.sample) return fn(time)
      const s = (active = window.sample)
      s.drew = false; s.triangles=0; s.calls=0
      try {
        fn(time)
      } finally {
        active = null
        if (query) {
          gl.endQuery(ext.TIME_ELAPSED_EXT)
          s.wait.push(query)
          query = null
        }
        if (s.drew) {
          s.frames.push(time);s.counts.push(s.triangles);s.draws.push(s.calls)
          if (ext && gl.getParameter(ext.GPU_DISJOINT_EXT)) s.disjoint = true
          while (s.wait.length && gl.getQueryParameter(s.wait[0], gl.QUERY_RESULT_AVAILABLE)) {
            const q = s.wait.shift()
            s.gpu.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6)
            gl.deleteQuery(q)
          }
          if (s.duration ? time - s.frames[0] >= s.duration : s.frames.length > s.n) {
            for (const q of s.wait) gl.deleteQuery(q)
            const e = gl.getExtension('WEBGL_debug_renderer_info')
            const renderer = e
              ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL)
              : gl.getParameter(gl.RENDERER)
            window.sample = null
            s.done({
              frames: s.frames, counts:s.counts, draws:s.draws,
              gpu: s.disjoint ? [] : s.gpu,
              renderer,
              output: [gl.drawingBufferWidth, gl.drawingBufferHeight],
              ...s.canvas.dataset,
            })
          }
        }
      }
    })
  window.startSample = ({ n, duration }) =>
    new Promise((done, fail) => {
      const canvas = document.querySelector('canvas.bw-world,.street>canvas')
      gl = canvas.getContext('webgl2')
      ext = gl.getExtension('EXT_disjoint_timer_query_webgl2')
      const timeout = setTimeout(() => fail(new Error('No rendered frames')), 45000)
      window.sample = {
        canvas,
        frames: [],counts:[],draws:[],
        gpu: [],
        wait: [],
        n,
        duration,
        done: (data) => {
          clearTimeout(timeout)
          done(data)
        },
      }
    })
}
const round = (n) => Math.round(n * 100) / 100
const percentile = (a, p) =>
  a.length ? round(a.toSorted((x, y) => x - y)[Math.ceil(a.length * p) - 1]) : null
try {
  for (const name of (process.env.SCENES || 'waterfront,downtown,drive,collapse').split(',')) {
    for (const mode of modes) {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
      page.on('pageerror', (e) => {
        errors.push(e.message)
        console.error(e)
      })
      page.on('console', (m) => {
        if (m.type() === 'error') {
          errors.push(m.text())
          console.error(m.text().slice(0, 1200))
        }
      })
      await page.addInitScript(measure)
      if (name === 'panhandle') await page.addInitScript(() => {
        const place = 'street~184064~-336450'
        const street = {
          lead: 2, place, step: 1, x: -2690, z: -214, yaw: 1.731,
          eyes: false, route: '', mode: 'foot', metre: 0,
        }
        const run = { first: 2, steps: ['road:car:10147:' + place], street }
        localStorage.setItem('meanwhile.sf/v1/bench', JSON.stringify({
          key: 'bench', label: 'Imani', lead: 2, time: 476, updated: Date.now(), run,
        }))
      })
      await page.goto(url + scenarios[name] + '&upscale=' + mode)
      const canvas = page.locator('canvas.bw-world[data-ready],.street>canvas[data-ready]')
      await canvas.waitFor({ timeout: 40000 })
      if (name === 'panhandle') assert.equal(await page.locator('.street').getAttribute('data-x'), '-2690.00')
      await page.keyboard.press('h')
      await page.waitForTimeout(2300)
      if (name === 'collapse') {
        await page.keyboard.press('g')
        await page.keyboard.down('r')
      }
      if (name === 'drive') await page.keyboard.down('w')
      const timing = page.evaluate((o) => window.startSample(o), {
        n: samples,
        duration: name === 'collapse' ? 13500 : name === 'drive' ? 2500 : 0,
      })
      if (name === 'collapse') {
        await page.waitForTimeout(1450)
        await page.keyboard.up('r')
        await page.keyboard.press('v')
      }
      const { counts,draws, frames, gpu, output, renderer, internal, upscale, fragments, topple } = await timing
      if (name === 'drive') await page.keyboard.up('w')
      const dt = frames.slice(1).map((t, i) => t - frames[i])
      const result = {
        name,
        mode,
        renderer,
        output,
        internal,
        upscale,
        fragments,
        topple,
        fps: round((dt.length * 1000) / (frames.at(-1) - frames[0])),
        median: percentile(dt, 0.5),
        p95: percentile(dt, 0.95),
        gpu: percentile(gpu, 0.5),
        queries: gpu.length, triangles:percentile(counts,.5), calls:percentile(draws,.5),
      }
      console.log(result)
      reports.push({ ...result, dt, gpuMs: gpu })
      await page.screenshot({ path: dir + '/' + name + '-' + mode + '.png' })
      await writeFile(dir + '/results.json', JSON.stringify(reports, null, 2))
      await page.close()
      assert.deepEqual(errors, [])
      if (name === 'collapse') assert.ok(+fragments > 0 && +topple > 30, 'Tower did not fall')
      if (mode !== 'original') {
        assert.deepEqual(output, [width, height])
        assert.equal(mode, upscale)
        const k = { native: 1, quality: 1.5, balanced: 1.7, performance: 2 }[mode]
        assert.equal(internal, output.map((x) => Math.round(x / k)).join('×'))
      }
    }
  }
} finally {
  await browser.close()
  server?.close()
}
