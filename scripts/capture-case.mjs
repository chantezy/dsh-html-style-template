// 把书签里的落地页案例抓取成单文件 HTML 模板。
// 用法：node scripts/capture-case.mjs <slug> <url> <name> <tagline> <styles用逗号分隔>
// 产物：templates-landing/<slug>/{index.html,template.json}
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

const [slug, url, name, tagline, stylesArg] = process.argv.slice(2)
if (!slug || !url) {
  console.error('usage: node scripts/capture-case.mjs <slug> <url> [name] [tagline] [styles]')
  process.exit(1)
}
const styles = (stylesArg || '极简').split(/[,，、]/).map(s => s.trim()).filter(Boolean)

function curl(url, timeout = 25) {
  return execFileSync('curl', ['-sL', '--max-time', String(timeout), '-A',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36',
    url], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
}

function absUrl(href, base) {
  try { return new URL(href, base).href } catch (e) { return href }
}

function isLocal(href) {
  return !/^(data:|blob:|mailto:|tel:|javascript:|#)/i.test(href)
}

// 把 CSS 中的相对 url() 改成绝对地址
function rewriteCssUrls(css, base) {
  return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi, (all, q, u) => {
    if (!isLocal(u) || /^https?:/i.test(u)) return all
    return 'url(' + q + absUrl(u, base) + q + ')'
  })
}

// 抓取页面渲染后的 DOM
const profile = '/tmp/hst-case-' + slug + '-' + Date.now()
const raw = execFileSync(chrome, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run',
  '--user-data-dir=' + profile,
  '--virtual-time-budget=12000',
  '--dump-dom', url
], { encoding: 'utf8', maxBuffer: 128 * 1024 * 1024, timeout: 60000, killSignal: 'SIGKILL' })

let html = raw
// 1) 内联外部样式表
const cssSeen = new Set()
let cssCount = 0
html = html.replace(/<link\b[^>]*>/gi, (tag) => {
  if (!/\brel\s*=\s*["']?stylesheet/i.test(tag)) return tag
  const hrefMatch = tag.match(/\bhref\s*=\s*["']([^"']+)["']/i)
  if (!hrefMatch) return tag
  const abs = absUrl(hrefMatch[1], url)
  if (cssSeen.has(abs)) return ''
  cssSeen.add(abs)
  try {
    let css = curl(abs, 20)
    css = rewriteCssUrls(css, abs)
    cssCount++
    return '<style data-captured="' + abs + '">\n' + css + '\n</style>'
  } catch (e) {
    return '<link rel="stylesheet" href="' + abs + '">'
  }
})

// 2) 去掉脚本、预加载/图标/manifest 等非必要标签
html = html.replace(/<script\b[\s\S]*?<\/script>/gi, '')
html = html.replace(/<noscript\b[\s\S]*?<\/noscript>/gi, '')
// canvas 在静态快照里没有内容，且会拖住 headless 截图
html = html.replace(/<canvas\b[\s\S]*?<\/canvas>/gi, '')
html = html.replace(/<canvas\b[^>]*\/?>/gi, '')
html = html.replace(/<link\b[^>]*>/gi, (tag) => {
  if (/\brel\s*=\s*["']?stylesheet/i.test(tag)) return tag
  if (/\brel\s*=\s*["']?(preload|modulepreload|prefetch|dns-prefetch|preconnect|manifest|icon|shortcut icon|apple-touch-icon|mask-icon|canonical|alternate|next)/i.test(tag)) return ''
  return tag
})
html = html.replace(/<meta\b[^>]*http-equiv\s*=\s*["']?content-security-policy[^>]*>/gi, '')
// integrity 已无意义
html = html.replace(/\sintegrity\s*=\s*["'][^"']*["']/gi, '')
html = html.replace(/\scrossorigin(\s*=\s*["'][^"']*["'])?/gi, '')

// 3) 把所有属性里的相对地址改成绝对地址
html = html.replace(/\s(src|href|poster|data-src|data-bg)\s*=\s*["']([^"']+)["']/gi, (all, attr, val) => {
  if (!isLocal(val) || /^https?:/i.test(val)) return all
  return ' ' + attr + '="' + absUrl(val, url) + '"'
})
html = html.replace(/\ssrcset\s*=\s*["']([^"']+)["']/gi, (all, val) => {
  const out = val.split(',').map(part => {
    const bits = part.trim().split(/\s+/)
    if (!bits[0] || !isLocal(bits[0]) || /^https?:/i.test(bits[0])) return part
    return absUrl(bits[0], url) + (bits[1] ? ' ' + bits[1] : '')
  }).join(', ')
  return ' srcset="' + out + '"'
})
// 4) 内联 style 标签和 style 属性里的相对 url()
html = html.replace(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi, (all, attrs, css) => '<style' + attrs + '>' + rewriteCssUrls(css, url) + '</style>')
html = html.replace(/\sstyle\s*=\s*["']([^"']*)["']/gi, (all, css) => ' style="' + rewriteCssUrls(css, url).replace(/"/g, '&quot;') + '"')

// 5) 兜底：有些模板用 IntersectionObserver 做入场动画，去掉脚本后把初始隐藏状态打开
const guard = '<style data-hst-capture="1">[data-aos],[data-reveal],.reveal,.fade-in,.fade-up,.will-reveal{opacity:1!important;transform:none!important;visibility:visible!important}</style>'
if (!/<meta[^>]+name=["']viewport["']/i.test(html)) {
  html = html.replace(/<head([^>]*)>/i, '<head$1><meta name="viewport" content="width=device-width, initial-scale=1">')
}
html = html.replace(/<head([^>]*)>/i, '<head$1>' + guard)

const dir = join(root, 'templates-landing', slug)
mkdirSync(dir, { recursive: true })
writeFileSync(join(dir, 'index.html'), html)

const meta = {
  slug,
  name: name || slug,
  tagline: tagline || '从设计案例抓取的落地页',
  kind: 'landing',
  scheme: 'light',
  mood: styles,
  occasion: ['产品官网', '个人主页'],
  tone: styles,
  formality: 'medium',
  density: 'medium',
  best_for: '参考真实网站的版式、字体与留白',
  avoid_for: '需要重新品牌化的商业项目',
  source: {
    name: name || slug,
    url,
    license: '原站版权归原作者所有（仅作本地风格参考）'
  },
  entry: 'index.html',
  captured: true,
  styles
}
writeFileSync(join(dir, 'template.json'), JSON.stringify(meta, null, 2) + '\n')
console.log(slug, 'ok', (html.length / 1024).toFixed(0) + 'KB', 'css=' + cssCount)
