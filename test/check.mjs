// 静态冒烟测试：不启动浏览器，检查构建产物、模板数据、资源文件是否齐全。
// 用法：node test/check.mjs（先跑 node build.mjs）
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import assert from 'node:assert/strict'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const deckIndex = JSON.parse(readFileSync(join(root, 'templates/index.json'), 'utf8')).templates
const dirSlugs = (dir) => readdirSync(join(root, dir)).filter((n) => !n.startsWith('.') && statSync(join(root, dir, n)).isDirectory())
const expectedDeck = deckIndex.length
const expectedLanding = dirSlugs('templates-landing').length
const expectedMotion = dirSlugs('templates-motion').length
const expectedTotal = expectedDeck + expectedLanding + expectedMotion

// 1. client.js 结构与关键标记
const client = readFileSync(join(root, 'client.js'), 'utf8')
for (const marker of [
  'window.__ModuleLoader__.load',
  'window.__HST_FILL__',
  'var TEMPLATES',
  'var TEMPLATE_HTML',
  'hg-grid',
  'hg-remix',
  'hg-rail',
  'PreviewModal',
  'ComposeModal',
  'downloadHtml',
  'function editorCss'
]) {
  assert.ok(client.includes(marker), 'client.js 缺少标记: ' + marker)
}
assert.ok(!client.includes('buildDeckDocument'), 'client.js 仍残留旧编辑器代码')
assert.ok(!client.includes('capsule-nocturne'), 'client.js 仍残留旧风格代码')

// 2. 模板数据
const sandbox = { console }
vm.createContext(sandbox)
vm.runInContext(readFileSync(join(root, 'src/05-data.js'), 'utf8'), sandbox, { filename: '05-data.js' })
const templates = sandbox.TEMPLATES
const htmlMap = sandbox.TEMPLATE_HTML
const sources = sandbox.TEMPLATE_SOURCES
assert.ok(Array.isArray(templates), 'TEMPLATES 不是数组')
assert.equal(templates.length, expectedTotal, '模板数量应为 ' + expectedTotal + '，实际 ' + templates.length)
assert.equal(Object.keys(htmlMap).length, expectedTotal, 'TEMPLATE_HTML 数量应为 ' + expectedTotal)
assert.ok(Array.isArray(sources) && sources.length >= 8, 'TEMPLATE_SOURCES 异常')

const slugs = new Set()
let deckCount = 0
let slideTotal = 0
let landingCount = 0
let motionCount = 0
for (const t of templates) {
  assert.ok(t.slug && !slugs.has(t.slug), 'slug 重复或缺失: ' + t.slug)
  slugs.add(t.slug)
  assert.ok(t.name && t.tagline, t.slug + ' 缺少 name/tagline')
  assert.ok(['light', 'dark', 'mixed'].includes(t.scheme), t.slug + ' scheme 异常: ' + t.scheme)
  assert.ok(t.kind === 'deck' || t.kind === 'landing' || t.kind === 'motion', t.slug + ' kind 异常: ' + t.kind)
  assert.ok(Array.isArray(t.styles) && t.styles.length >= 1, t.slug + ' 缺少 styles 分类')
  assert.ok(t.source && t.source.name && t.source.license, t.slug + ' 缺少 source')
  if (t.kind !== 'motion' && !t.source.original) assert.ok(t.source.url, t.slug + ' 缺少 source.url')
  const html = htmlMap[t.slug]
  assert.equal(typeof html, 'string', t.slug + ' 缺少 TEMPLATE_HTML')
  assert.ok(html.length > 1000, t.slug + ' 模板 HTML 过短')
  if (t.kind === 'deck') {
    deckCount++
    assert.ok(t.slide_count > 0, t.slug + ' slide_count 异常')
    assert.ok(Array.isArray(t.palette) && t.palette.length >= 2, t.slug + ' palette 异常')
    const slideDir = join(root, 'assets/thumbs/slides', t.slug)
    const slideShots = existsSync(slideDir) ? readdirSync(slideDir).filter((f) => /^\d{2}\.webp$/.test(f)) : []
    assert.equal(slideShots.length, t.slide_count, t.slug + ' 逐页缩略图数量应为 ' + t.slide_count + '，实际 ' + slideShots.length)
    slideTotal += slideShots.length
    assert.ok(!/<script[^>]*\bdeck-stage\.js[^>]*><\/script>/i.test(html), t.slug + ' 仍有未内联的 deck-stage.js 外链')
  } else {
    if (t.kind === 'motion') motionCount++
    else landingCount++
    assert.ok(t.entry === 'index.html' || t.slide_count >= 1, t.slug + ' 页面 entry 异常')
    assert.ok(!/<link[^>]+href=["'](?!data:|https?:|\/\/)[^"']+\.css/i.test(html), t.slug + ' 仍有未内联的本地 CSS 外链')
    assert.ok(!/<img[^>]+src=["'](?!data:|https?:|\/\/)[^"']+\.(png|jpe?g|webp|svg)/i.test(html), t.slug + ' 仍有未内联的本地图片')
  }
}
assert.equal(deckCount, expectedDeck, '幻灯片数量应为 ' + expectedDeck + '，实际 ' + deckCount)
assert.equal(landingCount, expectedLanding, '落地页数量应为 ' + expectedLanding + '，实际 ' + landingCount)
assert.equal(motionCount, expectedMotion, '动效数量应为 ' + expectedMotion + '，实际 ' + motionCount)

// 3. 缩略图
const thumbDir = join(root, 'assets/thumbs')
const thumbs = readdirSync(thumbDir).filter((f) => f.endsWith('.webp'))
assert.equal(thumbs.length, expectedTotal, '缩略图数量应为 ' + expectedTotal + '，实际 ' + thumbs.length)
for (const t of templates) {
  assert.ok(existsSync(join(thumbDir, t.slug + '.webp')), t.slug + ' 缺少缩略图')
  assert.ok(statSync(join(thumbDir, t.slug + '.webp')).size > 1000, t.slug + ' 缩略图过小')
}

// 4. 包配置
assert.equal(pkg.exports['./assets/*'], './assets/*', 'package.json 缺少 assets 导出')
assert.ok(pkg.files.includes('assets'), 'package.json files 缺少 assets')
assert.equal(pkg.dsh.client.immediately, true, 'dsh.client.immediately 应为 true')

console.log('check.mjs OK — ' + deckCount + ' 套幻灯片 + ' + landingCount + ' 套落地页 + ' + motionCount + ' 套动效 / ' + thumbs.length + ' 张封面缩略图 / ' + slideTotal + ' 张逐页缩略图 / client.js ' + client.length + ' bytes')
