// 把 templates/（幻灯片）和 templates-landing/（落地页）里 vendor 进来的上游模板
// 编译成客户端数据模块 src/05-data.js。
//
// 幻灯片：内联 deck-stage.js。
// 落地页：内联本地 CSS / JS / 图片，保证单文件 HTML 不依赖模板目录。
//
// 用法：node scripts/build-data.mjs
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, extname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const tplRoot = join(root, 'templates')
const landingRoot = join(root, 'templates-landing')
const motionRoot = join(root, 'templates-motion')
const index = JSON.parse(readFileSync(join(tplRoot, 'index.json'), 'utf8'))

// 模板的「加入时间」：优先 template.json 的 addedAt，否则用模板目录的创建时间（macOS birthtime）。
// 首页「全部」按这个时间倒序排列，新收录的模板会出现在最前面。
function addedAtOf(dir, meta) {
  if (meta && meta.addedAt) {
    const t = Date.parse(meta.addedAt)
    if (!Number.isNaN(t)) return t
  }
  try {
    const st = statSync(dir)
    return st.birthtimeMs || st.mtimeMs || 0
  } catch {
    return 0
  }
}

const MIME = {
  '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf'
}

function arr(value) {
  if (Array.isArray(value)) return value.slice()
  if (typeof value === 'string' && value.trim()) return value.split(/[、,，/]/).map(function (s) { return s.trim() }).filter(Boolean)
  return []
}

// 设计风格标签：参考 design.style 的设计运动命名，为每套模板指定一个主风格。
const STYLE_TAGS = ['极简', '杂志', '复古', '大胆', '科技']

// 设计运动名 → 对外 5 个大类。运动名只用于内部分析，不再直接展示。
const STYLE_BROAD = {
  瑞士国际主义: '极简',
  中世纪现代: '复古',
  装饰艺术: '复古',
  新浪潮: '大胆',
  构成主义: '大胆',
  新粗野主义: '大胆',
  Y2K: '科技',
  孟菲斯: '大胆',
  达达: '大胆'
}

// lanshu 原版模板风格差异大，按原版名称单独校准。
const ORIG_TAG = {
  'orig-swiss-2': '极简',
  'orig-editorial': '杂志',
  'orig-aurora': '科技',
  'orig-brutalism': '大胆',
  'orig-luxury': '大胆',
  'orig-bauhaus': '大胆',
  'orig-consulting': '杂志',
  'orig-oriental': '极简',
  'orig-organic': '复古',
  'orig-masterplan': '科技',
  'orig-morph': '科技',
  'orig-generative': '科技',
  'orig-cinematic': '科技',
  'orig-live-model': '科技',
  'orig-kinetic': '大胆',
  'orig-spatial': '科技',
  'orig-terminal': '科技',
  'orig-riso': '复古',
  'orig-collage': '大胆',
  'orig-globe': '杂志',
  'orig-academic': '杂志',
  'orig-bento': '极简',
  'orig-chalkboard': '复古',
  'orig-chat': '科技',
  'orig-pixel': '科技',
  'orig-newspaper': '杂志',
  'orig-blueprint': '科技',
  'orig-official': '极简',
  'orig-metro': '极简',
  'orig-comic': '大胆'
}

// 逐模板指定主风格（51 套）。显式表比关键词推断更准，后续新增模板可继续追加。
const STYLE_BY_SLUG = {
  '8-bit-orbit': 'Y2K',
  'biennale-yellow': '新浪潮',
  'block-frame': '新粗野主义',
  'blue-professional': '瑞士国际主义',
  'bold-poster': '构成主义',
  'broadside': '新浪潮',
  'capsule': '孟菲斯',
  'cartesian': '瑞士国际主义',
  'cobalt-grid': '瑞士国际主义',
  'coral': '孟菲斯',
  'creative-mode': '构成主义',
  'daisy-days': '孟菲斯',
  'editorial-forest': '瑞士国际主义',
  'editorial-tri-tone': '装饰艺术',
  'emerald-editorial': '装饰艺术',
  'grove': '中世纪现代',
  'long-table': '中世纪现代',
  'mat': '中世纪现代',
  'monochrome': '瑞士国际主义',
  'neo-grid-bold': '新粗野主义',
  'peoples-platform': '构成主义',
  'pin-and-paper': '达达',
  'pink-script': '装饰艺术',
  'playful': '孟菲斯',
  'raw-grid': '新粗野主义',
  'retro-windows': 'Y2K',
  'retro-zine': '达达',
  'sakura-chroma': '孟菲斯',
  'scatterbrain': '达达',
  'signal': '瑞士国际主义',
  'soft-editorial': '瑞士国际主义',
  'stencil-tablet': '新浪潮',
  'studio': '构成主义',
  'vellum': '瑞士国际主义',
  'launch-kit': 'Y2K',
  'simplest-startup': '瑞士国际主义',
  'startbootstrap-wonder': '中世纪现代',
  'uisual-align': '瑞士国际主义',
  'uisual-curve': '瑞士国际主义',
  'uisual-flow': '瑞士国际主义',
  'uisual-grid': '瑞士国际主义',
  'uisual-layer': '瑞士国际主义',
  'uisual-line': '新浪潮',
  'uisual-point': '瑞士国际主义',
  'uisual-space': '瑞士国际主义',
  'case-belle': '装饰艺术',
  'case-calcom': '瑞士国际主义',
  'case-nooc': '新浪潮',
  'case-plane': '瑞士国际主义',
  'case-qiaomu': '新浪潮',
  'case-twenty': '瑞士国际主义',
  'bm-open-design-landing': '新浪潮',
  'bm-kami-landing': '瑞士国际主义',
  'bm-highlighter-markup': '达达',
  'bm-nota-wearable': 'Y2K',
  'bm-manga-panel': '达达',
  'bm-noctua-night-owl': '构成主义',
  'bm-harbor-glass': 'Y2K',
  'bm-voltage-arena': 'Y2K',
  'bm-orbit-bento': '瑞士国际主义',
  'bm-pebble-math': '孟菲斯',
  'bm-grid-days': '瑞士国际主义',
  'bm-confetti-co': '孟菲斯',
  'bm-hearth-neumorphism': '中世纪现代',
  'bm-tide-table': '新浪潮',
  'bm-shipit-terminal': 'Y2K',
  'bm-harbor-gazette': '新浪潮',
  'motion-glow-border': 'Y2K',
  'motion-pointer-trail': 'Y2K',
  'motion-css-loader': '瑞士国际主义',
  'motion-marquee-loop': '新浪潮',
  'motion-scroll-reveal': '瑞士国际主义',
  'motion-shader-orb': 'Y2K',
}

const STYLE_RULES = {
  瑞士国际主义: ['swiss', 'international', 'grid', 'helvetica', 'grotesk', 'clean', 'minimal', 'editorial', 'neutral', 'structured', '瑞士', '网格', '极简', '编辑'],
  新浪潮: ['new-wave', 'typography', 'type-led', 'poster', 'magazine', 'newspaper', 'literary', 'editorial', '大字', '排版', '海报', '编辑', '杂志'],
  中世纪现代: ['mid-century', 'midcentury', 'retro', 'warm', 'organic', 'vintage', 'print', '中世纪', '复古', '暖', '印刷'],
  构成主义: ['constructivist', 'bold', 'loud', 'punchy', 'activist', 'graphic', 'red', 'black', 'poster', '构成', '大胆', '高对比', '海报'],
  Y2K: ['y2k', 'retro-tech', 'cyberpunk', 'pixel', 'neon', 'digital', 'tech', 'geeky', '千禧', '像素', '霓虹', '科技'],
  装饰艺术: ['art-deco', 'deco', 'luxe', 'elegant', 'classical', 'ornate', 'gold', '装饰', '优雅', '奢华', '古典'],
  孟菲斯: ['memphis', 'playful', 'candy', 'colorful', 'geometric', 'fun', 'cheerful', '孟菲斯', '活泼', '糖果', '几何'],
  达达: ['dada', 'collage', 'zine', 'handmade', 'crafted', 'raw', 'lo-fi', 'underground', '达达', '拼贴', '手作'],
  新粗野主义: ['brutalist', 'neo-brutal', 'raw', 'bold', 'hard-shadow', 'black-border', '粗野', '黑框', '硬阴影']
}

// 每套模板可以同时命中多个风格标签；主风格显式指定，次风格优先按元数据关键词补充，
// 不足时从「相近运动」里补，保证列表卡片至少有两个分类标签。
const STYLE_NEIGHBORS = {
  瑞士国际主义: ['新浪潮', '构成主义'],
  新浪潮: ['瑞士国际主义', '构成主义'],
  中世纪现代: ['装饰艺术', '新浪潮'],
  构成主义: ['新浪潮', '新粗野主义'],
  Y2K: ['孟菲斯', '新粗野主义'],
  装饰艺术: ['中世纪现代', '新浪潮'],
  孟菲斯: ['Y2K', '中世纪现代'],
  达达: ['新粗野主义', '孟菲斯'],
  新粗野主义: ['构成主义', '达达']
}

function styleText(meta) {
  return []
    .concat(arr(meta.styles))
    .concat(arr(meta.mood))
    .concat(arr(meta.tone))
    .concat(arr(meta.occasion))
    .concat([meta.tagline, meta.best_for].filter(Boolean))
    .join(' ')
    .toLowerCase()
}

function stylesOf(meta) {
  const primary = STYLE_BY_SLUG[meta.slug]
  const text = styleText(meta)
  const out = []
  const movements = Object.keys(STYLE_RULES)
  const add = function (tag) { if (tag && out.indexOf(tag) < 0) out.push(tag) }
  // 显式写在 template.json 里的风格优先，避免被关键词推断覆盖。
  arr(meta.styles).forEach(function (tag) { if (movements.indexOf(tag) >= 0) add(tag) })
  if (primary) add(primary)
  movements.forEach(function (tag) {
    if (out.length >= 3) return
    if (STYLE_RULES[tag].some(function (k) { return text.indexOf(k.toLowerCase()) >= 0 })) add(tag)
  })
  const base = primary || out[0] || '瑞士国际主义'
  ;(STYLE_NEIGHBORS[base] || []).forEach(function (tag) { if (out.length < 2) add(tag) })
  if (!out.length) add(base)
  // 每套只给一个最可信的大类，避免出现互相矛盾的组合。
  if (ORIG_TAG[meta.slug]) return [ORIG_TAG[meta.slug]]
  const lead = primary || out[0]
  return [STYLE_BROAD[lead] || '极简']
}

function dataUri(file) {
  const buf = readFileSync(file)
  const mime = MIME[extname(file).toLowerCase()] || 'application/octet-stream'
  return `data:${mime};base64,${buf.toString('base64')}`
}

function inlineCssUrls(css, dir) {
  return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi, (all, q, ref) => {
    if (/^(https?:|data:|\/\/|#)/i.test(ref)) return all
    const clean = ref.replace(/[?#].*$/, '')
    const file = join(dir, clean)
    try {
      return `url("${dataUri(file)}")`
    } catch {
      return all
    }
  })
}

function inlineLocalAssets(html, dir) {
  // 链接：本地 stylesheet 内联为 <style>，其余本地链接（favicon / canonical / og）去掉。
  html = html.replace(/<link\b[^>]*>/gi, (all) => {
    const href = (all.match(/\bhref\s*=\s*["']([^"']+)["']/i) || [])[1]
    if (!href || /^(https?:|\/\/|data:)/i.test(href)) return all
    if (!/stylesheet/i.test(all)) return ''
    try {
      return `<style>\n${inlineCssUrls(readFileSync(join(dir, href), 'utf8'), dir)}\n</style>`
    } catch {
      return ''
    }
  })
  // 本地脚本内联。
  html = html.replace(/<script\b([^>]*?)\bsrc\s*=\s*["']([^"']+)["']([^>]*)><\/script>/gi, (all, pre, src) => {
    if (/^(https?:|\/\/)/i.test(src)) return all
    try {
      const js = readFileSync(join(dir, src), 'utf8').replace(/<\/script/gi, '<\\/script')
      return `<script>\n${js}\n</script>`
    } catch {
      return ''
    }
  })
  // 本地图片内联为 data URI。
  html = html.replace(/(<(?:img|source)\b[^>]*?\bsrc\s*=\s*["'])([^"']+)(["'])/gi, (all, a, src, b) => {
    if (/^(https?:|\/\/|data:)/i.test(src)) return all
    try {
      return a + dataUri(join(dir, src)) + b
    } catch {
      return all
    }
  })
  return html
}

function inlineStage(html, slug) {
  return html.replace(/<script\s+([^>]*?)\bsrc=["']deck-stage\.js["']([^>]*)>\s*<\/script>/gi, () => {
    const js = readFileSync(join(tplRoot, slug, 'deck-stage.js'), 'utf8')
    return '<script>\n' + js.replace(/<\/script/gi, '<\\/script') + '\n</script>'
  })
}

const out = []
const htmlMap = []
const sources = new Map()

function addSource(src) {
  if (!src || !src.url) return
  if (!sources.has(src.url)) sources.set(src.url, { name: src.name, url: src.url, license: src.license || 'MIT', copyright: src.copyright || '' })
}

// ── 幻灯片 ─────────────────────────────────────────────
for (const item of index.templates) {
  const dir = join(tplRoot, item.slug)
  const meta = JSON.parse(readFileSync(join(dir, 'template.json'), 'utf8'))
  let html = readFileSync(join(dir, 'template.html'), 'utf8')
  html = inlineStage(html, item.slug)
  const palette = Object.entries(meta.palette || {})
    .filter(([k, v]) => /^#[0-9a-f]{3,8}$/i.test(String(v)))
    .map(([k, v]) => ({ name: k, hex: v }))
  const fonts = Array.from(new Set(Object.entries(meta.typography || {}).filter(([k, v]) => k !== 'style' && typeof v === 'string' && v.length > 1 && v.length < 48).map(([, v]) => v)))
  // 以实际截到的逐页缩略图数量为准：上游 index.json 的 slide_count 有几处与真实 .slide 数量不一致。
  let slideCount = meta.slide_count || item.slide_count
  try {
    const shotCount = readdirSync(join(root, 'assets/thumbs/slides', item.slug)).filter((f) => /^\d{2}\.webp$/.test(f)).length
    if (shotCount) slideCount = shotCount
  } catch {}
  const src = meta.source || { name: 'beautiful-html-templates', url: 'https://github.com/zarazhangrui/beautiful-html-templates', license: 'MIT', copyright: 'Copyright (c) 2026 Zara Zhang' }
  addSource(src)
  const compact = {
    slug: item.slug,
    kind: 'deck',
    addedAt: addedAtOf(join(tplRoot, item.slug), meta),
    name: meta.name || item.name,
    tagline: meta.tagline || item.tagline,
    mood: arr(meta.mood || item.mood),
    styles: stylesOf({ kind: 'deck', slug: meta.slug || item.slug, mood: meta.mood || item.mood, tone: meta.tone || item.tone, styles: meta.styles }),
    occasion: meta.occasion || item.occasion || [],
    tone: meta.tone || item.tone || [],
    formality: meta.formality || item.formality,
    density: meta.density || item.density,
    scheme: meta.scheme || item.scheme,
    best_for: meta.best_for || item.best_for,
    slide_count: slideCount,
    custom: !!meta.custom,
    navigation: meta.navigation || '',
    palette,
    fonts,
    source: src,
    bytes: Buffer.byteLength(html, 'utf8')
  }
  out.push(compact)
  htmlMap.push([item.slug, html])
  console.log(`${item.slug.padEnd(20)} deck     ${String(compact.bytes).padStart(7)} bytes  ${compact.palette.length} palette  ${compact.fonts.join('/')}`)
}

// ── 落地页 ─────────────────────────────────────────────
let landingDirs = []
try {
  landingDirs = readdirSync(landingRoot, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort()
} catch {}
for (const slug of landingDirs) {
  const dir = join(landingRoot, slug)
  let meta
  try {
    meta = JSON.parse(readFileSync(join(dir, 'template.json'), 'utf8'))
  } catch {
    continue
  }
  const entry = meta.entry || 'index.html'
  let html = readFileSync(join(dir, entry), 'utf8')
  html = inlineLocalAssets(html, dir)
  html = html.replace(/<title>[^<]*<\/title>/i, '<title>Landing Preview</title>')
  const sections = (html.match(/<section\b/gi) || []).length
  const src = meta.source || { name: 'Unknown', url: '', license: 'MIT' }
  addSource(src)
  const compact = {
    slug,
    kind: 'landing',
    addedAt: addedAtOf(dir, meta),
    entry: 'index.html',
    captured: !!meta.captured,
    name: meta.name || slug,
    tagline: meta.tagline || '',
    mood: arr(meta.mood),
    styles: stylesOf({ kind: 'landing', slug: meta.slug, mood: meta.mood, tone: meta.tone, styles: meta.styles }),
    occasion: meta.occasion || [],
    tone: meta.tone || [],
    formality: meta.formality || 'low',
    density: meta.density || 'medium',
    scheme: meta.scheme || 'light',
    best_for: meta.best_for || '',
    slide_count: sections,
    navigation: '',
    palette: meta.palette || [],
    fonts: meta.fonts || [],
    source: src,
    bytes: Buffer.byteLength(html, 'utf8')
  }
  out.push(compact)
  htmlMap.push([slug, html])
  console.log(`${slug.padEnd(20)} landing  ${String(compact.bytes).padStart(7)} bytes  ${sections} sections  ${src.name}`)
}

// ── 动效 ─────────────────────────────────────────────
let motionDirs = []
try {
  motionDirs = readdirSync(motionRoot, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort()
} catch {}
for (const slug of motionDirs) {
  const dir = join(motionRoot, slug)
  let meta
  try {
    meta = JSON.parse(readFileSync(join(dir, 'template.json'), 'utf8'))
  } catch {
    continue
  }
  const entry = meta.entry || 'index.html'
  let html = readFileSync(join(dir, entry), 'utf8')
  html = inlineLocalAssets(html, dir)
  html = html.replace(/<title>[^<]*<\/title>/i, '<title>Motion Preview</title>')
  const src = meta.source || { name: 'HTML style template', url: '', license: 'MIT' }
  addSource(src)
  const compact = {
    slug,
    kind: 'motion',
    addedAt: addedAtOf(dir, meta),
    entry: 'index.html',
    captured: false,
    name: meta.name || slug,
    tagline: meta.tagline || '',
    mood: arr(meta.mood),
    styles: stylesOf({ kind: 'motion', slug: meta.slug, mood: meta.mood, tone: meta.tone, styles: meta.styles }),
    occasion: meta.occasion || [],
    tone: meta.tone || [],
    formality: meta.formality || 'low',
    density: meta.density || 'medium',
    scheme: meta.scheme || 'dark',
    best_for: meta.best_for || '',
    slide_count: 1,
    navigation: '',
    palette: meta.palette || [],
    fonts: meta.fonts || [],
    source: src,
    inspiredBy: meta.inspiredBy || null,
    bytes: Buffer.byteLength(html, 'utf8')
  }
  out.push(compact)
  htmlMap.push([slug, html])
  console.log(`${slug.padEnd(24)} motion   ${String(compact.bytes).padStart(7)} bytes  ${src.name}`)
}

// 首页「全部」按加入时间倒序混排（幻灯片 / 落地页 / 动效不分组）。
out.sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0) || String(a.slug).localeCompare(String(b.slug)))

const banner = `// 由 scripts/build-data.mjs 从 templates/ 与 templates-landing/ 生成，请勿手改。\n`
const data = banner + `var TEMPLATES = ${JSON.stringify(out, null, 0)}\n\n` +
  `var TEMPLATE_HTML = {\n` +
  htmlMap.map(([slug, html]) => `  ${JSON.stringify(slug)}: ${JSON.stringify(html)}`).join(',\n') +
  `\n}\n\n` +
  `var TEMPLATE_SOURCES = ${JSON.stringify(Array.from(sources.values()), null, 0)}\n`
writeFileSync(join(root, 'src', '05-data.js'), data)
const decks = out.filter(t => t.kind === 'deck').length
const motions = out.filter(t => t.kind === 'motion').length
console.log(`\nsrc/05-data.js  ${(data.length / 1024 / 1024).toFixed(2)} MB  ${out.length} templates (${decks} deck / ${out.length - decks - motions} landing / ${motions} motion)`)
