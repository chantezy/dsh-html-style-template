// 画廊 UI 的本地静态服务器，仅用于 headless Chrome 截图/冒烟。
// 用法：node test/serve.mjs [port]
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const port = Number(process.argv[2] || 5899)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8'
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1')
    let path = decodeURIComponent(url.pathname)
    if (path.startsWith('/plugins/html-style-template/')) {
      path = path.slice('/plugins/html-style-template/'.length)
      path = join(root, path)
    } else {
      path = join(root, path)
    }
    const full = normalize(path)
    if (!full.startsWith(root)) { res.writeHead(403).end('forbidden'); return }
    const buf = await readFile(full)
    res.writeHead(200, { 'content-type': types[extname(full)] || 'application/octet-stream', 'cache-control': 'no-store' })
    res.end(buf)
  } catch (error) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
    res.end('not found: ' + req.url)
  }
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port + '/test/gallery-harness.html'))
