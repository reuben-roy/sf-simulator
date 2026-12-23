import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.bin': 'application/octet-stream',
}
const web = new URL('../dist/web/', import.meta.url)

export async function serve(port = 0, root = web) {
  await stat(new URL('index.html', root))
  const cache = new Map()
  async function load(name) {
    const path = new URL(name, root)
    const info = await stat(path)
    const etag = 'W/"' + info.size + '-' + info.mtimeMs + '"'
    if (cache.get(name)?.etag === etag) return cache.get(name)
    const body = await readFile(path)
    const compressed =
      /\.(css|html|js)$/.test(name) && gzipSync(body, { level: 4 })
    const entry = { etag, body, compressed }
    cache.set(name, entry)
    return entry
  }
  const server = createServer(async (req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end()
      return
    }
    const path = req.url.split('?')[0]
    const name = path === '/' ? 'index.html' : path.slice(1)
    const type = types[extname(name)]
    if (!type || !/^\/[\w.-]*$/.test(path)) {
      res.writeHead(404).end()
      return
    }
    try {
      const data = await load(name)
      res.setHeader('Content-Type', type)
      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Cache-Control', 'no-cache')
      res.setHeader('ETag', data.etag)
      res.setHeader('Vary', 'Accept-Encoding')
      if (req.headers['if-none-match'] === data.etag) {
        res.writeHead(304).end()
        return
      }
      const gzip =
        data.compressed &&
        /(^|,)\s*gzip\s*(,|$)/.test(req.headers['accept-encoding'] ?? '')
      const body = gzip ? data.compressed : data.body
      if (gzip) res.setHeader('Content-Encoding', 'gzip')
      res.setHeader('Content-Length', body.length)
      res.end(req.method === 'GET' ? body : undefined)
    } catch (error) {
      res.writeHead(error.code === 'ENOENT' ? 404 : 500).end()
    }
  })
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, '127.0.0.1', resolve)
  })
  return { server, url: 'http://127.0.0.1:' + server.address().port + '/' }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { url } = await serve(Number(process.env.PORT || 4173))
  console.log('Play Meanwhile, SF at ' + url + '  ·  Ctrl+C to stop')
}
