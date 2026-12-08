    // ── 模板画廊 ──────────────────────────────────────────────────────────────
    // 列表页展示 34 套开源模板：缩略图 + 标题 + 类型标签；hover 出现「做同款」，
    // 点卡片弹窗预览整份模板，点「做同款」复用该模板生成一份新的 HTML deck。
    // 生成全部在浏览器端完成（DOMParser + 克隆版式），不依赖后端或模型。

    var ID = 'html-style-template'
    var TITLE = 'HTML style template'

    var SCHEME_LABEL = { light: '浅色', dark: '深色', mixed: '混合' }
    var STYLE_TAGS = ['极简', '杂志', '复古', '大胆', '科技']
    var STYLE_HINTS = {
      '极简': '留白多、颜色少、排版克制',
      '杂志': '报刊、目录、衬线标题的编辑感',
      '复古': '旧印刷、怀旧配色、复古质感',
      '大胆': '大字、高对比、海报或粗野风格',
      '科技': '深色、霓虹、网格、数据与未来感'
    }
    var MOOD_ZH = {
      'retro-tech': '复古科技', playful: '活泼', cyberpunk: '赛博', energetic: '有活力',
      editorial: '编辑感', atmospheric: '氛围感', warm: '温暖', 'cultural-institution': '文化机构',
      'poster-like': '海报感', bold: '大胆', graphic: '图形化', fresh: '清新',
      professional: '专业', modern: '现代', calm: '安静', trustworthy: '可信',
      loud: '张扬', confident: '自信', dramatic: '戏剧化', newspaper: '报纸感',
      fun: '有趣', quiet: '克制', considered: '克制理性', elegant: '优雅',
      'warm-minimal': '温暖极简', 'design-research': '设计研究', studious: '学术',
      modernist: '现代主义', 'tech-print': '科技印刷', monochrome: '单色',
      creative: '创意', 'design-led': '设计驱动', cheerful: '明快', sunny: '阳光',
      wholesome: '温润', intentional: '刻意', moody: '情绪化', 'magazine-cover': '杂志封面',
      organic: '有机', literary: '文学', natural: '自然', intimate: '亲密',
      friendly: '友好', 'small-batch': '小批量', social: '社交', hospitality: '待客',
      'warm-modern': '温暖现代', tactile: '质感', 'mid-century': '中世纪现代',
      restrained: '克制', archival: '档案感', ledger: '账本感', punchy: '有冲击力',
      activist: '行动主义', honest: '坦诚', crafted: '手作', handmade: '手工',
      thoughtful: '深思', nocturnal: '夜间', luxe: '奢华', expressive: '表现力',
      approachable: '平易近人', indie: '独立', raw: '原生', nostalgic: '怀旧',
      retro: '复古', geeky: '极客', 'lo-fi': '低保真', underground: '地下',
      'warm-retro': '温暖复古', 'kawaii-tech': '可爱科技', 'product-catalogue': '产品目录',
      'messy-on-purpose': '刻意凌乱', workshop: '工作坊', institutional: '机构感',
      weighty: '厚重', 'warm-classical': '温暖古典', earthy: '泥土感', electric: '电气感',
      'high-contrast': '高对比', scholarly: '学者气', intellectual: '知识分子'
    }

    function moodLabel(mood) {
      if (!mood) return ''
      var zh = MOOD_ZH[mood]
      if (zh) return zh
      return String(mood).replace(/[-_]/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase() })
    }

    var ASSET_VER = '20261208d'
    function thumbUrl(slug) {
      return '/plugins/html-style-template/assets/thumbs/' + slug + '.webp?v=' + ASSET_VER
    }

    function slideThumbUrl(slug, n) {
      return '/plugins/html-style-template/assets/thumbs/slides/' + slug + '/' + (n < 10 ? '0' + n : String(n)) + '.webp?v=' + ASSET_VER
    }

    function templateBySlug(slug) {
      for (var i = 0; i < TEMPLATES.length; i++) {
        if (TEMPLATES[i].slug === slug) return TEMPLATES[i]
      }
      return null
    }

    function kindOf(t) { return (t.kind || 'deck') }
    function kindLabelOf(t) {
      var k = kindOf(t)
      if (k === 'landing') return '落地页'
      if (k === 'motion') return '动效演示'
      return t.custom ? '交互演示' : '幻灯片'
    }

    function buildRemixPrompt(t) {
      var kind = kindOf(t)
      var isLanding = kind === 'landing'
      var isMotion = kind === 'motion'
      var kindLabel = kindLabelOf(t)
      var root = isMotion ? 'templates-motion' : (isLanding ? 'templates-landing' : 'templates')
      var entry = isLanding || isMotion ? 'index.html' : 'template.html'
      var rel = 'HTML style template/' + root + '/' + t.slug + '/' + entry
      var tplPath = rel + '（相对当前工作区；如果不在当前工作区，则读 ~/.dsh/profiles/desktop/node_modules/html-style-template/' + root + '/' + t.slug + '/' + entry + '）'
      var styles = (t.styles || []).join('、') || '—'
      var palette = (t.palette || []).map(function (c) { return (c.name || '') + ' ' + (c.hex || '') }).join('，') || '—'
      var fonts = t.fonts ? JSON.stringify(t.fonts) : '—'
      var lines = [
        '请用 HTML 模板「' + t.name + '」的设计系统，帮我生成一个' + kindLabel + '。',
        '',
        '模板文件（请先读取）：' + tplPath,
        '模板类型：' + kindLabel,
        '设计风格：' + styles,
        '配色：' + palette,
        '字体：' + fonts,
        '',
        '要求：',
        '1. 先读取模板文件，理解并复用它的 CSS、字体、配色、栅格、版式节奏、装饰元素与动效；不要改成通用默认样式，也不要引入 Tailwind 等新框架。'
      ]
      if (t.captured) {
        lines.push('2. 这是从真实站点抓取的落地页模板：保留整页结构、导航、产品截图、卡片和图片，只替换首屏标题、副标题、主按钮和页脚版权；需要补充内容时，按模板现有样式在首屏后新增 section。')
      } else if (isMotion) {
        lines.push('2. 这是动效演示模板：复用它的 CSS/JS 动效与视觉语言，为我的主题做一个含该动效的页面（首屏或交互细节），保留动效逻辑，不要退化成静态图片。')
      } else {
        lines.push('2. 用我的主题和资料重写页面内容，删掉模板里的示例 / 占位文案；' + (isLanding ? '落地页保留首屏、内容区、页脚的结构。' : 'deck 保留封面、内容页、结尾页的结构，页数按内容合理增减。'))
      }
      lines.push('3. 输出完整单文件 HTML：CSS 内联，不引用本地文件；Google Fonts 外链可以保留。')
      lines.push('4. 保存到当前工作区的 `HTML style template/generated/' + t.slug + '-<主题>.html`（目录不存在就创建），并在回复里给出这个文件路径。')
      lines.push('5. 不要反问，直接生成。')
      lines.push('')
      lines.push('我的主题：')
      lines.push('（在这里写你的主题，例如：新品发布会 / 年度总结 / 项目路演）')
      lines.push('')
      lines.push('我的需求 / 资料：')
      lines.push('（在这里写具体内容。可以用 ## 小标题分节、用 - 写列表，也可以直接粘贴整篇文档）')
      return lines.join('\n')
    }

    function sourceLabel(t) {
      return (t.source && t.source.name) || 'beautiful-html-templates'
    }

    function SourceLinks(props) {
      var names = props.templates || TEMPLATE_SOURCES
      var links = []
      var seen = {}
      for (var i = 0; i < names.length; i++) {
        var src = names[i]
        if (!src || !src.url || seen[src.url]) continue
        seen[src.url] = true
        links.push(h('a', { key: src.url, href: src.url, target: '_blank', rel: 'noreferrer' }, src.name))
        links.push(h('span', { key: src.url + '-sep' }, ' · '))
      }
      links.pop()
      return h('span', { className: 'hg-src' }, h('span', null, '模板来源：'), links)
    }

    var SAMPLE_BODY = [
      '## 问题',
      '设计工具被少数厂商锁定，团队每年为席位付费，资产却无法在本地运行。',
      '',
      '- 订阅成本每年增长 30%',
      '- 设计资产被锁在云端',
      '- 模型与数据无法私有化',
      '',
      '## 产品',
      '一个开源的设计引擎：模型、模板和数据都留在本地，Agent 直接产出可交付的设计稿。',
      '',
      '- 本地推理',
      '- 零数据外传',
      '- 模板即代码',
      '- 团队可复用',
      '- 一条命令导出 HTML',
      '',
      '## 商业模式',
      '开源核心免费，企业版按团队规模收费。',
      '',
      '## 进展',
      '已有 12 家设计团队在用，ARR 达到 $180K。'
    ].join('\n')

    if (typeof window !== 'undefined') window.__HST_PARSE_DOC__ = parseImportedDoc

    var SAMPLE_FORM = {
      title: '新品发布会',
      subtitle: '把新的想法带到台前',
      tag: 'PRODUCT LAUNCH',
      meta: '2026 · 春季',
      body: SAMPLE_BODY,
      quote: '好的产品，应该让复杂的事情看起来简单。',
      closing: '谢谢观看',
      footer: 'hello@example.com'
    }

    // 把用户导入的文档（Markdown / 纯文本 / HTML）整理成生成器认识的结构：
    // 第一行标题 -> 封面标题，首段 -> 副标题，其余按小标题/段落/列表拆节。
    function parseImportedDoc(raw, filename) {
      var text = String(raw || '').replace(/\r\n?/g, '\n')
      var isHtml = /\.html?$/i.test(filename || '') || /^\s*<(?:!doctype|html|body|article|main)\b/i.test(text)
      var title = ''
      var body = ''
      if (isHtml) {
        var doc = new DOMParser().parseFromString(text, 'text/html')
        var parts = []
        var h1 = doc.querySelector('h1')
        title = (h1 && h1.textContent || doc.title || '').replace(/\s+/g, ' ').trim()
        var nodes = doc.body ? doc.body.querySelectorAll('h1,h2,h3,h4,p,li,blockquote') : []
        Array.prototype.forEach.call(nodes, function (node) {
          if (node.tagName !== 'LI' && node.closest && node.closest('li')) return
          var t = (node.textContent || '').replace(/\s+/g, ' ').trim()
          if (!t) return
          if (node.tagName === 'LI') parts.push('- ' + t)
          else if (/^H[1-4]$/.test(node.tagName)) parts.push('## ' + t)
          else parts.push(t)
        })
        body = parts.join('\n\n')
        if (title) {
          var first = body.indexOf('## ' + title)
          if (first >= 0) body = body.slice(first + title.length + 3).replace(/^\n+/, '')
        }
      } else {
        var lines = text.split('\n')
        var titleLine = -1
        for (var i = 0; i < lines.length; i++) {
          var m = /^\s*#\s+(.+?)\s*$/.exec(lines[i])
          if (m) { title = m[1].trim(); titleLine = i; break }
        }
        if (!title) {
          for (var i = 0; i < lines.length; i++) {
            var t = lines[i].trim()
            if (!t) continue
            if (t.length <= 80 && !/[。！？.!?；;]$/.test(t)) { title = t.replace(/^#+\s*/, ''); titleLine = i }
            break
          }
        }
        var rest = lines.filter(function (_, idx) { return idx !== titleLine }).join('\n').replace(/^\n+/, '')
        // 统一 markdown 标题层级：###/#### 归到 ##；单独一行且带“一、/1./第X章”也当小标题。
        rest = rest.replace(/^\s{0,3}#{3,6}\s+/gm, '## ')
        var hasSections = /^\s*##\s+/m.test(rest)
        if (!hasSections) {
          var blocks = rest.split(/\n{2,}/).map(function (b) { return b.trim() }).filter(Boolean)
          var out = []
          blocks.forEach(function (block) {
            var bl = block.split('\n')
            var first = bl[0].trim()
            var numbered = /^(?:[一二三四五六七八九十]+、|\d+[、.)]\s*|第[一二三四五六七八九十]+[章节]|（[一二三四五六七八九十]+）)/.test(first)
            var looksHeading = first.length <= 52 && !/[。！？.!?；;，,]$/.test(first) && !/^[-*•]/.test(first)
            if (numbered || (looksHeading && (bl.length > 1 || first.length <= 32))) {
              out.push('## ' + first.replace(/^[一二三四五六七八九十]+、\s*/, '').replace(/^第[一二三四五六七八九十]+[章节]\s*[、.]?\s*/, ''))
              if (bl.length > 1) out.push(bl.slice(1).join('\n'))
            } else {
              out.push(block)
            }
          })
          body = out.join('\n\n')
        } else {
          body = rest
        }
      }
      body = body.replace(/^\s*[*•]\s+/gm, '- ').replace(/\n{3,}/g, '\n\n').trim()
      // 首段如果够短且后面还有内容，就当作副标题（仅在没有单独副标题字段时使用）。
      var subtitle = ''
      var paras = body.split(/\n{2,}/)
      if (paras.length > 1 && !/^##\s+/.test(paras[0]) && !/^-\s+/.test(paras[0]) && paras[0].replace(/\n/g, ' ').trim().length <= 60) {
        subtitle = paras[0].replace(/\n/g, ' ').trim()
        body = paras.slice(1).join('\n\n')
      }
      return { title: title, subtitle: subtitle, body: body }
    }

    function downloadHtml(filename, html) {
      var blob = new Blob([html], { type: 'text/html;charset=utf-8' })
      var url = URL.createObjectURL(blob)
      var a = document.createElement('a')
      a.href = url
      a.download = filename
      a.style.display = 'none'
      document.body.appendChild(a)
      a.click()
      setTimeout(function () {
        if (a.parentNode) a.parentNode.removeChild(a)
        URL.revokeObjectURL(url)
      }, 4000)
    }

    function safeFilename(text) {
      return String(text || 'deck').replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'deck'
    }

    function editorCss() {
      return `
.ss-panel{display:flex;flex-direction:column;flex:1;height:100%;min-height:0}
.hg-shell{position:relative;display:flex;flex-direction:column;height:100%;min-height:0;color:var(--dsw-alias-label-primary,#1a1a1a);background:var(--dsw-alias-bg-base,#fff);font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;font-size:13px;line-height:1.55}
.hg-head{display:flex;align-items:center;gap:16px;padding:0 20px;min-height:52px;border-bottom:1px solid var(--dsw-alias-border-main,#e7e7e5);flex:none;flex-wrap:nowrap;-webkit-app-region:drag;user-select:none}
.hg-head input,.hg-head button,.hg-head a,.hg-head label{-webkit-app-region:no-drag}
.hg-shell.modal-open .hg-head,.hg-shell.modal-open .hg-filters{-webkit-app-region:no-drag}
.hg-modal{-webkit-app-region:drag}
.hg-brand{display:flex;align-items:center;gap:11px;min-width:0}
.hg-brand h1{margin:0;font-size:15px;font-weight:700;letter-spacing:.01em;line-height:1.2}
.hg-brand p{margin:1px 0 0;font-size:11.5px;color:var(--dsw-alias-label-tertiary,#8a8a86)}
.hg-head-tools{margin-left:auto;display:flex;align-items:center;gap:8px;flex-wrap:nowrap;min-width:0}
.hg-search{display:flex;align-items:center;gap:6px;border:1px solid var(--dsw-alias-border-main,#dcdcd8);border-radius:999px;padding:4px 12px;background:var(--dsw-alias-bg-layer-1,#fafaf8);min-width:0;flex:0 1 210px}
.hg-search svg{flex:none;opacity:.55}
.hg-search input{border:0;outline:0;background:transparent;color:inherit;font:inherit;font-size:12.5px;width:100%;min-width:0;padding:2px 0}
.hg-search input::placeholder{color:var(--dsw-alias-label-tertiary,#9a9a95)}
.hg-filters{display:flex;gap:4px;flex-wrap:wrap;padding:8px 20px 0;flex:none;-webkit-app-region:drag;user-select:none}
.hg-filters button{-webkit-app-region:no-drag}
.hg-filter{border:0;background:transparent;color:var(--dsw-alias-label-secondary,#6b6b6b);border-radius:9px;padding:6px 12px;font:inherit;font-size:12px;line-height:1.4;font-weight:400;cursor:pointer;transition:background .15s,color .15s}
.hg-filter:focus{outline:none}
.hg-filter:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.045));color:var(--dsw-alias-label-primary,#1a1a1a)}
.hg-filter.on{background:rgba(0,0,0,.055);background:color-mix(in srgb,var(--dsw-alias-label-primary,#1a1a1a) 7%,transparent);color:var(--dsw-alias-label-primary,#111);font-weight:600}

.hg-count{color:var(--dsw-alias-label-tertiary,#8a8a86);font-size:11.5px;align-self:center;margin-right:2px;white-space:nowrap}
.hg-scroll-wrap{position:relative;flex:1;min-height:0;display:flex;flex-direction:column}
.hg-scroll{flex:1;min-height:0;overflow:auto;padding:0 20px 24px}
.hg-scroll::before{content:'';display:block;position:sticky;top:0;height:10px;margin-bottom:0;background:var(--dsw-alias-bg-base,#fff);z-index:3;pointer-events:none}
.hg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(258px,1fr));gap:22px 20px}
.hg-card{position:relative;background:transparent;border:0;cursor:pointer;display:flex;flex-direction:column;min-width:0;padding:0;margin:0;border-radius:12px;text-align:left;transition:background .16s ease}
.hg-card:hover{background:rgba(0,0,0,.035)}
.hg-card:active{background:rgba(0,0,0,.055)}
.hg-thumb{position:relative;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:#f1f1ed;border:1px solid rgba(0,0,0,.06);box-shadow:0 1px 2px rgba(0,0,0,.04);transition:box-shadow .18s ease,transform .18s ease,border-color .18s ease}
.hg-thumb img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .32s ease}
.hg-card:hover .hg-thumb{box-shadow:inset 0 0 0 1px rgba(0,0,0,.14);border-color:rgba(0,0,0,.14)}
.hg-card:hover .hg-thumb img{transform:scale(1.01)}
.hg-card:focus-visible{outline:none}
.hg-card:focus-visible .hg-thumb{outline:2px solid #2f6bff;outline-offset:2px}
.hg-remix{position:absolute;right:10px;bottom:10px;display:inline-flex;align-items:center;gap:6px;border:0;border-radius:999px;padding:7px 15px;background:rgba(30,30,32,.9);color:#fff;font:inherit;font-size:12px;font-weight:600;line-height:1.45;cursor:pointer;box-shadow:0 8px 20px rgba(0,0,0,.24);backdrop-filter:blur(8px);opacity:0;transform:translateY(5px);transition:opacity .16s ease,transform .16s ease,background .16s ease}
.hg-card:hover .hg-remix,.hg-card:focus-within .hg-remix{opacity:1;transform:none}
.hg-remix:hover{background:#111}
.hg-remix svg{display:block;opacity:.85}
.hg-card-body{padding:10px 4px 8px;display:flex;flex-direction:column;gap:3px;min-width:0}
.hg-card-body h3{margin:0;font-size:14px;font-weight:650;line-height:1.4;overflow-wrap:anywhere}
.hg-card-body p{margin:0;font-size:11.5px;line-height:1.5;color:var(--dsw-alias-label-tertiary,#8f8f89);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hg-card-meta{margin-top:3px;font-size:11px;line-height:1.5;color:var(--dsw-alias-label-tertiary,#9a9a94);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hg-empty{padding:64px 20px;text-align:center;color:var(--dsw-alias-label-secondary,#5e5e5b);font-size:13px}
.hg-toast{position:fixed;left:50%;bottom:34px;transform:translateX(-50%);z-index:200000;background:#141414;color:#fff;font-size:12.5px;line-height:1.5;padding:9px 16px;border-radius:999px;box-shadow:0 12px 32px rgba(0,0,0,.32);pointer-events:none;white-space:nowrap}
.hg-modal{position:fixed;inset:0;z-index:100000;background:rgba(10,10,14,.56);display:flex;align-items:center;justify-content:center;padding:44px 14px 14px;backdrop-filter:blur(6px)}
.hg-modal-box{-webkit-app-region:no-drag;background:#fff;color:#1a1a1a;border:1px solid rgba(0,0,0,.08);border-radius:18px;box-shadow:0 40px 120px rgba(0,0,0,.42);display:flex;flex-direction:column;width:min(1680px,98vw);height:calc(100vh - 58px);max-height:1040px;min-height:0;overflow:hidden}
.hg-modal-box.narrow{width:min(1080px,94vw)}
.hg-modal.hg-modal-full-shell{padding:40px 24px 28px}
.hg-modal-box.hg-modal-full{width:min(1500px,93vw);max-width:none;height:min(90vh,980px);max-height:none;border:1px solid rgba(0,0,0,.1);border-radius:18px;box-shadow:0 40px 120px rgba(0,0,0,.45)}
.hg-modal-full .hg-modal-head{align-items:center;padding:9px 16px;background:#f4f4f0;border-bottom:1px solid #e4e4de}
.hg-modal-full .hg-modal-body{background:#f4f4f0;padding:0}
.hg-modal-full .hg-stage{padding:0;gap:0;overflow:hidden}
.hg-modal-full .hg-frame{width:100%;height:100%;aspect-ratio:auto;border-radius:0;box-shadow:none;background:#ececea}
.hg-modal-full .hg-frame.landing{border-radius:8px}
.hg-modal-full .hg-navbtn.prev{left:8px}
.hg-modal-full .hg-navbtn.next{right:8px}
.hg-modal-head{display:flex;align-items:flex-start;gap:18px;padding:12px 18px 11px;border-bottom:1px solid #ececea;flex:none}
.hg-modal-title{display:flex;flex-direction:column;gap:3px;min-width:0}
.hg-modal-title b{font-size:16px;font-weight:650;letter-spacing:-.012em;line-height:1.35}
.hg-modal-title span{font-size:12.5px;color:#8c8c86;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;max-width:760px}
.hg-modal-src{font-size:10.5px;color:#a0a09a;line-height:1.5;max-width:none!important;display:block!important;overflow:visible!important;margin-top:1px}
.hg-modal-src a{color:inherit;text-decoration:underline;text-underline-offset:2px}
.hg-modal-head{user-select:none}
.hg-modal-tools{margin-left:auto;display:flex;align-items:center;gap:16px;flex:none;padding-top:2px}
.hg-cta{border:0;border-radius:999px;background:#1f1f1f;color:#fff;padding:8px 20px;font:inherit;font-size:12.5px;font-weight:600;line-height:1.5;cursor:pointer;display:inline-flex;align-items:center;gap:7px;white-space:nowrap;transition:background .15s,transform .15s}
.hg-cta:hover{background:#000;transform:translateY(-1px)}

.hg-cta:disabled{opacity:.55;cursor:default;transform:none}
.hg-cta.sub{background:#f1f1ed;color:#2a2a28}
.hg-cta.sub:hover{background:#e8e8e2}
.hg-iconbtn{width:34px;height:34px;flex:none;border-radius:999px;border:0;background:transparent;color:#4a4a47;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:18px;line-height:1;transition:background .15s,color .15s}
.hg-iconbtn:hover{background:rgba(0,0,0,.055);color:#111}
.hg-iconbtn.on{background:#1f1f1f;color:#fff}
.hg-iconbtn.hg-rail-toggle{box-sizing:border-box;background:transparent;border:1px solid rgba(0,0,0,.18);color:#4a4a47}
.hg-iconbtn.hg-rail-toggle:hover{background:rgba(0,0,0,.04);border-color:rgba(0,0,0,.3)}
.hg-iconbtn.hg-rail-toggle.on{background:rgba(0,0,0,.05);border-color:rgba(0,0,0,.38);color:#1f1f1f}
.hg-iconbtn.hg-close{font-size:22px;font-weight:300}
.hg-modal-body{flex:1;min-height:0;display:flex;flex-direction:row;background:#f4f4f0;overflow:hidden}
.hg-stage{flex:1;min-width:0;min-height:0;display:flex;align-items:center;justify-content:center;gap:0;padding:6px;position:relative}
.hg-frame{position:relative;width:min(calc(100% - 4px),calc((100vh - 140px) * 16 / 9));aspect-ratio:16/9;border-radius:8px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.2);background:#0b0b0c}
.hg-frame .hg-scale{position:absolute;inset:0;overflow:hidden}
.hg-frame.landing{width:100%;height:100%;aspect-ratio:auto;background:#fff;border-radius:8px}
.hg-frame.landing iframe{width:100%;height:100%;border:0;display:block;background:#fff}
.hg-stage.fill{align-items:stretch;justify-content:stretch}
.hg-modal-foot{flex:none;display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:9px 20px;border-top:1px solid #ececea;background:#fff}
.hg-modal-foot .hg-hint{font-size:11.5px;color:#8c8c86}
.hg-src{display:flex;align-items:center;gap:6px;margin-left:auto;min-width:0}
.hg-navbtn{position:absolute;top:50%;transform:translateY(-50%);z-index:4;width:38px;height:38px;border:1px solid rgba(0,0,0,.08);border-radius:999px;background:#fff;color:#222;font-size:20px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0 0 2px;box-shadow:0 6px 18px rgba(0,0,0,.18);transition:box-shadow .15s,background .15s}
.hg-navbtn.prev{left:16px}
.hg-navbtn.next{right:16px}
.hg-navbtn:hover{box-shadow:0 9px 22px rgba(0,0,0,.24);background:#fff}
.hg-navbtn:active{transform:translateY(-50%) scale(.96)}
.hg-stage .hg-navbtn,.hg-preview-stage .hg-navbtn{opacity:0;pointer-events:none;transition:opacity .16s ease,box-shadow .15s,background .15s}
.hg-stage:hover .hg-navbtn,.hg-preview-stage:hover .hg-navbtn{opacity:1;pointer-events:auto}
.hg-rail{width:238px;flex:none;border-left:1px solid #e6e6e0;background:#f4f4f0;display:flex;flex-direction:column;min-height:0}
.hg-rail-src{flex:none;border-bottom:1px solid #e4e4de;padding:4px 12px 8px;font-size:10px;line-height:1.55;color:#9a9a94;display:flex;align-items:baseline;gap:6px;white-space:nowrap;overflow:hidden}
.hg-rail-src b{flex:none;font-weight:600;color:#7a7a74;font-size:9.5px;letter-spacing:.04em}
.hg-rail-src a{min-width:0;color:#5e5e58;text-decoration:underline;text-underline-offset:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hg-rail-head{padding-bottom:5px}
.hg-rail-head{flex:none;padding:10px 12px 3px;font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:#96968f;display:flex;align-items:center;justify-content:space-between}
.hg-rail-list{flex:1;min-height:0;overflow:auto;padding:4px 8px 12px;display:flex;flex-direction:column;gap:6px}
.hg-rail-item{position:relative;flex:none;padding:0;border:1px solid transparent;background:transparent;border-radius:7px;cursor:pointer;overflow:hidden;transition:border-color .15s}
.hg-rail-item img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:5px;background:#efefeb}
.hg-rail-item:hover img{box-shadow:0 4px 12px rgba(0,0,0,.14)}
.hg-rail-item.on{border-color:#1f1f1f;padding:2px}
.hg-rail-item.on img{box-shadow:none}
.hg-rail-item .n{position:absolute;left:6px;bottom:5px;padding:0 4px;border-radius:4px;background:rgba(0,0,0,.5);color:#fff;font-size:9px;line-height:1.5}
.hg-rail-item.on .n{background:#1f1f1f}
.hg-btn{border:1px solid #dcdcd8;background:transparent;color:inherit;border-radius:9px;padding:5px 13px;font:inherit;font-size:12.5px;line-height:1.55;cursor:pointer;transition:background .15s,border-color .15s,opacity .15s;white-space:nowrap}
.hg-btn:hover{background:rgba(0,0,0,.05)}
.hg-btn:disabled{opacity:.5;cursor:default}
.hg-btn.primary{background:#1f1f1f;border-color:#1f1f1f;color:#fff;font-weight:600}
.hg-btn.primary:hover{background:#000;border-color:#000}
.hg-btn.lime{background:#d6ff3f;border-color:#d6ff3f;color:#141414;font-weight:650}
.hg-btn.lime:hover{background:#e3ff6f;border-color:#e3ff6f}
.hg-btn.ghost{border-color:transparent;color:#6b6b66}
.hg-btn.ghost:hover{color:#1a1a1a;background:rgba(0,0,0,.04)}
.hg-compose{flex:1;min-height:0;display:grid;grid-template-columns:322px minmax(0,1fr);overflow:hidden}
.hg-modal-box.narrow{width:min(1160px,95vw)}
.hg-form{min-height:0;overflow:auto;padding:14px 16px 22px;border-right:1px solid var(--dsw-alias-border-main,#e7e7e5);background:var(--dsw-alias-bg-base,#fff)}
.hg-form h4{margin:12px 0 8px;font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--dsw-alias-label-tertiary,#8a8a86);font-weight:700}
.hg-form h4:first-child{margin-top:0}
.hg-field{display:flex;flex-direction:column;gap:4px;margin-bottom:9px}
.hg-field label{font-size:11px;color:var(--dsw-alias-label-secondary,#5e5e5b);font-weight:600}
.hg-field input,.hg-field textarea{border:1px solid var(--dsw-alias-border-main,#dcdcd8);border-radius:8px;background:var(--dsw-alias-bg-layer-1,#fafaf8);color:inherit;font:inherit;font-size:12px;line-height:1.5;padding:6px 9px;outline:0;width:100%;box-sizing:border-box}
.hg-field input:focus,.hg-field textarea:focus{border-color:#2f6bff;box-shadow:0 0 0 3px rgba(47,107,255,.13)}
.hg-field textarea{resize:vertical;min-height:72px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;line-height:1.6}
.hg-field-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.hg-import{border:1px solid rgba(0,0,0,.14);background:transparent;border-radius:7px;padding:2px 8px;font:inherit;font-size:10.5px;line-height:1.5;color:var(--dsw-alias-label-secondary,#5e5e5b);cursor:pointer}
.hg-import:hover{background:rgba(0,0,0,.045);color:var(--dsw-alias-label-primary,#1a1a1a)}
.hg-field .hg-tip{font-size:10.5px;color:var(--dsw-alias-label-tertiary,#8a8a86);line-height:1.45}
.hg-form-actions{display:flex;gap:7px;margin-top:14px;flex-wrap:wrap}
.hg-form-cols{display:grid;grid-template-columns:1fr;gap:0}
.hg-modes{display:flex;gap:3px;margin:0 0 14px;padding:3px;background:rgba(0,0,0,.045);border-radius:10px}
.hg-mode{border:0;background:transparent;border-radius:8px;padding:5px 12px;font:inherit;font-size:12px;color:#6b6b66;cursor:pointer;transition:background .15s,color .15s}
.hg-mode.on{background:#fff;color:#111;font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,.09)}
.hg-fieldbar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:4px}
.hg-btn.tiny{padding:3px 9px;font-size:10.5px;border-radius:7px}
.hg-imported{font-size:10.5px;color:#2f7a4f}
.hg-actions{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:16px}
.hg-actions .hg-hint{flex:1;line-height:1.5}
.hg-preview-ai{background:#f4f4f0}
.hg-ai-wrap{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:28px;overflow:auto}
.hg-ai-card{width:min(620px,94%);background:#fff;border:1px solid rgba(0,0,0,.08);border-radius:16px;padding:28px 28px 24px;box-shadow:0 18px 50px rgba(0,0,0,.08)}
.hg-ai-kicker{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#8a6a1f;font-weight:700;margin-bottom:10px}
.hg-ai-card h3{margin:0 0 8px;font-size:20px}
.hg-ai-desc{margin:0 0 14px;color:#5e5e5b;font-size:13px;line-height:1.7}
.hg-ai-tags{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:16px}
.hg-ai-steps{margin:0 0 16px;padding-left:18px;color:#4a4a47;font-size:12.5px;line-height:1.9}
.hg-ai-note{font-size:11.5px;color:#8a8a86;line-height:1.6;margin:0}
.hg-ai-done{text-align:center}
.hg-ai-check{width:44px;height:44px;border-radius:50%;background:#1f1f1f;color:#d6ff3f;display:flex;align-items:center;justify-content:center;font-size:20px;margin:0 auto 14px}
.hg-ai-done .hg-btn{margin-top:6px}
.hg-preview{position:relative;min-height:0;display:flex;flex-direction:column;background:var(--dsw-alias-bg-layer-1,#f6f6f3)}
.hg-preview-bar{flex:none;display:flex;align-items:center;gap:8px;padding:8px 12px;font-size:11.5px;color:var(--dsw-alias-label-tertiary,#8a8a86);border-bottom:1px solid var(--dsw-alias-border-main,#ececea)}
.hg-preview-bar .hg-dot{width:6px;height:6px;border-radius:50%;background:#d6ff3f;box-shadow:0 0 0 3px rgba(214,255,63,.18)}
.hg-preview-stage{flex:1;min-height:0;padding:12px;display:flex;align-items:center;justify-content:center;gap:8px}
.hg-preview-frame{position:relative;width:min(calc(100% - 96px),calc((94vh - 210px) * 16 / 9));aspect-ratio:16/9;border-radius:9px;overflow:hidden;background:#0b0b0c}
.hg-preview-frame .hg-scale{position:absolute;inset:0;overflow:hidden}
.hg-preview-frame.landing{width:100%;height:100%;aspect-ratio:auto;background:#fff}
.hg-preview-frame.landing iframe{width:100%;height:100%;border:0;display:block;background:#fff}
.hg-preview-stage.fill{align-items:stretch;justify-content:stretch}
.hg-placeholder{width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:#7c7c78;font-size:12.5px;border:1px dashed #3a3a36;border-radius:9px}
.hg-error{color:#c4402f;font-size:11.5px;margin:6px 0 0;line-height:1.5}
@media (max-width:820px){
.hg-head{padding:0 14px;min-height:48px}
.hg-filters{padding:8px 14px 0}
.hg-scroll{padding:0 14px 20px}
.hg-grid{grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:16px 14px}
.hg-rail{width:176px}
.hg-stage{padding:12px;gap:8px}
.hg-frame{width:min(calc(100% - 86px),calc((92vh - 170px) * 16 / 9))}
.hg-compose{grid-template-columns:minmax(0,1fr)}
.hg-form{border-right:0;border-bottom:1px solid var(--dsw-alias-border-main,#e7e7e5);max-height:44vh}
.hg-modal{padding:38px 8px 8px}
.hg-modal.hg-modal-full-shell{padding:38px 0 0}
.hg-modal-box{height:calc(100vh - 46px);max-height:none}
}
`
    }

    // ── 小部件 ────────────────────────────────────────────────────────────────
    function Chip(props) {
      var cls = 'hg-chip' + (props.scheme ? ' scheme' : '') + (props.kind ? ' kind' + (props.kind === 'landing' ? ' landing' : '') : '')
      return h('span', { className: cls }, props.children)
    }

    function IconSearch() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true' },
        h('circle', { cx: 10.5, cy: 10.5, r: 6.4, stroke: 'currentColor', strokeWidth: 1.8 }),
        h('path', { d: 'M15.4 15.4 21 21', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' })
      )
    }

    function Modal(props) {
      React.useEffect(function () {
        function onKey(e) {
          if (e.key === 'Escape') { e.stopPropagation(); props.onClose() }
        }
        window.addEventListener('keydown', onKey, true)
        return function () { window.removeEventListener('keydown', onKey, true) }
      }, [])
      return h('div', {
        className: 'hg-modal' + (props.full ? ' hg-modal-full-shell' : ''),
        role: 'dialog',
        'aria-modal': 'true'
      }, h('div', { className: 'hg-modal-box' + (props.wide ? '' : ' narrow') + (props.full ? ' hg-modal-full' : '') }, props.children))
    }

    // 模板都按 1920×1080 设计，且大量使用 100vh。预览时把 iframe 本身固定成
    // 1920×1080，再整体等比缩放到容器里：这样 vh / vw 都按设计稿解析，34 套
    // 模板在弹窗中都能看到完整、未变形的版式。
    function frameSlides(doc) {
      if (!doc) return []
      return Array.prototype.filter.call(doc.querySelectorAll('.slide'), function (s) {
        return !(s.parentElement && s.parentElement.closest('.slide'))
      })
    }

    function frameIndex(doc) {
      if (!doc) return 0
      var stage = doc.querySelector('deck-stage')
      if (stage && typeof stage.index === 'number') return stage.index
      var list = frameSlides(doc)
      for (var i = 0; i < list.length; i++) {
        if (list[i].classList.contains('active')) return i
      }
      return 0
    }

    function ScaledFrame(props) {
      var boxRef = React.useRef(null)
      var frameRef = React.useRef(null)
      var sizeState = React.useState({ s: null })
      var size = sizeState[0]
      var lastIndex = React.useRef(-1)
      React.useEffect(function () {
        var el = boxRef.current
        if (!el) return
        function measure() {
          var w = el.clientWidth
          var h = el.clientHeight
          if (!w || !h) return
          var s = props.contain ? Math.min(w / 1920, h / 1080) : Math.max(w / 1920, h / 1080)
          sizeState[1](function (prev) {
            return prev.s === s ? prev : { s: s }
          })
        }
        var ro = new ResizeObserver(measure)
        ro.observe(el)
        measure()
        var raf = requestAnimationFrame(measure)
        window.addEventListener('resize', measure)
        return function () {
          cancelAnimationFrame(raf)
          ro.disconnect()
          window.removeEventListener('resize', measure)
        }
      }, [props.contain])
      React.useEffect(function () {
        var timer = setInterval(function () {
          var frame = frameRef.current
          if (!frame) return
          try {
            var idx = frameIndex(frame.contentDocument)
            if (idx !== lastIndex.current) {
              lastIndex.current = idx
              if (props.onIndex) props.onIndex(idx)
            }
          } catch (e) {}
        }, 420)
        return function () { clearInterval(timer) }
      }, [])
      function dispatchKey(key) {
        var frame = frameRef.current
        if (!frame) return
        try {
          var win = frame.contentWindow
          var doc = frame.contentDocument
          if (!win || !doc) return
          var target = doc.activeElement || doc.body || doc
          target.dispatchEvent(new win.KeyboardEvent('keydown', { key: key, code: key, bubbles: true, cancelable: true }))
        } catch (e) {}
      }
      function onFrameLoad() {
        var frame = frameRef.current
        if (!frame || props.wheelNav === false) return
        try {
          var doc = frame.contentDocument
          if (!doc) return
          var last = 0
          doc.addEventListener('wheel', function (event) {
            if (event.ctrlKey) return
            event.preventDefault()
            var now = Date.now()
            if (now - last < 260) return
            last = now
            dispatchKey(event.deltaY > 0 ? 'ArrowDown' : 'ArrowUp')
          }, { passive: false })
        } catch (e) {}
      }
      function go(dir) {
        dispatchKey(dir < 0 ? 'ArrowLeft' : 'ArrowRight')
      }
      function goTo(index) {
        var frame = frameRef.current
        if (!frame) return
        try {
          var doc = frame.contentDocument
          if (!doc) return
          var stage = doc.querySelector('deck-stage')
          if (stage && typeof stage.goTo === 'function') {
            stage.goTo(index)
            return
          }
          var cur = frameIndex(doc)
          var delta = index - cur
          var key = delta >= 0 ? 'ArrowRight' : 'ArrowLeft'
          for (var n = 0; n < Math.abs(delta); n++) dispatchKey(key)
        } catch (e) {}
      }
      React.useEffect(function () {
        if (props.apiRef) props.apiRef.current = { go: go, goTo: goTo }
      })
      return h('div', { className: 'hg-scale', ref: boxRef },
        h('iframe', {
          title: props.title,
          ref: frameRef,
          onLoad: onFrameLoad,
          srcDoc: props.html,
          sandbox: props.sandbox || 'allow-scripts allow-same-origin allow-popups allow-forms',
          loading: 'lazy',
          style: {
            width: '1920px',
            height: '1080px',
            border: '0',
            position: 'absolute',
            left: '50%',
            top: '50%',
            marginLeft: '-960px',
            marginTop: '-540px',
            transform: 'scale(' + (size.s || 0.0001) + ')',
            transformOrigin: '50% 50%',
            opacity: size.s ? 1 : 0,
            transition: 'opacity .15s ease'
          }
        })
      )
    }

    function ScrollFrame(props) {
      return h('iframe', {
        title: props.title,
        srcDoc: props.html,
        sandbox: 'allow-scripts allow-same-origin allow-popups allow-forms',
        loading: 'lazy'
      })
    }

    function TrashIcon() {
      return h('svg', { width: 13, height: 13, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'M4 7h16M9 7V5h6v2M7 7l1 13h8l1-13', stroke: 'currentColor', strokeWidth: '1.7', strokeLinecap: 'round', strokeLinejoin: 'round' })
      )
    }

    function RemixIcon() {
      return h('svg', { width: 12, height: 12, viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': 'true' },
        h('path', { d: 'M12 2.4l2 5.6 5.6 2-5.6 2-2 5.6-2-5.6L4.4 10l5.6-2 2-5.6z' }),
        h('path', { d: 'M18.7 15.2l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9.9-2.6z' })
      )
    }

    function RailIcon() {
      return h('svg', { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true' },
        h('rect', { x: 3, y: 4, width: 18, height: 16, rx: 2.5, stroke: 'currentColor', strokeWidth: 1.6 }),
        h('path', { d: 'M15 4v16', stroke: 'currentColor', strokeWidth: 1.6 })
      )
    }

    function Card(props) {
      var t = props.template
      var meta = [kindLabelOf(t)].concat((t.styles || []).slice(0, 1)).join(' · ')
      function openPreview() { props.onPreview(t.slug) }
      return h('article', {
        className: 'hg-card', tabIndex: 0, role: 'button', 'aria-label': '查看 ' + t.name,
        onClick: openPreview,
        onKeyDown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPreview() } }
      },
        h('div', { className: 'hg-thumb' },
          h('img', { src: thumbUrl(t.slug), alt: t.name + ' 模板缩略图', loading: 'lazy', draggable: 'false' }),
          h('button', {
            className: 'hg-remix', type: 'button',
            onClick: function (e) { e.stopPropagation(); props.onCompose(t.slug) },
            'aria-label': '用 ' + t.name + ' 做同款'
          }, h(RemixIcon), '做同款')
        ),
        h('div', { className: 'hg-card-body' },
          h('h3', null, t.name), h('p', null, t.tagline),
          h('div', { className: 'hg-card-meta' }, meta)
        )
      )
    }

    function PreviewModal(props) {
      var t = props.template
      var html = TEMPLATE_HTML[t.slug] || ''
      var isLanding = t.kind === 'landing'
      var isMotion = t.kind === 'motion'
      var isScroll = isLanding || isMotion
      var isCustom = !!t.custom
      var count = t.slide_count || 0
      var apiState = React.useRef(null)
      var curState = React.useState(0)
      var cur = curState[0]
      var railRef = React.useRef(null)
      var railState = React.useState(false)
      var railOpen = railState[0]
      React.useEffect(function () {
        var rail = railRef.current
        if (!rail) return
        var on = rail.querySelector('.hg-rail-item.on')
        if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' })
      }, [cur])

      function jump(i) {
        curState[1](i)
        if (apiState.current && apiState.current.goTo) apiState.current.goTo(i)
      }

      return h(Modal, { onClose: props.onClose, wide: true, full: true },
        h('div', { className: 'hg-modal-head' },
          h('div', { className: 'hg-modal-title' },
            h('b', null, t.name),
            (isScroll || isCustom) ? null : h('span', null, t.tagline),
            (isScroll || isCustom) ? h('span', { className: 'hg-modal-src' }, '来源：', h('a', {
              href: (t.source && t.source.url) || '#', target: '_blank', rel: 'noreferrer'
            }, sourceLabel(t) + '（' + ((t.source && t.source.license) || 'MIT') + '）')) : null
          ),
          h('div', { className: 'hg-modal-tools' },
            h('button', { className: 'hg-cta', type: 'button', onClick: function () { props.onCompose(t.slug) } }, h(RemixIcon), '做同款'),
            (!isScroll && count > 0) ? h('button', {
              className: 'hg-iconbtn hg-rail-toggle' + (railOpen ? ' on' : ''),
              type: 'button',
              title: railOpen ? '收起页面列表' : '展开页面列表',
              'aria-label': railOpen ? '收起页面列表' : '展开页面列表',
              'aria-expanded': railOpen,
              onClick: function () { railState[1](!railOpen) }
            }, h(RailIcon)) : null,
            h('button', { className: 'hg-iconbtn hg-close', type: 'button', 'aria-label': '关闭', onClick: props.onClose }, '×')
          )
        ),
        h('div', { className: 'hg-modal-body' },
          h('div', { className: 'hg-stage' + (isScroll ? ' fill' : '') },
            (isScroll || railOpen || isCustom) ? null : h('button', {
              className: 'hg-navbtn prev', type: 'button', 'aria-label': '上一页',
              onClick: function () { if (apiState.current) apiState.current.go(-1) }
            }, '‹'),
            h('div', { className: 'hg-frame' + (isScroll ? ' landing' : '') },
              (isScroll && !isCustom)
                ? h(ScrollFrame, { title: t.name + ' 预览', html: html })
                : h(ScaledFrame, {
                  title: t.name + ' 模板预览', html: html, apiRef: apiState, contain: railOpen,
                  onIndex: function (i) { curState[1](i) }
                })
            ),
            (isScroll || railOpen || isCustom) ? null : h('button', {
              className: 'hg-navbtn next', type: 'button', 'aria-label': '下一页',
              onClick: function () { if (apiState.current) apiState.current.go(1) }
            }, '›')
          ),
          (!isScroll && count > 0 && railOpen) ? h('aside', { className: 'hg-rail' },
            h('div', { className: 'hg-rail-head' },
              h('span', null, '全部页'),
              h('span', null, count + ' 页')
            ),
            h('div', { className: 'hg-rail-src' },
              h('b', null, '来源'),
              h('a', { href: (t.source && t.source.url) || '#', target: '_blank', rel: 'noreferrer' },
                sourceLabel(t) + '（' + ((t.source && t.source.license) || 'MIT') + '）')
            ),
            h('div', { className: 'hg-rail-list', ref: railRef },
              Array.from({ length: count }, function (_, i) {
                return h('button', {
                  key: i, type: 'button',
                  className: 'hg-rail-item' + (cur === i ? ' on' : ''),
                  onClick: function () { jump(i) },
                  title: '第 ' + (i + 1) + ' 页'
                },
                  h('img', { src: slideThumbUrl(t.slug, i + 1), alt: '第 ' + (i + 1) + ' 页', loading: 'lazy', draggable: 'false' }),
                  h('span', { className: 'n' }, (i + 1 < 10 ? '0' : '') + (i + 1))
                )
              })
            )
          ) : null
        )
      )
    }

    function ComposeModal(props) {
      var t = props.template
      var isLanding = t.kind === 'landing'
      var isCaptured = !!t.captured
      var formState = React.useState(function () { return Object.assign({}, SAMPLE_FORM) })
      var htmlState = React.useState('')
      var busyState = React.useState(false)
      var errState = React.useState('')
      var modeState = React.useState('fill')
      var sentState = React.useState(false)
      var importState = React.useState('')
      var previewApi = React.useRef(null)
      var fileRef = React.useRef(null)
      var form = formState[0]
      var html = htmlState[0]
      var mode = modeState[0]
      var isAI = mode === 'ai'

      function setField(key, value) {
        formState[1](function (prev) {
          var next = Object.assign({}, prev)
          next[key] = value
          return next
        })
      }

      function Field(props) {
        return h('div', { className: 'hg-field' },
          h('input', {
            value: props.value,
            placeholder: props.placeholder,
            onChange: function (e) { props.onChange(e.target.value) }
          })
        )
      }

      function toContent(f) {
        return {
          title: f.title,
          subtitle: f.subtitle,
          tag: f.tag,
          meta: f.meta,
          body: f.body,
          quote: f.quote,
          closing: f.closing,
          footer: f.footer,
          templateName: t.name,
          tocTitle: '目录',
          statsTitle: '关键数据',
          kind: t.kind,
          captured: !!t.captured
        }
      }

      function generate(useForm) {
        var f = useForm || form
        busyState[1](true)
        errState[1]('')
        Promise.resolve()
          .then(function () {
            return window.__HST_FILL__.render(TEMPLATE_HTML[t.slug], toContent(f))
          })
          .then(function (out) {
            htmlState[1](out)
            busyState[1](false)
          })
          .catch(function (error) {
            errState[1]('生成失败：' + (error && error.message ? error.message : String(error)))
            busyState[1](false)
          })
      }

      function importDoc(file) {
        if (!file) return
        var reader = new FileReader()
        reader.onload = function () {
          var parsed = parseImportedDoc(String(reader.result || ''), file.name)
          var next = Object.assign({}, form, {
            title: parsed.title || form.title,
            subtitle: parsed.subtitle || '',
            tag: '',
            meta: '',
            body: parsed.body || '',
            quote: '',
            closing: '',
            footer: ''
          })
          formState[1](next)
          importState[1]('已导入 ' + file.name)
          errState[1]('')
          if (!isAI) generate(next)
        }
        reader.readAsText(file, 'utf-8')
      }

      React.useEffect(function () { generate() }, [])

      function download() {
        var saved = html
        busyState[1](true)
        Promise.resolve()
          .then(function () {
            if (saved) return saved
            return window.__HST_FILL__.render(TEMPLATE_HTML[t.slug], toContent(form))
          })
          .then(function (out) {
            downloadHtml(safeFilename(form.title || t.name) + '-' + t.slug + '.html', out)
            busyState[1](false)
          })
          .catch(function (error) {
            errState[1]('下载失败：' + (error && error.message ? error.message : String(error)))
            busyState[1](false)
          })
      }

      function switchMode(next) {
        if (next === mode) return
        modeState[1](next)
        sentState[1](false)
        errState[1]('')
      }

      function buildPrompt() {
        var templateRoot = isLanding ? 'templates-landing' : 'templates'
        var entry = isLanding ? 'index.html' : 'template.html'
        var relPath = 'HTML style template/' + templateRoot + '/' + t.slug + '/' + entry
        var tplPath = relPath + '（相对当前工作区；如果不在当前工作区，则读 ~/.dsh/profiles/desktop/node_modules/html-style-template/' + templateRoot + '/' + t.slug + '/' + entry + '）'
        var styleText = (t.styles || []).join('、')
        var palette = (t.palette || []).map(function (c) {
          return (c.name || '') + ' ' + (c.hex || '')
        }).join('，')
        var fonts = t.fonts ? JSON.stringify(t.fonts) : ''
        var title = String(form.title || '').trim() || t.name
        var brief = String(form.body || '').trim()
        var contact = String(form.footer || '').trim()
        var kindLabel = isLanding ? '落地页' : '幻灯片 deck'
        var lines = [
          '请用 HTML 模板「' + t.name + '」的设计系统，帮我生成一个' + kindLabel + '。',
          '',
          '模板文件（请先读取）：' + tplPath,
          '模板类型：' + kindLabel,
          '设计风格：' + (styleText || '—'),
          '配色：' + (palette || '—'),
          '字体：' + (fonts || '—'),
          '',
          '主题：' + title,
          '需求 / 资料：',
          brief || '（没有额外资料，请按主题补全一套完整内容）',
          contact ? ('联系方式：' + contact) : '',
          '',
          '要求：',
          '1. 先读取模板文件，理解并复用它的 CSS、字体、配色、栅格、版式节奏、装饰元素与动效；不要改成通用默认样式，也不要引入 Tailwind 等新框架。',
          '2. 用上面的资料重写页面内容，删掉模板里的示例/占位文案；' + (isLanding ? '落地页保留首屏、内容区、页脚的结构。' : 'deck 保留封面、内容页、结尾页的结构。'),
          '3. 输出完整单文件 HTML：CSS 内联，不引用本地文件；Google Fonts 外链可以保留。',
          '4. 保存到当前工作区的 `HTML style template/generated/' + t.slug + '-' + safeFilename(title) + '.html`（目录不存在就创建），并在回复里给出这个文件路径。',
          '5. 不要反问，直接生成。'
        ]
        return lines.join('\n')
      }

      function pickSession(sessions) {
        var snap
        try { snap = sessions.list.getSnapshot() } catch (e) { return '' }
        var ids = (snap && snap.ids) || []
        var best = ''
        var bestScore = -Infinity
        for (var i = 0; i < ids.length; i++) {
          var id = ids[i]
          var row = (snap.byId && snap.byId[id]) || {}
          var ts = typeof row.updatedAt === 'number' ? row.updatedAt : Date.parse(row.updatedAt || '') || 0
          var score = ts + (row.running ? 1 : 0)
          if (score > bestScore) { bestScore = score; best = id }
        }
        return best
      }

      function conversationOf(scope) {
        if (!scope) return null
        try {
          var conv = scope.get ? scope.get('conversation') : scope.conversation
          return conv && typeof conv.send === 'function' ? conv : null
        } catch (e) { return null }
      }

      function sendToAI() {
        var ctx = window.__HST_CLIENT_CTX__
        var sessions = ctx && ctx.sessions
        if (!sessions) {
          errState[1]('当前窗口拿不到会话服务，请刷新 DSH 页面（Cmd+Shift+R）后重试。')
          return
        }
        if (!String(form.title || '').trim() && !String(form.body || '').trim()) {
          errState[1]('先写一下主题或需求，再交给 AI。')
          return
        }
        var sessionId = pickSession(sessions)
        if (!sessionId) {
          errState[1]('没有找到可发送的对话，请先在 DSH 里打开一个会话。')
          return
        }
        var prompt = buildPrompt()
        var task
        try {
          var conv = conversationOf(sessions.scope ? sessions.scope(sessionId) : null)
          if (conv) {
            task = Promise.resolve(conv.send(prompt))
          } else if (typeof sessions.using === 'function') {
            task = Promise.resolve(sessions.using(sessionId, { source: 'html-style-template' }, function (ref) {
              var live = conversationOf(ref.binding.ctx)
              if (!live) throw new Error('会话里没有可用的对话服务')
              return live.send(prompt)
            }))
          } else {
            throw new Error('当前对话尚未就绪')
          }
        } catch (error) {
          errState[1]('发送失败：' + (error && error.message ? error.message : String(error)))
          return
        }
        busyState[1](true)
        errState[1]('')
        task.then(function () {
          busyState[1](false)
          sentState[1](true)
        }).catch(function (error) {
          busyState[1](false)
          errState[1]('发送失败：' + (error && error.message ? error.message : String(error)))
        })
      }

      function modeTab(id, label) {
        return h('button', {
          type: 'button',
          className: 'hg-mode' + (mode === id ? ' on' : ''),
          onClick: function () { switchMode(id) }
        }, label)
      }

      var aiTags = (t.styles || []).concat([isLanding ? '落地页' : '幻灯片']).slice(0, 4)

      var aiCard = sentState[0]
        ? h('div', { className: 'hg-ai-card hg-ai-done' },
            h('div', { className: 'hg-ai-check' }, '✓'),
            h('h3', null, '已发送到对话'),
            h('p', { className: 'hg-ai-desc' }, 'AI 正在按「' + t.name + '」的设计系统生成页面。完成后会在对话里给出 HTML 文件路径，按路径打开即可。'),
            h('button', { type: 'button', className: 'hg-btn primary', onClick: props.onClose }, '关闭')
          )
        : h('div', { className: 'hg-ai-card' },
            h('div', { className: 'hg-ai-kicker' }, '✦ AI 生成'),
            h('h3', null, t.name),
            h('p', { className: 'hg-ai-desc' }, 'AI 会先读取这套模板的 HTML/CSS，再用你的主题和资料重写内容，保留字体、色板、栅格、装饰和动效。'),
            h('div', { className: 'hg-ai-tags' }, aiTags.map(function (s, i) {
              return h('span', { className: 'hg-chip', key: i }, s)
            })),
            h('ol', { className: 'hg-ai-steps' },
              h('li', null, '读取模板文件，提取设计 token 与版式结构'),
              h('li', null, '按主题与资料重写文案，清掉示例内容'),
              h('li', null, '输出单文件 HTML，保存到 generated/ 目录')
            ),
            h('p', { className: 'hg-ai-note' }, '生成在当前对话里进行，通常需要几十秒；发送后可以继续补充要求。')
          )

      var formPanel = h('div', { className: 'hg-form' },
        h('div', { className: 'hg-modes' }, modeTab('fill', '模板填充'), modeTab('ai', 'AI 生成')),
        isAI
          ? h('div', null,
              h('h4', null, '主题'),
              h(Field, {
                value: form.title,
                placeholder: '例如：新品发布会',
                onChange: function (v) { setField('title', v) }
              }),
              h('h4', null, '需求 / 资料'),
              h('div', { className: 'hg-field' },
                h('textarea', {
                  rows: 14,
                  value: form.body,
                  placeholder: '写下目标受众、要点、数据、页面结构，或直接粘贴文档内容。',
                  onChange: function (e) { setField('body', e.target.value) }
                }),
                h('div', { className: 'hg-fieldbar' },
                  h('button', { type: 'button', className: 'hg-btn tiny', onClick: function () { if (fileRef.current) fileRef.current.click() } }, '导入文档'),
                  importState[0] ? h('span', { className: 'hg-imported' }, importState[0]) : h('span', { className: 'hg-hint' }, '支持 .md / .txt / .html')
                )
              ),
              h('h4', null, '联系方式（可选）'),
              h(Field, {
                value: form.footer,
                placeholder: '邮箱或网址，会作为页面落款',
                onChange: function (v) { setField('footer', v) }
              })
            )
          : h('div', null,
              h('div', { className: 'hg-form-cols' },
                h('div', null,
                  h('h4', null, '标题'),
                  h(Field, { value: form.title, placeholder: '封面标题', onChange: function (v) { setField('title', v) } }),
                  h('h4', null, '副标题'),
                  h(Field, { value: form.subtitle, placeholder: '一句话说明', onChange: function (v) { setField('subtitle', v) } }),
                  h('h4', null, '标签'),
                  h(Field, { value: form.tag, placeholder: '如：SEED ROUND · APACHE-2.0', onChange: function (v) { setField('tag', v) } }),
                  h('h4', null, '日期 / 备注'),
                  h(Field, { value: form.meta, placeholder: '如：2026 · 种子轮', onChange: function (v) { setField('meta', v) } }),
                  h('h4', null, '金句（可选）'),
                  h(Field, { value: form.quote, placeholder: '一句引用', onChange: function (v) { setField('quote', v) } }),
                  h('h4', null, '结尾语'),
                  h(Field, { value: form.closing, placeholder: '如：一起把设计还给创作者', onChange: function (v) { setField('closing', v) } }),
                  h('h4', null, '联系方式'),
                  h(Field, { value: form.footer, placeholder: '邮箱或网址', onChange: function (v) { setField('footer', v) } })
                ),
                h('div', null,
                  h('h4', null, isCaptured ? '内容大纲（抓取模板只替换首屏）' : '内容大纲'),
                  isCaptured
                    ? h('p', { className: 'hg-hint' }, '抓取的真实站点模板：保留整页设计，只替换首屏标题、副标题、主按钮和页脚版权。')
                    : null,
                  h('div', { className: 'hg-field' },
                    h('textarea', {
                      rows: 20,
                      value: form.body,
                      placeholder: '## 章节标题\n正文段落\n- 列表项 | 说明',
                      onChange: function (e) { setField('body', e.target.value) }
                    }),
                    h('div', { className: 'hg-fieldbar' },
                      h('button', { type: 'button', className: 'hg-btn tiny', onClick: function () { if (fileRef.current) fileRef.current.click() } }, '导入文档'),
                      importState[0] ? h('span', { className: 'hg-imported' }, importState[0]) : h('span', { className: 'hg-hint' }, '支持 .md / .txt / .html')
                    )
                  )
                )
              )
            ),
        h('input', {
          ref: fileRef,
          type: 'file',
          accept: '.md,.markdown,.txt,.html,.htm',
          style: { display: 'none' },
          onChange: function (e) {
            var file = e.target.files && e.target.files[0]
            importDoc(file)
            e.target.value = ''
          }
        }),
        errState[0] ? h('div', { className: 'hg-error' }, errState[0]) : null,
        isAI
          ? h('div', { className: 'hg-actions' },
              h('span', { className: 'hg-hint' }, 'AI 生成会在当前对话中继续，完成后返回文件路径。'),
              h('button', {
                type: 'button',
                className: 'hg-btn primary',
                disabled: busyState[0],
                onClick: sendToAI
              }, busyState[0] ? '发送中…' : '交给 AI 生成 →')
            )
          : h('div', { className: 'hg-actions' },
              h('button', {
                type: 'button',
                className: 'hg-btn',
                disabled: busyState[0],
                onClick: function () { generate() }
              }, busyState[0] ? '生成中…' : '刷新预览'),
              h('button', {
                type: 'button',
                className: 'hg-btn primary',
                disabled: busyState[0],
                onClick: download
              }, '下载 HTML')
            )
      )

      var previewPanel = h('div', { className: 'hg-preview' + (isAI ? ' hg-preview-ai' : '') },
        h('div', { className: 'hg-preview-bar' },
          h('span', null, isAI ? 'AI 生成' : '实时预览'),
          isAI ? null : h('span', { className: 'hg-preview-hint' }, '1920 × 1080')
        ),
        isAI
          ? h('div', { className: 'hg-ai-wrap' }, aiCard)
          : h('div', { className: 'hg-preview-stage' },
              busyState[0] && !html ? h('div', { className: 'hg-preview-empty' }, '正在生成…') : null,
              h('div', { className: 'hg-preview-frame' + (isLanding ? ' landing' : '') },
                h(ScaledFrame, {
                  apiRef: previewApi,
                  html: html,
                  onIndex: function (i) { previewApi._index = i },
                  contain: false
                })
              ),
              isLanding ? null : h('button', {
                type: 'button',
                className: 'hg-navbtn prev',
                onClick: function () { if (previewApi.current) previewApi.current.go(-1) }
              }, '‹'),
              isLanding ? null : h('button', {
                type: 'button',
                className: 'hg-navbtn next',
                onClick: function () { if (previewApi.current) previewApi.current.go(1) }
              }, '›')
            )
      )

      return h(Modal, { onClose: props.onClose, wide: true },
        h('div', { className: 'hg-modal-head' },
          h('div', { className: 'hg-modal-titles' },
            h('b', null, t.name),
            h('p', null, isAI ? '写清主题和需求，AI 读取模板的设计系统生成新页面。' : t.tagline)
          ),
          h('div', { className: 'hg-modal-tools' },
            h('button', {
              type: 'button',
              className: 'hg-cta sub',
              onClick: function () { props.onPreview(t) }
            }, '看原模板'),
            isAI ? null : h('button', {
              type: 'button',
              className: 'hg-cta',
              disabled: busyState[0],
              onClick: download
            }, '下载 HTML'),
            h('button', {
              type: 'button',
              className: 'hg-iconbtn hg-close',
              'aria-label': '关闭',
              onClick: props.onClose
            }, '×')
          )
        ),
        h('div', { className: 'hg-modal-body' },
          h('div', { className: 'hg-compose' },
            formPanel,
            previewPanel
          )
        )
      )
    }

    function Gallery() {
      var queryState = React.useState('')
      var filterState = React.useState('all')
      var previewState = React.useState(null)
      var noticeState = React.useState('')
      var removedState = React.useState([])

      var baseList = React.useMemo(function () {
        var arr = TEMPLATES.filter(function (t) {
          if (removedState[0].indexOf(t.slug) >= 0) return false
          var f = filterState[0]
          if (f === 'deck' || f === 'landing' || f === 'motion') {
            if ((t.kind || 'deck') !== f) return false
          } else if (f !== 'all') {
            if ((t.styles || []).indexOf(f) < 0) return false
          }
          return true
        })
        return arr
      }, [filterState[0], removedState[0]])

      var list = React.useMemo(function () {
        var q = queryState[0].trim().toLowerCase()
        if (!q) return baseList
        return baseList.filter(function (t) {
          var hay = [t.slug, t.name, t.tagline, (t.mood || []).join(' '), (t.tone || []).join(' '), (t.styles || []).join(' '), (t.occasion || []).join(' '), t.best_for || ''].join(' ').toLowerCase()
          return hay.indexOf(q) >= 0
        })
      }, [baseList, queryState[0]])

      var counts = React.useMemo(function () {
        var byKind = { deck: 0, landing: 0, motion: 0 }
        var byStyle = {}
        for (var i = 0; i < STYLE_TAGS.length; i++) byStyle[STYLE_TAGS[i]] = 0
        for (var j = 0; j < TEMPLATES.length; j++) {
          var t = TEMPLATES[j]
          var k = t.kind || 'deck'
          if (byKind[k] != null) byKind[k]++
          var tags = t.styles || []
          for (var n = 0; n < tags.length; n++) {
            if (byStyle[tags[n]] != null) byStyle[tags[n]]++
          }
        }
        return { byKind: byKind, byStyle: byStyle }
      }, [removedState[0]])

      var typeOptions = React.useMemo(function () {
        return [['deck', '幻灯片'], ['landing', '落地页'], ['motion', '动效']].filter(function (pair) {
          return counts.byKind[pair[0]] > 0
        })
      }, [counts])

      var visibleStyleTags = React.useMemo(function () {
        return STYLE_TAGS.filter(function (tag) { return counts.byStyle[tag] > 0 })
      }, [counts])

      React.useEffect(function () {
        var f = filterState[0]
        if (f === 'all') return
        var alive = f === 'deck' || f === 'landing' || f === 'motion'
          ? counts.byKind[f] > 0
          : counts.byStyle[f] > 0
        if (!alive) filterState[1]('all')
      }, [filterState[0], counts])

      var previewTemplate = previewState[0] ? templateBySlug(previewState[0]) : null
      var modalOpen = !!previewState[0]

      function remix(slug) {
        var t = templateBySlug(slug)
        if (!t) return
        var prompt = buildRemixPrompt(t)
        previewState[1](null)
        // 优先新建一个会话，并直接把提示词初始化进它的输入框。
        var clientCtx = window.__HST_CLIENT_CTX__
        var uiWs = clientCtx && (typeof clientCtx.get === 'function' ? clientCtx.get('uiWorkspace') : clientCtx.uiWorkspace)
        if (uiWs && typeof uiWs.startSession === 'function') {
          try {
            uiWs.startSession(undefined, { prompt: prompt, whenDraftExists: 'replace' })
            setTimeout(function () {
              var b = window.__HST_INPUT__
              if (b && b.actions && typeof b.actions.focus === 'function') {
                try { b.actions.focus() } catch (e) {}
              }
            }, 450)
            return
          } catch (e) {}
        }
        var bridge = window.__HST_INPUT__
        if (bridge && bridge.actions && typeof bridge.actions.setDraft === 'function') {
          bridge.actions.setDraft(prompt)
          if (typeof bridge.actions.focus === 'function') {
            setTimeout(function () { try { bridge.actions.focus() } catch (e) {} }, 0)
          }
          noticeState[1]('已填入对话框，补充主题和资料后发送即可')
          setTimeout(function () { noticeState[1]('') }, 3200)
          return
        }
        noticeState[1]('找不到输入框，请先打开一个对话后重试')
        setTimeout(function () { noticeState[1]('') }, 3600)
      }

      return h('div', { className: 'hg-shell' + (modalOpen ? ' modal-open' : '') },
        h('header', { className: 'hg-head' },
          h('div', { className: 'hg-brand' },
            h('h1', null, 'HTML style template')
          ),
          h('div', { className: 'hg-head-tools' },
            h('span', { className: 'hg-count' }, '共 ' + list.length + ' 套'),
            h('label', { className: 'hg-search' },
              h(IconSearch),
              h('input', {
                value: queryState[0],
                onChange: function (e) { queryState[1](e.target.value) },
                placeholder: '搜索模板或使用场景',
                'aria-label': '搜索模板'
              })
            )
          )
        ),
        h('div', { className: 'hg-filters' },
          [['all', '全部']].concat(typeOptions).map(function (pair) {
            return h('button', {
              key: 'f-' + pair[0],
              type: 'button',
              className: 'hg-filter' + (filterState[0] === pair[0] ? ' on' : ''),
              onClick: function () { filterState[1](pair[0]) }
            }, pair[1])
          }),
          visibleStyleTags.map(function (tag) {
            return h('button', {
              key: 'f-' + tag,
              type: 'button',
              title: STYLE_HINTS[tag] || tag,
              'aria-label': tag + '：' + (STYLE_HINTS[tag] || tag),
              className: 'hg-filter' + (filterState[0] === tag ? ' on' : ''),
              onClick: function () { filterState[1](tag) }
            }, tag)
          })
        ),
        h('div', { className: 'hg-scroll-wrap' },
          h('div', { className: 'hg-scroll' },
            list.length
              ? h('div', { className: 'hg-grid' }, list.map(function (t) {
                return h(Card, {
                  key: t.slug,
                  template: t,
                  onPreview: function (slug) { previewState[1](slug) },
                  onCompose: remix
                })
              }))
              : h('div', { className: 'hg-empty' }, '没有匹配的模板，换个关键词试试。')
          )
        ),
        previewTemplate ? h(PreviewModal, {
          template: previewTemplate,
          onClose: function () { previewState[1](null) },
          onCompose: remix
        }) : null,
        noticeState[0] ? h('div', { className: 'hg-toast' }, noticeState[0]) : null
      )
    }

    function InputBridge(props) {
      React.useEffect(function () {
        if (props && props.inputActions && props.inputActions.setDraft) {
          window.__HST_INPUT__ = { sessionId: props.sessionId, actions: props.inputActions, at: Date.now() }
        }
      })
      return null
    }

    function Editor() {
      return h(Gallery)
    }
