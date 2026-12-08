// 把 src/ 里的分片按顺序拼成 client.js（浏览器端模块，无需打包器）。
// 用法：node build.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const parts = [
  '00-head.js',
  '05-data.js',   // 34 套模板元数据 + 模板 HTML（由 scripts/build-data.mjs 生成）
  '40-fill.js',   // 浏览器端填充引擎：解析模板、挑选版式、克隆重建 deck
  '50-editor.js', // 画廊 UI：列表 / 预览弹窗 / 做同款 / 下载 HTML
  '60-panel.js',
  '70-apply.js'
]

const body = parts
  .map((name) => readFileSync(join(here, 'src', name), 'utf8').replace(/\s+$/, ''))
  .join('\n\n')

const out = body + '\n'
writeFileSync(join(here, 'client.js'), out)
console.log(`client.js  ${out.length} bytes  ${parts.length} parts`)
