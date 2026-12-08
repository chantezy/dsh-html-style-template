import { readFileSync, writeFileSync, mkdirSync, unlinkSync, rmSync, readdirSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const outDir = join(here, 'out')
mkdirSync(outDir, { recursive: true })

const content = {
  title: 'Open Design',
  subtitle: '开源的、本地的 Agent-native 设计平台',
  tag: 'SEED ROUND · APACHE-2.0',
  meta: '2026 · 种子轮',
  body: [
    '## 问题',
    '设计工具被少数厂商锁定，团队每年为席位付费，资产却无法在本地运行。',
    '- 订阅成本每年增长 30%',
    '- 设计资产被锁在云端',
    '- 模型与数据无法私有化',
    '## 产品',
    '一个开源的设计引擎：模型、模板和数据都留在本地，Agent 直接产出可交付的设计稿。',
    '- 本地推理，零数据外传',
    '- 模板即代码，团队可复用',
    '- 一条命令导出 HTML',
    '## 商业模式',
    '开源核心免费，企业版按团队规模收费。',
    '## 进展',
    '已有 12 家设计团队在用，ARR 达到 $180K。'
  ].join('\n'),
  footer: 'hello@open-design.dev',
  closing: '一起把设计还给创作者',
  quote: '设计工具不应该成为创作者的牢笼。'
}

const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const deckSlugs = JSON.parse(readFileSync(join(root, 'templates/index.json'), 'utf8')).templates.filter(t => { try { return !JSON.parse(readFileSync(join(root, 'templates', t.slug, 'template.json'), 'utf8')).custom } catch { return true } }).map(t => t.slug)
const landingDir = join(root, 'templates-landing')
const landingSlugs = existsSync(landingDir)
  ? readdirSync(landingDir).filter(name => existsSync(join(landingDir, name, 'template.json')))
  : []
const motionDir = join(root, 'templates-motion')
const motionSlugs = existsSync(motionDir)
  ? readdirSync(motionDir).filter(name => existsSync(join(motionDir, name, 'template.json')))
  : []
const wanted = process.argv.slice(2)
const slugs = wanted.length
  ? wanted
  : deckSlugs.concat(landingSlugs).concat(motionSlugs).filter(slug => !(slug === '--landing' || slug === '--deck' || slug === '--motion'))
if (wanted.length === 1 && wanted[0] === '--landing') slugs.splice(0, slugs.length, ...landingSlugs)
if (wanted.length === 1 && wanted[0] === '--deck') slugs.splice(0, slugs.length, ...deckSlugs)
if (wanted.length === 1 && wanted[0] === '--motion') slugs.splice(0, slugs.length, ...motionSlugs)

const failed = []
for (const slug of slugs) {
  const isLanding = landingSlugs.indexOf(slug) >= 0
  const isMotion = motionSlugs.indexOf(slug) >= 0
  const payload = Object.assign({}, content, isLanding ? { kind: 'landing' } : (isMotion ? { kind: 'motion' } : {}))
  if (isLanding) {
    try {
      const meta = JSON.parse(readFileSync(join(landingDir, slug, 'template.json'), 'utf8'))
      if (meta.captured) payload.captured = true
    } catch {}
  }
  const harness = readFileSync(join(here, 'fill-harness.html'), 'utf8')
    .replace('window.__TEST_CONTENT__ || {}', JSON.stringify(payload))
  const harnessPath = join(here, 'harness-' + slug + '.html')
  writeFileSync(harnessPath, harness)
  const profile = '/tmp/hst-chrome-' + slug
  let dom = ''
  for (let attempt = 1; attempt <= 2; attempt++) {
    // 上一次跑挂掉可能留下 profile 锁，重试前清掉，避免 Chrome 卡在恢复对话框。
    rmSync(profile, { recursive: true, force: true })
    try {
      dom = execFileSync(chrome, [
        '--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run',
        '--user-data-dir=' + profile,
        '--virtual-time-budget=12000',
        '--dump-dom',
        'file://' + harnessPath + '?slug=' + slug
      ], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 45000, killSignal: 'SIGKILL', stdio: ['ignore', 'pipe', 'pipe'] })
      break
    } catch (error) {
      dom = (error.stdout || '') + (error.stderr || '')
      if (error.killed || error.signal) dom = 'TIMEOUT ' + dom
    }
  }
  try { unlinkSync(harnessPath) } catch (e) {}
  const m = dom.match(/<textarea id="out"[^>]*>([\s\S]*?)<\/textarea>/)
  if (!m) {
    console.error(slug, 'NO OUTPUT', dom.slice(-500))
    continue
  }
  const html = m[1]
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
  const outPath = join(outDir, slug + '.html')
  writeFileSync(outPath, html)
  const ok = !/^ERROR/.test(html)
  const hasTitle = isMotion || html.indexOf(content.title) >= 0
  if (!ok || !hasTitle) failed.push(slug + (ok ? ' 缺少标题' : ' 生成失败'))
  console.log(slug.padEnd(20), ok ? String(html.length).padStart(7) + ' bytes' : html.slice(0, 200))
}

if (failed.length) {
  console.error('\nFAILED (' + failed.length + '): ' + failed.join(', '))
  process.exitCode = 1
} else {
  console.log('\nall ' + slugs.length + ' templates OK')
}
