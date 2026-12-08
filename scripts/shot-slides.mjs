// 用 Chrome DevTools Protocol 批量截取每套幻灯片模板的每一页缩略图。
// 用法：node scripts/shot-slides.mjs [slug ...]
// 输出：assets/thumbs/slides/<slug>/01.webp ...（320×180 WEBP）
import { spawn, execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const PORT = 9339
const profile = '/tmp/hst-slideshot-profile'
const pngDir = '/tmp/hst-slides-png'

const args = process.argv.slice(2)
const index = JSON.parse(execFileSync('node', ['-e', 'process.stdout.write(JSON.stringify(require("./templates/index.json")))'], { cwd: root }))
let slugs = args.length ? args : index.templates.map((t) => t.slug)

rmSync(pngDir, { recursive: true, force: true })
mkdirSync(pngDir, { recursive: true })
rmSync(profile, { recursive: true, force: true })

const chrome = spawn(CHROME, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run',
  '--hide-scrollbars', '--mute-audio', '--disable-extensions',
  '--remote-debugging-port=' + PORT, '--user-data-dir=' + profile,
  '--window-size=1920,1080', 'about:blank'
], { stdio: ['ignore', 'ignore', 'ignore'] })

async function waitPort() {
  for (let i = 0; i < 100; i++) {
    try {
      const res = await fetch('http://127.0.0.1:' + PORT + '/json/version')
      if (res.ok) return
    } catch (e) {}
    await sleep(100)
  }
  throw new Error('chrome devtools port not ready')
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

let seq = 0
const pending = new Map()
function connect(url) {
  return new Promise((resolveP, rejectP) => {
    const ws = new WebSocket(url)
    ws.onopen = () => {
      const send = (method, params) => new Promise((res, rej) => {
        const id = ++seq
        pending.set(id, { res, rej })
        ws.send(JSON.stringify({ id, method, params: params || {} }))
      })
      ws.onmessage = (ev) => {
        const m = JSON.parse(ev.data)
        if (m.id && pending.has(m.id)) {
          const p = pending.get(m.id)
          pending.delete(m.id)
          m.error ? p.rej(new Error(m.error.message)) : p.res(m.result)
        }
      }
      resolveP(send)
    }
    ws.onerror = (e) => rejectP(new Error('ws error'))
  })
}

function freshTarget() {
  return fetch('http://127.0.0.1:' + PORT + '/json/new?about:blank', { method: 'PUT' }).then((r) => r.json())
}

async function shootSlug(slug) {
  const target = await freshTarget()
  const send = await connect(target.webSocketDebuggerUrl)
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false })
  const url = 'file://' + resolve(root, 'test/slide-harness.html') + '?slug=' + encodeURIComponent(slug)
  await send('Page.navigate', { url })
  // 等待 harness 就绪
  let ready = false
  for (let i = 0; i < 120; i++) {
    await sleep(250)
    const r = await send('Runtime.evaluate', { expression: 'window.__ready === true', returnByValue: true })
    if (r.result && r.result.value === true) { ready = true; break }
  }
  const cres = await send('Runtime.evaluate', { expression: 'window.__count()', returnByValue: true })
  const count = (cres.result && cres.result.value) || 0
  if (!ready || !count) {
    console.log(slug + ': harness not ready (ready=' + ready + ' count=' + count + ')')
    await fetch('http://127.0.0.1:' + PORT + '/json/close/' + target.id)
    return 0
  }
  const dir = resolve(root, 'assets/thumbs/slides', slug)
  mkdirSync(dir, { recursive: true })
  for (let i = 0; i < count; i++) {
    await send('Runtime.evaluate', { expression: 'window.__go(' + i + ')' })
    await sleep(520)
    const shot = await send('Page.captureScreenshot', { format: 'png' })
    writeFileSync(pngDir + '/' + slug + '__' + String(i + 1).padStart(2, '0') + '.png', Buffer.from(shot.data, 'base64'))
  }
  await fetch('http://127.0.0.1:' + PORT + '/json/close/' + target.id)
  console.log(slug + ': ' + count + ' slides')
  return count
}

try {
  await waitPort()
  let total = 0
  for (const slug of slugs) total += await shootSlug(slug)
  console.log('captured ' + total + ' slides for ' + slugs.length + ' templates')
} finally {
  chrome.kill('SIGTERM')
}

// 把 PNG 缩放成 320×180 WEBP
try {
  execFileSync(process.env.HST_PYTHON || 'python3', ['-c', `
import glob, os
from PIL import Image
root = ${JSON.stringify(resolve(root, 'assets/thumbs/slides'))}
for path in glob.glob('/tmp/hst-slides-png/*.png'):
    name = os.path.basename(path)
    slug, num = name.split('__', 1)
    outdir = os.path.join(root, slug)
    im = Image.open(path).convert('RGB').resize((320, 180), Image.LANCZOS)
    out = os.path.join(outdir, num.replace('.png', '.webp'))
    im.save(out, 'WEBP', quality=74, method=6)
print('webp ok')
`], { stdio: 'inherit' })
} catch (e) {
  console.error('resize failed:', e.message)
}
