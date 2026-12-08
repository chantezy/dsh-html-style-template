import { readFileSync, writeFileSync, unlinkSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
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
const slug = process.argv[2] || 'capsule'
const harness = readFileSync(join(here, 'inspect-harness.html'), 'utf8').replace('window.__TEST_CONTENT__ || {}', JSON.stringify(content))
const harnessPath = join(here, 'inspect-' + slug + '.html')
writeFileSync(harnessPath, harness)
let dom = ''
const profile = '/tmp/hst-inspect-' + slug
rmSync(profile, { recursive: true, force: true })
try {
  dom = execFileSync(chrome, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run',
    '--user-data-dir=' + profile, '--virtual-time-budget=12000', '--dump-dom',
    'file://' + harnessPath + '?slug=' + slug
  ], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 45000, killSignal: 'SIGKILL', stdio: ['ignore', 'pipe', 'pipe'] })
} catch (error) { dom = (error.stdout || '') + (error.stderr || '') }
try { unlinkSync(harnessPath) } catch (e) {}
const m = dom.match(/<textarea id="out"[^>]*>([\s\S]*?)<\/textarea>/)
if (!m) { console.error('NO OUTPUT', dom.slice(-800)); process.exit(1) }
const raw = m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
if (/^ERROR/.test(raw)) { console.error(raw); process.exit(1) }
const data = JSON.parse(raw)
console.log('LAYOUTS', data.layouts)
console.log('PLAN', data.plan)
console.table(data.slides)
