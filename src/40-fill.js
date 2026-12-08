    // ── 模板填充引擎 ──────────────────────────────────────────────────────────
    // 输入：上游模板的完整 HTML + 用户内容；输出：一份仍然保留模板 CSS / JS /
    // 类名 / 装饰的独立 HTML。做法是：
    //   1. 在 sandbox="allow-same-origin"（脚本被浏览器拦掉）的 iframe 里解析模板，
    //      这样既有真实 computed style 可以量溢出，又不会让模板自带的导航脚本
    //      在序列化前把 DOM 改脏。
    //   2. 识别封面 / 目录 / 章节页 / 卡片页 / 数据页 / 引用页 / 结尾页。
    //   3. 把内容按页型填进去，删掉没用到的页，按需克隆正文页，再统一重排页码。
    //   4. 导出 <!doctype html> + 完整文档，外部 deck-stage.js 在构建期已内联。

    var HST_SLIDE_ACTIVE = ['active', 'is-active', 'current', 'visible', 'show', 'on']
    var HST_CHROME_SEL = '.slide-meta,.slide-foot,.slide-chrome,.topbar,.nav-dots,.nav-dot,.pagination,.slide-counter,.counter,.progress,.page-number,.deck-footer,.chrome,.footer,.foot,.meta-row,.page-counter'
    var HST_LABEL_RE = /(^|\s)(label|kicker|eyebrow|tag|badge|meta|num|number|index|caption|footnote|chrome|date|author|byline|brand|logo|nav)(\s|$)/i
    var HST_SKIP_TAG = /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|SVG|PATH|G|DEFS|CLIPPATH|LINEARGRADIENT|RADIALGRADIENT|STOP|RECT|CIRCLE|ELLIPSE|POLYGON|POLYLINE|LINE|TEXT|TSPAN|USE|SYMBOL|PATTERN|MASK|FILTER|FOREIGNOBJECT)$/

    function hstNormSpace(text) {
      return String(text == null ? '' : text).replace(/\s+/g, ' ').trim()
    }

    function hstCleanInline(text) {
      var s = String(text == null ? '' : text)
      s = s.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
      s = s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      s = s.replace(/`([^`]+)`/g, '$1')
      s = s.replace(/(\*\*|__)(.*?)\1/g, '$2')
      s = s.replace(/(\*|_)(.*?)\1/g, '$2')
      s = s.replace(/^>\s?/gm, '')
      return hstNormSpace(s)
    }

    // 文本节点遍历：跳过 script / style / svg 等非可见文字。
    function hstText(el) {
      if (!el) return ''
      var doc = el.ownerDocument
      var walker = doc.createTreeWalker(el, 4, {
        acceptNode: function (node) {
          var p = node.parentElement
          if (!p) return 2
          if (HST_SKIP_TAG.test(p.tagName)) return 2
          return 1
        }
      })
      var out = ''
      var node
      while ((node = walker.nextNode())) out += node.nodeValue + ' '
      return hstNormSpace(out)
    }

    function hstVisible(el) {
      if (!el || !el.isConnected) return false
      if (el.closest('[hidden],[aria-hidden="true"]')) return false
      var view = el.ownerDocument.defaultView
      if (!view) return true
      var cs = view.getComputedStyle(el)
      if (!cs || cs.display === 'none' || cs.visibility === 'hidden') return false
      return true
    }

    function hstIsChrome(el) {
      return !!(el && el.closest && el.closest(HST_CHROME_SEL))
    }

    function hstIsPageNumber(text) {
      var t = hstNormSpace(text)
      if (!t) return false
      return /^(?:\d{1,3}\s*[/·–—]\s*\d{1,3}|\d{1,3}\s+of\s+\d{1,3}|page\s+\d{1,3}\s+of\s+\d{1,3})$/i.test(t)
    }

    function hstIsPlaceholder(text) {
      var t = hstNormSpace(text).toLowerCase()
      if (!t) return false
      return /\[[^\]]{1,48}\]/.test(t) ||
        /lorem ipsum/.test(t) ||
        /\bplaceholder\b/.test(t) ||
        /\b(filler|sample|dummy|example)\b/.test(t) ||
        /your (title|text|headline|name|content) here/.test(t) ||
        /insert (your )?(title|text|headline|content)/.test(t)
    }

    function hstPad2(n) {
      return (n < 10 ? '0' : '') + n
    }

    function hstFirstClause(text, maxWords) {
      var s = hstNormSpace(text)
      if (!s) return ''
      var parts = s.split(/[。！？!?；;\n]/)
      s = parts[0] || s
      var words = s.split(/\s+/)
      if (maxWords && words.length > maxWords) s = words.slice(0, maxWords).join(' ')
      if (s.length > 46) s = s.slice(0, 46).replace(/[，,、\s]+$/, '') + '…'
      return s
    }

    // ── 内容解析 ──────────────────────────────────────────────────────────────
    // 约定：## 或 ### 开新章节；- / * / 1. 是列表块；空行分段；# 也当章节标题。
    function hstParseContent(raw) {
      var text = String(raw == null ? '' : raw).replace(/\r\n?/g, '\n')
      var sections = []
      var cur = null
      var para = []

      function ensure() {
        if (!cur) cur = { heading: '', lead: '', blocks: [] }
        return cur
      }
      function flushPara() {
        if (!para.length) return
        var t = hstCleanInline(para.join(' '))
        para = []
        if (!t) return
        ensure()
        if (!cur.lead) cur.lead = t
        else cur.blocks.push({ text: t, list: false })
      }
      function flushSection() {
        flushPara()
        if (!cur) return
        if (!cur.heading && !cur.lead && !cur.blocks.length) { cur = null; return }
        if (!cur.heading && sections.length) {
          var prev = sections[sections.length - 1]
          if (!prev.lead) prev.lead = cur.lead
          else if (cur.lead) prev.blocks.push({ text: cur.lead, list: false })
          prev.blocks = prev.blocks.concat(cur.blocks)
        } else {
          sections.push(cur)
        }
        cur = null
      }

      text.split('\n').forEach(function (line) {
        var t = line.trim()
        if (/^#{1,6}\s+/.test(t)) {
          flushSection()
          cur = { heading: hstCleanInline(t.replace(/^#{1,6}\s+/, '')), lead: '', blocks: [] }
        } else if (/^([-*+•]|\d+[.)])\s+/.test(t)) {
          flushPara()
          ensure()
          cur.blocks.push({ text: hstCleanInline(t.replace(/^([-*+•]|\d+[.)])\s+/, '')), list: true })
        } else if (!t) {
          flushPara()
        } else {
          para.push(t)
        }
      })
      flushSection()

      if (!sections.length && text.trim()) {
        sections.push({ heading: '', lead: hstCleanInline(text), blocks: [] })
      }
      return sections
    }

    function hstBlockLabel(block) {
      var m = String(block.text || '').match(/^([^|｜:：]{1,18})\s*[|｜:：]\s*(.+)$/)
      if (m) return { label: hstNormSpace(m[1]), text: hstNormSpace(m[2]) }
      return { label: '', text: hstNormSpace(block.text) }
    }

    function hstSectionLabel(section, index) {
      return '0' + (index + 1) + ' / ' + (section.heading || 'SECTION')
    }

    // ── 幻灯片识别 ────────────────────────────────────────────────────────────
    function hstSlides(doc) {
      var slides = Array.prototype.slice.call(doc.querySelectorAll('.slide'))
      slides = slides.filter(function (el) {
        var p = el.parentElement
        if (p && p.closest('.slide')) return false
        if (el.closest('.mini-slide') || el.closest('.overview')) return false
        return true
      })
      if (!slides.length) {
        var stage = doc.querySelector('deck-stage')
        if (stage) {
          slides = Array.prototype.slice.call(stage.children).filter(function (el) {
            return el.nodeType === 1 && (el.tagName === 'SECTION' || el.className)
          })
        }
      }
      if (!slides.length) {
        slides = Array.prototype.slice.call(doc.querySelectorAll('[data-slide]')).filter(function (el) {
          var p = el.parentElement
          return !p || !p.closest('[data-slide]')
        })
      }
      return slides
    }

    function hstClassify(slide, index, total, group) {
      var cls = ' ' + (slide.className || '') + ' '
      var id = ' ' + (slide.id || '') + ' '
      var text = (cls + id + ' ' + hstText(slide)).toLowerCase()
      if (index === 0) return 'cover'
      // 最后一页一律当作结尾页：绝大多数模板的末页是结束/联系/谢谢页。
      if (index === total - 1) return 'closing'
      if (/table of contents|contents|agenda|目录|大纲/.test(text) || /(^| )(toc|agenda|contents)( |$)/i.test(cls)) return 'toc'
      if (/quote|testimonial|pullquote/.test(cls)) return 'quote'
      if (/chapter|section-cover|divider|statement|manifesto/.test(cls)) return 'chapter'
      if (/stats|metric|numbers|kpi|figures/.test(cls)) return 'stats'
      group = group || hstRepeatedGroup(slide)
      if (group && group.count >= 2) return 'cards'
      if (/split|two-col|two-col|columns/.test(cls)) return 'split'
      return 'generic'
    }

    function hstRepeatedGroup(slide) {
      var best = null
      var all = slide.querySelectorAll('*')
      for (var i = 0; i < all.length; i++) {
        var parent = all[i]
        if (parent.children.length < 2 || parent.children.length > 12) continue
        if (hstIsChrome(parent)) continue
        if (/\b(title|heading|headline|display)\b/i.test(parent.getAttribute('class') || '') || /^H[1-3]$/.test(parent.tagName)) continue
        var groups = {}
        for (var j = 0; j < parent.children.length; j++) {
          var child = parent.children[j]
          if (child.nodeType !== 1) continue
          var first = (child.getAttribute('class') || '').trim().split(/\s+/)[0] || ''
          var key = child.tagName + '|' + first.replace(/[-_]?\d+$/, '')
          if (!groups[key]) groups[key] = []
          groups[key].push(child)
        }
        Object.keys(groups).forEach(function (key) {
          var items = groups[key]
          if (items.length < 2) return
          var valid = items.filter(function (el) {
            var txt = hstText(el)
            if (!txt || txt.length < 2) return false
            if (hstIsChrome(el)) return false
            if (el.querySelector('script,style')) return false
            return true
          })
          if (valid.length < 2) return
          var pcls = ' ' + (parent.className || '') + ' '
          var icls = ' ' + (valid[0].className || '') + ' '
          var score = valid.length * 3
          if (/card|item|step|col|feat|pillar|metric|stat|row|entry|point|feature|tile|block|panel|cell|agenda|list/i.test(icls)) score += 24
          if (/grid|row|cards|columns|list|items|steps|metrics|agenda|features|pillars/i.test(pcls)) score += 12
          if (/nav|dots|pagination|footer|meta|chrome|deco|orbit|pill|tag|badge/i.test(icls + pcls)) score -= 40
          if (/^(UL|OL)$/.test(parent.tagName)) score += 8
          if (valid.every(function (el) { return !!el.querySelector('h1,h2,h3,h4,strong,.title,.heading,.name') })) score += 10
          if (score > (best ? best.score : 0)) best = { parent: parent, items: valid, score: score, count: valid.length, isList: /^(UL|OL)$/.test(parent.tagName) }
        })
      }
      return best
    }

    function hstIsGroupChild(el, group) {
      if (!group) return false
      for (var i = 0; i < group.items.length; i++) {
        if (group.items[i] === el || group.items[i].contains(el)) return true
      }
      return false
    }

    function hstHeadline(slide, group) {
      var doc = slide.ownerDocument
      var view = doc.defaultView
      var cands = slide.querySelectorAll('h1,h2,h3,h4,h5,h6,.title,.heading,.headline,.display,.h1,.h2,.h3,.close-big,.closing-title,.thank-you,.thanks,.end-title,.outro-title,[class*="title"],[class*="heading"],[class*="headline"],[class*="display"],[class*="close-big"],[class*="closing-title"]')
      var best = null
      var bestScore = -1e9
      var slideRect = slide.getBoundingClientRect()
      for (var i = 0; i < cands.length; i++) {
        var el = cands[i]
        if (hstIsChrome(el)) continue
        if (hstIsGroupChild(el, group)) continue
        if (!hstVisible(el)) continue
        var txt = hstText(el)
        if (!txt || hstIsPageNumber(txt)) continue
        var cls = ' ' + (el.className || '') + ' '
        var score = 0
        var tag = el.tagName
        score += tag === 'H1' ? 120 : tag === 'H2' ? 100 : tag === 'H3' ? 72 : tag === 'H4' ? 48 : 24
        if (/ title | heading | headline | display | h1 | h2 /i.test(cls)) score += 26
        if (HST_LABEL_RE.test(cls)) score -= 130
        if (el.querySelector('h1,h2,h3,h4,.title,.heading,.display')) score -= 60
        var fs = 0
        try { fs = parseFloat(view.getComputedStyle(el).fontSize) || 0 } catch (e) {}
        score += Math.min(fs, 180) * 0.5
        var r = el.getBoundingClientRect()
        if (r.top - slideRect.top < slideRect.height * 0.55) score += 24
        if (txt.length > 100) score -= 26
        if (/\.(png|jpe?g|webp|svg)$/i.test(txt)) score -= 80
        if (score > bestScore) { bestScore = score; best = el }
      }
      return best
    }

    function hstLead(slide, headline, group) {
      var doc = slide.ownerDocument
      var cands = slide.querySelectorAll('.subtitle,.tagline,.lead,.lede,.desc,.description,.summary,.intro,.dek,.subhead,.hero-subtitle,.hero-tagline,.cover-sub,.sub,.caption,.close-sub,.closing-subtitle,.closing-sub,.contact-value,p,[class*="close-sub"],[class*="closing-sub"]')
      var best = null
      var bestScore = -1e9
      var hr = headline ? headline.getBoundingClientRect() : null
      for (var i = 0; i < cands.length; i++) {
        var el = cands[i]
        if (el === headline || (headline && headline.contains(el))) continue
        if (hstIsChrome(el)) continue
        if (hstIsGroupChild(el, group)) continue
        if (!hstVisible(el)) continue
        var txt = hstText(el)
        if (!txt || txt.length < 3 || hstIsPageNumber(txt)) continue
        var cls = ' ' + (el.className || '') + ' '
        if (HST_LABEL_RE.test(cls) && !/lead|desc|subtitle|tagline|summary|intro|dek|subhead/i.test(cls)) continue
        var score = 0
        if (/subtitle|tagline|lead|lede|desc|description|summary|intro|dek|subhead|hero-subtitle|hero-tagline|cover-sub/i.test(cls)) score += 60
        if (el.tagName === 'P') score += 20
        var r = el.getBoundingClientRect()
        if (hr) {
          var gap = Math.abs(r.top - hr.bottom)
          score += Math.max(0, 40 - gap / 8)
        }
        if (/kicker|eyebrow|label|meta/i.test(cls)) score -= 80
        if (txt.length > 320) score -= 20
        if (score > bestScore) { bestScore = score; best = el }
      }
      return best
    }

    function hstBodySlots(slide, headline, lead, group) {
      var cands = slide.querySelectorAll('p,li,blockquote,dd,figcaption,[class*="desc"],[class*="body"],[class*="text"],[class*="copy"],[class*="note"],[class*="quote"],[class*="lead"]')
      var out = []
      for (var i = 0; i < cands.length; i++) {
        var el = cands[i]
        if (el === headline || (headline && headline.contains(el))) continue
        if (el === lead || (lead && lead.contains(el))) continue
        if (hstIsChrome(el)) continue
        if (hstIsGroupChild(el, group)) continue
        if (!hstVisible(el)) continue
        if (el.closest('svg')) continue
        var txt = hstText(el)
        if (!txt || txt.length < 2 || hstIsPageNumber(txt)) continue
        var cls = ' ' + (el.className || '') + ' '
        if (HST_LABEL_RE.test(cls) && !/desc|body|text|copy|note|quote|lead|list/i.test(cls)) continue
        // 只取叶子候选，避免 wrapper 与内部 p 重复。
        if (el.querySelector('p,li,blockquote,dd,figcaption')) continue
        out.push(el)
      }
      return out
    }

    function hstMainList(slide) {
      var lists = slide.querySelectorAll('ul,ol')
      for (var i = 0; i < lists.length; i++) {
        var list = lists[i]
        if (hstIsChrome(list)) continue
        var lis = Array.prototype.filter.call(list.children, function (el) { return el.tagName === 'LI' })
        if (lis.length >= 2) return list
      }
      return null
    }

    function hstCardParts(card) {
      var heading = card.querySelector('h1,h2,h3,h4,h5,h6,.title,.heading,.name,.card-title,.label,strong')
      var bodyCands = card.querySelectorAll('p,.desc,.description,.text,.body,.copy,.card-body,.note,.sub,.lede,.lead')
      var body = null
      for (var bi2 = 0; bi2 < bodyCands.length; bi2++) {
        var bc = bodyCands[bi2]
        var onlyBr = true
        for (var bk = 0; bk < bc.children.length; bk++) {
          if (bc.children[bk].tagName !== 'BR') { onlyBr = false; break }
        }
        if (onlyBr && hstText(bc)) { body = bc; break }
      }
      var num = card.querySelector('.num,.number,.step-num,.index,.count,.stat-num,.agenda-num,.metric-value,.value')
      if (!heading) {
        var all = Array.prototype.slice.call(card.querySelectorAll('*')).filter(function (el) {
          if (el.tagName === 'SVG' || !hstText(el)) return false
          for (var c = 0; c < el.children.length; c++) {
            if (el.children[c].tagName !== 'BR') return false
          }
          var t = hstText(el).trim()
          if (/^\d{1,3}[%+×]?$/.test(t)) return false
          if (/(^|\s)(n|num|number|index|count|step-num|stat-number|value|plus)(\s|$)/.test(el.className || '')) return false
          return true
        })
        if (all.length) heading = all[0]
        if (!body && all.length > 1) body = all[1]
      }
      return { heading: heading, body: body, num: num }
    }

    // ── 文本写入 ──────────────────────────────────────────────────────────────
    function hstSetPlain(el, text) {
      if (!el) return
      el.textContent = String(text == null ? '' : text)
      el.setAttribute('data-hst-filled', '1')
    }

    function hstLeaves(el) {
      var out = []
      ;(function walk(node) {
        for (var child = node.firstChild; child; child = child.nextSibling) {
          if (child.nodeType === 3) {
            if (child.nodeValue && child.nodeValue.trim()) out.push(child)
          } else if (child.nodeType === 1) {
            if (HST_SKIP_TAG.test(child.tagName) || child.tagName === 'BR') continue
            if (!child.children.length) {
              if (hstText(child)) out.push(child)
            } else {
              walk(child)
            }
          }
        }
      })(el)
      return out
    }

    function hstSetLeaf(leaf, text) {
      if (!leaf) return
      var host = leaf.nodeType === 1 ? leaf : leaf.parentElement
      if (host && host.setAttribute) host.setAttribute('data-hst-filled', '1')
      if (leaf.nodeType === 3) { leaf.nodeValue = text; return }
      var inner = hstLeaves(leaf)
      if (inner.length <= 1) { leaf.textContent = text; return }
      var chunks = hstSplitText(text, inner.length)
      inner.forEach(function (node, i) { hstSetLeaf(node, chunks[i] || '') })
    }

    function hstSplitText(text, n) {
      text = hstNormSpace(text)
      if (n <= 1) return [text]
      if (!text) return new Array(n).fill('')
      var words = text.split(/\s+/).filter(Boolean)
      if (!/[\u4e00-\u9fff]/.test(text) && words.length >= 1) {
        var latin = words.slice(0, n)
        while (latin.length < n) latin.push('')
        return latin
      }
      if (words.length >= n) {
        var chunks = []
        var total = text.length
        var target = total / n
        var cur = []
        var curLen = 0
        for (var i = 0; i < words.length; i++) {
          var w = words[i]
          var remainSlots = n - chunks.length - 1
          var remainWords = words.length - i
          if (cur.length && (curLen + w.length > target * 1.25 || remainWords <= remainSlots) && cur.length) {
            chunks.push(cur.join(' '))
            cur = []
            curLen = 0
          }
          cur.push(w)
          curLen += w.length + 1
          if (chunks.length === n - 1) { cur = cur.concat(words.slice(i + 1)); break }
        }
        if (cur.length) chunks.push(cur.join(' '))
        while (chunks.length < n) chunks.push('')
        return chunks.slice(0, n)
      }
      // 纯中文：按字符均分，尽量落在标点后。
      var chars = text.split('')
      var per = Math.ceil(chars.length / n)
      var out = []
      var pos = 0
      for (var k = 0; k < n; k++) {
        var end = Math.min(chars.length, pos + per)
        if (k < n - 1) {
          for (var p = end; p > pos + 1; p--) {
            if (/[，,、。；;：:！!？?\s]/.test(chars[p - 1])) { end = p; break }
          }
        }
        out.push(chars.slice(pos, end).join(''))
        pos = end
      }
      return out
    }

    function hstFillRich(el, text) {
      if (!el) return
      text = String(text == null ? '' : text)
      el.setAttribute('data-hst-filled', '1')
      if (!text) { el.textContent = ''; return }
      var blocks = Array.prototype.filter.call(el.children, function (child) {
        return /^(DIV|P)$/.test(child.tagName) || /row|line/i.test(child.className || '')
      }).filter(function (child) { return hstText(child) })
      if (blocks.length >= 2 && blocks.length <= 4 && !el.querySelector('br')) {
        var chunks = hstSplitText(text, blocks.length)
        blocks.forEach(function (child, i) { hstSetLeaf(child, chunks[i] || '') })
        return
      }
      var leaves = hstLeaves(el)
      if (leaves.length <= 1) { el.textContent = text; return }
      var parts = hstSplitText(text, leaves.length)
      leaves.forEach(function (leaf, i) { hstSetLeaf(leaf, parts[i] || '') })
    }

    // ── 溢出收缩 ──────────────────────────────────────────────────────────────
    function hstBoxOf(el) {
      var node = el
      while (node && node !== el.ownerDocument.body) {
        var cs = node.ownerDocument.defaultView.getComputedStyle(node)
        if (cs && (cs.overflow === 'hidden' || cs.overflowY === 'hidden')) return node
        var cls = ' ' + (node.className || '') + ' '
        if (/card|pillar|metric|step|feat|item|panel|tile|cell/i.test(cls)) return node
        node = node.parentElement
      }
      return el.closest('.slide') || el.ownerDocument.body
    }

    function hstOverflows(el, box) {
      var view = el.ownerDocument.defaultView
      if (!view) return false
      var r = el.getBoundingClientRect()
      var br = box.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) return false
      if (br.width > 0 && (r.right > br.right + 3 || r.bottom > br.bottom + 3)) return true
      if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 3) return true
      if (el.clientHeight > 0 && el.scrollHeight > el.clientHeight + 3) return true
      return false
    }

    function hstFit(el, box) {
      if (!el) return
      var view = el.ownerDocument.defaultView
      if (!view) return
      var cs = view.getComputedStyle(el)
      if (!cs || cs.display === 'none') return
      var size = parseFloat(cs.fontSize)
      if (!size) return
      var boxEl = box || hstBoxOf(el)
      for (var i = 0; i < 7; i++) {
        if (!hstOverflows(el, boxEl)) return
        size = size * 0.91
        if (size < 11) { size = 11; break }
        el.style.fontSize = size + 'px'
      }
      if (hstOverflows(el, boxEl)) {
        el.style.overflowWrap = 'anywhere'
        el.style.wordBreak = 'break-word'
        el.style.whiteSpace = 'normal'
      }
    }

    // ── 填充：封面 / 结尾 / 正文 / 卡片 / 目录 / 数据 / 引用 ────────────────
    function hstRemove(el) {
      if (el && el.parentNode) el.parentNode.removeChild(el)
    }

    function hstFillList(list, blocks) {
      var lis = Array.prototype.filter.call(list.children, function (el) { return el.tagName === 'LI' })
      for (var i = 0; i < lis.length; i++) {
        if (i < blocks.length) {
          var parts = hstBlockLabel(blocks[i])
          hstSetPlain(lis[i], parts.label ? parts.label + '：' + parts.text : parts.text)
          hstFit(lis[i], list)
        } else {
          hstRemove(lis[i])
        }
      }
      var last = lis[lis.length - 1]
      for (var j = lis.length; j < blocks.length && last; j++) {
        var clone = last.cloneNode(true)
        hstSetPlain(clone, blocks[j].text)
        last.parentNode.insertBefore(clone, last.nextSibling)
        last = clone
        if (j > 10) break
      }
    }

    function hstFillSlotList(slots, blocks, box) {
      var used = 0
      slots.forEach(function (el) {
        if (used < blocks.length) {
          hstSetPlain(el, blocks[used].text)
          hstFit(el, box || hstBoxOf(el))
          used++
        } else {
          hstRemove(el)
        }
      })
      while (used < blocks.length) {
        var donor = slots.length ? slots[slots.length - 1] : null
        if (!donor || !donor.parentNode) break
        var clone = donor.cloneNode(true)
        donor.parentNode.insertBefore(clone, donor.nextSibling)
        hstSetPlain(clone, blocks[used].text)
        hstFit(clone, box || hstBoxOf(clone))
        slots.push(clone)
        used++
        if (used > 14) break
      }
    }

    function hstCardText(block, section, index) {
      var parts = hstBlockLabel(block)
      if (parts.label) return { heading: parts.label, body: parts.text }
      var text = parts.text
      var m = text.match(/^(.{2,18}?)[，,：:；;。]\s*(.+)$/)
      if (m && m[2].length >= 2) return { heading: m[1], body: m[2] }
      if (text.length <= 28 && !/[，,：:；;。]/.test(text)) return { heading: text, body: '' }
      var clause = hstFirstClause(text, 7)
      var rest = text.slice(clause.length).replace(/^[，,：:；;。\s]+/, '')
      if (clause && rest) return { heading: clause, body: rest }
      return { heading: clause || section.heading || '要点', body: text }
    }

    // 装饰性圆点/胶囊组：模板常把品牌词（Concept/Strategy…）硬编码在这些小标签里。
    function hstDecoGroup(slide) {
      var parents = slide.querySelectorAll('[class*="deco"],[class*="pill"],[class*="floating"],[class*="sticker"],[class*="orbit"],[class*="badge"]')
      var best = null
      for (var i = 0; i < parents.length; i++) {
        var parent = parents[i]
        var items = Array.prototype.filter.call(parent.children, function (el) {
          return el.nodeType === 1 && hstText(el).length >= 1 && !el.querySelector('script,style')
        })
        if (items.length < 2) continue
        var first = items[0]
        if (!items.every(function (el) { return el.tagName === first.tagName })) continue
        if (!best || items.length > best.count) best = { parent: parent, items: items, count: items.length }
      }
      return best
    }

    function hstFillKicker(slide, content, section) {
      var kickers = slide.querySelectorAll('.header-pill,.kicker,.eyebrow,.section-label,.slide-kicker,.label-pill,.overline')
      for (var i = 0; i < kickers.length; i++) {
        var el = kickers[i]
        if (hstIsChrome(el)) continue
        var txt = hstText(el)
        if (!txt || hstIsPageNumber(txt)) continue
        hstSetPlain(el, content.tag || content.title || (section && section.heading) || '')
        return
      }
    }

    // 装饰性文字组（胶囊、圆点标签、贴纸）用章节关键词填掉，避免模板文案残留。
    function hstFillDecorGroup(slide, section, content) {
      var group = hstDecoGroup(slide) || hstRepeatedGroup(slide)
      if (!group) return
      var parts = []
      if (section) {
        if (section.heading) parts.push(section.heading)
        section.blocks.forEach(function (block) {
          var p = hstBlockLabel(block)
          if (p.label) parts.push(p.label)
          else {
            var clause = hstFirstClause(block.text, 3)
            if (clause) parts.push(clause)
          }
        })
        if (!parts.length && section.lead) parts.push(hstFirstClause(section.lead, 3))
      }
      if (!parts.length && content && content.title) parts.push(content.title)
      var items = group.items
      for (var i = 0; i < items.length; i++) {
        if (i < parts.length) {
          var leaf = hstLeaves(items[i])[0]
          if (leaf) hstSetLeaf(leaf, parts[i])
        } else {
          hstRemove(items[i])
        }
      }
    }

    function hstCoverKeywords(content) {
      var out = []
      var sections = hstParseContent(content.body)
      sections.forEach(function (s) { if (s.heading) out.push(s.heading) })
      sections.forEach(function (s) {
        s.blocks.forEach(function (b) {
          var p = hstBlockLabel(b)
          if (p.label) out.push(p.label)
        })
      })
      if (!out.length && content.title) {
        out = String(content.title).split(/\s+/).filter(Boolean)
        out = out.concat(String(content.tag || '').split(/[·|/]/).map(function (t) { return t.trim() }).filter(Boolean))
      }
      return out.filter(Boolean).slice(0, 6)
    }

    function hstTitleLines(headline) {
      if (!headline || !headline.parentElement) return [headline]
      var cls = Array.prototype.slice.call(headline.classList || [])
      var key = cls.filter(function (c) { return /title|heading|headline|display/i.test(c) })[0]
      if (!key) return [headline]
      var sibs = Array.prototype.filter.call(headline.parentElement.children, function (el) {
        return el.classList && el.classList.contains(key)
      })
      return sibs.length > 1 ? sibs : [headline]
    }

    function hstBigTexts(slide) {
      var out = []
      var all = slide.querySelectorAll('*')
      var view = slide.ownerDocument.defaultView
      for (var i = 0; i < all.length; i++) {
        var el = all[i]
        if (hstIsChrome(el)) continue
        var kids = el.children
        var textish = true
        for (var k = 0; k < kids.length; k++) {
          if (kids[k].tagName !== 'BR') { textish = false; break }
        }
        if (!textish) continue
        var txt = hstText(el)
        if (!txt || hstIsPageNumber(txt)) continue
        var fs = 0
        try { fs = parseFloat(view.getComputedStyle(el).fontSize) || 0 } catch (error) { fs = 0 }
        out.push({ el: el, fs: fs, len: txt.length })
      }
      out.sort(function (a, b) { return b.fs - a.fs || b.len - a.len })
      return out
    }

    function hstFillCover(slide, content, sections) {
      var group = hstRepeatedGroup(slide)
      var headline = hstHeadline(slide, group)
      var coverBigs = null
      if (!headline) {
        coverBigs = hstBigTexts(slide)
        if (coverBigs.length) headline = coverBigs[0].el
      }
      var titleLines = headline ? hstTitleLines(headline) : []
      var innerLead = null
      if (headline && titleLines.length > 1) {
        var lineChunks = hstSplitText(content.title || '', titleLines.length)
        titleLines.forEach(function (line, li) {
          hstSetPlain(line, lineChunks[li] || '')
          hstFit(line, slide)
          if (!lineChunks[li]) hstRemove(line)
        })
        headline = titleLines[0]
      } else if (headline) {
        innerLead = headline.querySelector('.subtitle,.tagline,.lead,.desc,.description,.hero-subtitle,.cover-sub,small')
        if (innerLead) {
          var leaves = hstLeaves(headline).filter(function (leaf) {
            var el = leaf.nodeType === 1 ? leaf : leaf.parentElement
            return !(innerLead === el || innerLead.contains(el))
          })
          var title = content.title || ''
          if (leaves.length <= 1) {
            var leaf = leaves[0]
            if (leaf) hstSetLeaf(leaf, title)
            else if (headline.textContent.trim()) headline.textContent = title
          } else {
            var chunks = hstSplitText(title, leaves.length)
            leaves.forEach(function (leaf, i) { hstSetLeaf(leaf, chunks[i] || '') })
          }
          if (content.subtitle) hstSetPlain(innerLead, content.subtitle)
          else hstRemove(innerLead)
        } else {
          hstFillRich(headline, content.title || '')
        }
        hstFit(headline, slide)
      }
      var lead = innerLead || hstLead(slide, headline, group)
      if (lead && lead !== innerLead) {
        if (content.subtitle) { hstSetPlain(lead, content.subtitle); hstFit(lead, slide) }
        else hstRemove(lead)
      }
      if (coverBigs && coverBigs[1] && content.subtitle) {
        var big2 = coverBigs[1].el
        if (big2 !== headline && !(headline && headline.contains(big2))) {
          hstSetPlain(big2, content.subtitle)
          hstFit(big2, slide)
        }
      }
      // 眉标 / 日期 / 标签
      var metaText = content.tag || content.meta || ''
      var tags = slide.querySelectorAll('.title-pill,.cover-tag,.cover-meta,.hero-meta,.eyebrow,.kicker,.badge,.pill,.label,.tag,.meta,.date')
      for (var i = 0; i < tags.length; i++) {
        var el = tags[i]
        if (hstIsChrome(el)) continue
        if (headline && (el === headline || headline.contains(el))) continue
        var txt = hstText(el)
        if (!txt || hstIsPageNumber(txt)) continue
        if (!metaText && !hstIsPlaceholder(txt)) continue
        hstSetPlain(el, metaText || content.title || '')
        break
      }
      var shortTag = String(content.tag || content.meta || '').split(/[·|/]/)[0].trim()
      var brand = slide.querySelector('.brand-mark,.logo,.wordmark,.cover-brand,.hero-label')
      if (brand) { hstSetPlain(brand, shortTag || content.title || ''); hstFit(brand, slide) }
      var ctas = slide.querySelectorAll('.deco-yellow-bar,.cta,.btn,.button,.hero-cta,.cover-cta,[class*="get-started"]')
      for (var ci = 0; ci < ctas.length; ci++) {
        if (hstText(ctas[ci])) { hstSetPlain(ctas[ci], shortTag || '了解更多'); break }
      }
      var metaVals = slide.querySelectorAll('.meta-value,.meta-date,.cover-date,.hero-date')
      if (metaVals.length) hstSetPlain(metaVals[0], content.meta || content.tag || '')
      // 装饰胶囊：用章节标题/关键词替换模板文案
      var deco = hstDecoGroup(slide) || (group && group.count >= 2 ? group : null)
      if (deco) {
        var words = hstCoverKeywords(content)
        var items = deco.items || deco.group.items
        for (var j = 0; j < items.length; j++) {
          if (j < words.length) {
            var leaf = hstLeaves(items[j])[0]
            if (leaf) hstSetLeaf(leaf, words[j])
          } else {
            hstRemove(items[j])
          }
        }
      }
      hstFillPlaceholders(slide, { heading: content.title || '', lead: content.subtitle || '' }, 0, content)
    }

    function hstFillClosing(slide, content, sections) {
      var group = hstRepeatedGroup(slide)
      var headline = hstHeadline(slide, group)
      var closeBigs = null
      if (!headline) {
        closeBigs = hstBigTexts(slide)
        if (closeBigs.length) headline = closeBigs[0].el
      }
      if (headline) {
        var inner = headline.querySelector('.subtitle,.tagline,.lead,.desc,small')
        if (inner && content.subtitle) hstSetPlain(inner, content.subtitle)
        hstFillRich(headline, content.closing || '谢谢观看')
        hstFit(headline, slide)
      }
      var lead = hstLead(slide, headline, group)
      if (lead) {
        var text = content.footer || content.subtitle || ''
        if (text) { hstSetPlain(lead, text); hstFit(lead, slide) }
      }
      var pill = slide.querySelector('.closing-pill,.thank-pill,.end-pill')
      if (pill) hstSetPlain(pill, content.tag || '谢谢观看')
      var contactVal = slide.querySelector('.contact-value,.contact-email,.closing-email,.email')
      if (contactVal && (content.footer || content.subtitle)) hstSetPlain(contactVal, content.footer || content.subtitle || '')
      var sub = slide.querySelector('.closing-sub,.subtitle,.lead,.tagline,[class*="closing-sub"]')
      if (sub && sub !== headline && !(headline && headline.contains(sub))) {
        var subText = contactVal ? (content.subtitle || '') : (content.footer || content.subtitle || '')
        if (subText) hstSetPlain(sub, subText)
        else hstRemove(sub)
      }
      if (closeBigs) {
        for (var bi = 1; bi < closeBigs.length; bi++) {
          var cand = closeBigs[bi].el
          if (cand === headline || (headline && headline.contains(cand))) continue
          var cv = content.subtitle || content.footer || ''
          if (cv) { hstSetPlain(cand, cv); hstFit(cand, slide) }
          break
        }
      }
      var deco = hstDecoGroup(slide)
      if (deco) {
        var words = hstCoverKeywords(content)
        for (var j = 0; j < deco.items.length; j++) {
          if (j < words.length) {
            var leaf = hstLeaves(deco.items[j])[0]
            if (leaf) hstSetLeaf(leaf, words[j])
          } else {
            hstRemove(deco.items[j])
          }
        }
      }
      hstFillPlaceholders(slide, { heading: content.closing || '谢谢观看', lead: content.footer || '' }, 0, content)
    }

    // 某些版式没有 h2 之类的标题槽（mat compare、sakura catalogue），
    // 用页眉/chrome 里的标签位补一个页面标题，避免整页只有卡片没有上下文。
    function hstFillPageHeader(slide, section, content) {
      if (!section || !section.heading) return false
      var cands = slide.querySelectorAll('.ttl,.slide-title,.page-title,.slide-chrome .label,.slide-chrome span,.topbar .ttl,.topbar .label,[class*="page-title"]')
      for (var i = 0; i < cands.length; i++) {
        var el = cands[i]
        if (el.closest('.nav,.nav-dots,.footer,.foot,.pagination,.page-number')) continue
        var t = hstText(el)
        if (hstIsPageNumber(t)) continue
        if (t.length > 60) continue
        hstSetPlain(el, section.heading)
        return true
      }
      return false
    }

    function hstFillTextPage(slide, item, content) {
      var section = item.section
      var group = hstRepeatedGroup(slide)
      if (group && group.count >= 2 && group.items.filter(function (el) {
        var p = hstCardParts(el)
        return p.heading && p.body && p.heading !== p.body && hstText(p.body).length >= 2
      }).length >= Math.ceil(group.count * 0.6)) {
        hstFillCardsPage(slide, { section: section }, content)
        return
      }
      hstFillKicker(slide, content, section)
      var headline = hstHeadline(slide, group)
      if (!headline) hstFillPageHeader(slide, section, content)
      var title = section.heading || hstFirstClause(section.lead, 9) || content.title || '内容'
      if (item.part > 0) title += '（续）'
      if (headline) { hstFillRich(headline, title); hstFit(headline, slide) }
      var lead = hstLead(slide, headline, group)
      var blocks = item.chunk.blocks.slice()
      var leadText = item.part === 0 ? (section.lead || '') : ''
      if (leadText && blocks.length && blocks[0].text === leadText) blocks.shift()
      if (lead) {
        if (leadText) { hstSetPlain(lead, leadText); hstFit(lead, slide) }
        else hstRemove(lead)
      }
      if (!blocks.length && leadText && !lead) blocks = [{ text: leadText, list: false }]
      var list = hstMainList(slide)
      if (list) {
        var listBlocks = blocks.filter(function (b) { return b.list })
        if (listBlocks.length >= 1) {
          hstFillList(list, listBlocks)
          blocks = blocks.filter(function (b) { return !b.list })
        } else {
          hstRemove(list)
        }
      }
      var slots = hstBodySlots(slide, headline, lead, null)
      if (group) slots = slots.filter(function (el) { return !hstIsGroupChild(el, group) })
      if (list) slots = slots.filter(function (el) { return !list.contains(el) })
      hstFillSlotList(slots, blocks, slide)
      if (!slots.length && blocks.length && headline && !lead) {
        var extra = slide.ownerDocument.createElement('p')
        extra.textContent = blocks[0].text
        extra.setAttribute('data-hst-filled', '1')
        extra.setAttribute('data-hst-extra', '1')
        headline.parentNode.insertBefore(extra, headline.nextSibling)
      }
      if (group) hstFillDecorGroup(slide, section, content)
      hstFillPlaceholders(slide, section, item.part, content)
    }

    function hstFillCardsPage(slide, item, content) {
      var section = item.section
      var group = hstRepeatedGroup(slide)
      hstFillKicker(slide, content, section)
      var headline = hstHeadline(slide, group)
      if (headline) { hstFillRich(headline, section.heading || content.title || ''); hstFit(headline, slide) }
      else hstFillPageHeader(slide, section, content)
      var lead = hstLead(slide, headline, group)
      if (lead) {
        if (section.lead) { hstSetPlain(lead, section.lead); hstFit(lead, slide) }
        else hstRemove(lead)
      }
      var blocks = section.blocks.slice()
      if (blocks.length < 2) {
        var sentences = String(section.lead || '').split(/[。！？!?\n]/).map(function (s) { return s.trim() }).filter(Boolean)
        if (sentences.length >= 2) blocks = sentences.map(function (s) { return { text: s, list: false } })
      }
      if (!blocks.length && section.lead) blocks = [{ text: section.lead, list: false }]
      if (lead && blocks.length === 1 && blocks[0].text === section.lead) { hstRemove(lead); lead = null }
      if (!group) { hstFillTextPage(slide, { section: section, chunk: { blocks: blocks }, part: 0 }, content); return }
      var cards = group.items
      for (var i = 0; i < cards.length; i++) {
        if (i >= blocks.length) { hstRemove(cards[i]); continue }
        var parts = hstCardParts(cards[i])
        var ct = hstCardText(blocks[i], section, i)
        if (parts.heading) { hstSetPlain(parts.heading, ct.heading); hstFit(parts.heading, cards[i]) }
        if (parts.body && parts.body !== parts.heading) {
          if (ct.body) { hstSetPlain(parts.body, ct.body); hstFit(parts.body, cards[i]) }
          else hstRemove(parts.body)
        }
        if (parts.num) hstSetPlain(parts.num, hstPad2(i + 1))
        var icon = cards[i].querySelector('.card-icon,.icon,.badge')
        if (icon && hstText(icon).length <= 6 && icon !== parts.heading && icon !== parts.body) hstSetPlain(icon, hstPad2(i + 1))
      }
      var last = cards[cards.length - 1]
      for (var j = cards.length; j < blocks.length && last; j++) {
        var clone = hstCloneNode(last)
        last.parentNode.insertBefore(clone, last.nextSibling)
        var p2 = hstCardParts(clone)
        var ct2 = hstCardText(blocks[j], section, j)
        if (p2.heading) hstSetPlain(p2.heading, ct2.heading)
        if (p2.body && p2.body !== p2.heading) hstSetPlain(p2.body, ct2.body)
        if (p2.num) hstSetPlain(p2.num, hstPad2(j + 1))
        last = clone
        if (j > 8) break
      }
      hstFillPlaceholders(slide, section, 0, content)
    }

    function hstFillStatementPage(slide, section, content) {
      var group = hstRepeatedGroup(slide)
      if (group && group.count >= 2) {
        hstFillCardsPage(slide, { section: section }, content)
        return
      }
      var headline = hstHeadline(slide, group)
      if (!headline) {
        var sbigs = hstBigTexts(slide)
        if (sbigs.length) headline = sbigs[0].el
      }
      var label = slide.querySelector('.chapter-num,.kicker,.eyebrow,.section-label,.attribution,.statement-label,.statement-sub,[class*="chapter-num"],[class*="attribution"]')
      var title = section.heading || hstFirstClause(section.lead, 10) || content.title || ''
      var text = section.lead || (section.blocks[0] && section.blocks[0].text) || ''
      var leadAsHeadline = !!(label && section.lead && section.heading && headline && label !== headline && !headline.contains(label))
      if (headline) {
        hstFillRich(headline, leadAsHeadline ? section.lead : title)
        hstFit(headline, slide)
      }
      if (leadAsHeadline) {
        hstSetPlain(label, section.heading)
        hstFit(label, slide)
        hstFillPlaceholders(slide, section, 0, content)
        return
      }
      var lead = hstLead(slide, headline, null)
      if (lead) {
        if (text) { hstSetPlain(lead, text); hstFit(lead, slide) }
        else hstRemove(lead)
      } else if (text && headline) {
        var p = slide.ownerDocument.createElement('p')
        p.textContent = text
        p.setAttribute('data-hst-filled', '1')
        p.setAttribute('data-hst-extra', '1')
        headline.parentNode.insertBefore(p, headline.nextSibling)
      }
      hstFillPlaceholders(slide, section, 0, content)
    }

    function hstSetRowText(row, text) {
      var nodes = []
      ;(function walk(node) {
        for (var child = node.firstChild; child; child = child.nextSibling) {
          if (child.nodeType === 3) {
            if (child.nodeValue && child.nodeValue.trim()) nodes.push(child)
          } else if (child.nodeType === 1) {
            if (HST_SKIP_TAG.test(child.tagName)) continue
            if (/(^|\s)(num|number|agenda-number|index|count|page|dot|pagenum)(\s|$)/.test(child.getAttribute('class') || '')) continue
            walk(child)
          }
        }
      })(row)
      if (!nodes.length) return false
      nodes.sort(function (a, b) { return b.nodeValue.trim().length - a.nodeValue.trim().length })
      nodes[0].nodeValue = String(text || '')
      if (nodes[0].parentElement) nodes[0].parentElement.setAttribute('data-hst-filled', '1')
      return true
    }

    function hstFillTocPage(slide, item, content) {
      var sections = item.sections
      var group = hstRepeatedGroup(slide)
      var headline = hstHeadline(slide, group)
      if (headline) { hstFillRich(headline, content.tocTitle || '目录'); hstFit(headline, slide) }
      if (!group) { return }
      var rows = group.items
      for (var i = 0; i < rows.length; i++) {
        if (i >= sections.length) { hstRemove(rows[i]); continue }
        var sec = sections[i]
        var parts = hstCardParts(rows[i])
        var rowTitle = sec.heading || hstFirstClause(sec.lead, 6)
        if (parts.heading) { hstSetPlain(parts.heading, rowTitle); hstFit(parts.heading, rows[i]) }
        else hstSetRowText(rows[i], rowTitle)
        var rowNum = rows[i].querySelector('.agenda-number,.num,.number,.index,.count')
        if (rowNum) parts.num = parts.num || rowNum
        if (parts.body) {
          var d = sec.lead || (sec.blocks[0] && sec.blocks[0].text) || ''
          hstSetPlain(parts.body, d.length > 110 ? d.slice(0, 106) + '…' : d)
          hstFit(parts.body, rows[i])
        }
        if (parts.num) hstSetPlain(parts.num, hstPad2(i + 1))
        var icon = rows[i].querySelector('.card-icon,.icon,.badge')
        if (icon && hstText(icon).length <= 6 && icon !== parts.heading && icon !== parts.body) hstSetPlain(icon, hstPad2(i + 1))
      }
      var last = rows[rows.length - 1]
      for (var j = rows.length; j < sections.length && last; j++) {
        var clone = hstCloneNode(last)
        last.parentNode.insertBefore(clone, last.nextSibling)
        var p2 = hstCardParts(clone)
        var cTitle = sections[j].heading || hstFirstClause(sections[j].lead, 6)
        if (p2.heading) hstSetPlain(p2.heading, cTitle)
        else hstSetRowText(clone, cTitle)
        if (p2.body) hstSetPlain(p2.body, hstFirstClause(sections[j].lead, 14))
        if (p2.num) hstSetPlain(p2.num, hstPad2(j + 1))
        last = clone
        if (j > 9) break
      }
    }

    function hstFillQuotePage(slide, item, content, sections) {
      var text = content.quote || hstFirstClause((sections[0] && (sections[0].lead || sections[0].heading)) || content.subtitle || content.title || '', 0)
      var quoteEl = slide.querySelector('blockquote,.quote,.quote-text,.pullquote,.statement,[class*="quote-text"],[class*="pullquote"]')
      if (!quoteEl) {
        var cands = Array.prototype.slice.call(slide.querySelectorAll('p,h1,h2,h3,.display,.lead,[class*="quote"]')).filter(function (el) {
          return !hstIsChrome(el) && !/quote-mark/i.test(el.className || '') && hstText(el).length > 12
        })
        quoteEl = cands.sort(function (a, b) { return hstText(b).length - hstText(a).length })[0]
      }
      if (quoteEl) { hstSetPlain(quoteEl, text); hstFit(quoteEl, slide) }
      var cite = slide.querySelector('.cite,.attribution,.by,.source,.quote-by,.quote-cite,.quote-attr')
      if (cite) {
        var spans = hstLeaves(cite)
        if (spans.length) {
          hstSetLeaf(spans[0], content.title || '')
          for (var ci = 1; ci < spans.length; ci++) hstSetLeaf(spans[ci], ci === 1 ? (content.tag || '') : '')
        } else hstSetPlain(cite, content.title || '')
      }
      var deco = hstDecoGroup(slide)
      if (deco) deco.items.forEach(hstRemove)
    }

    function hstFillStatsPage(slide, item, content) {
      var sections = item.sections
      var group = hstRepeatedGroup(slide)
      var headline = hstHeadline(slide, group)
      if (headline) { hstFillRich(headline, content.statsTitle || '关键数据'); hstFit(headline, slide) }
      var withNums = sections.filter(function (sec) {
        return hstNumbersIn([sec.heading, sec.lead].concat(sec.blocks.map(function (b) { return b.text })).join(' ')).length
      })
      function secNums(sec) {
        return hstNumbersIn([sec.heading, sec.lead].concat(sec.blocks.map(function (b) { return b.text })).join(' '))
      }
      var VALUE_SEL = '.stat-number,.stat-num,.metric-value,.stat-value,.chart-value,.big-num,.plus,.figure,.kpi-value'
      if (!group) { hstRemove(slide); return }
      var cards = group.items
      var capable = cards.filter(function (card) { return card.querySelector(VALUE_SEL) }).length
      if (withNums.length < 2 || capable < 2) { hstRemove(slide); return }
      for (var i = 0; i < cards.length; i++) {
        var sec = withNums[i]
        if (!sec) { hstRemove(cards[i]); continue }
        var nums = secNums(sec)
        var value = nums[0] || hstPad2(i + 1)
        var label = sec.heading || hstFirstClause(sec.lead, 6)
        var desc = sec.lead || (sec.blocks[0] && sec.blocks[0].text) || ''
        var valueEl = cards[i].querySelector('.stat-number,.stat-num,.metric-value,.stat-value,.chart-value,.value,.num,.number,.big,.plus,.figure,.count,.bar-value')
        var labelEl = cards[i].querySelector('.stat-label,.metric-label,.label,.title,.heading,.name')
        var descEl = cards[i].querySelector('.stat-desc,.metric-desc,.desc,.body,p')
        var parts = hstCardParts(cards[i])
        if (valueEl) { hstSetPlain(valueEl, value); hstFit(valueEl, cards[i]) }
        if (labelEl) { hstSetPlain(labelEl, label); hstFit(labelEl, cards[i]) }
        else if (parts.heading && parts.heading !== valueEl) { hstSetPlain(parts.heading, label); hstFit(parts.heading, cards[i]) }
        if (descEl && descEl !== valueEl && descEl !== labelEl) { hstSetPlain(descEl, desc.length > 150 ? desc.slice(0, 146) + '…' : desc); hstFit(descEl, cards[i]) }
      }
    }

    function hstNumbersIn(text) {
      var out = []
      var re = /(\d[\d.,]*\s*(?:%|％|x|×|万|亿|k|m|b|K|M|B|\+)?)/g
      var m
      while ((m = re.exec(text))) out.push(hstNormSpace(m[1]))
      return out
    }

    function hstFillPlaceholders(slide, section, index, content) {
      var doc = slide.ownerDocument
      var walker = doc.createTreeWalker(slide, 4, {
        acceptNode: function (node) {
          var p = node.parentElement
          if (!p) return 2
          if (HST_SKIP_TAG.test(p.tagName)) return 2
          return 1
        }
      })
      var heading = section.heading || content.title || ''
      var lead = section.lead || content.subtitle || ''
      var node
      while ((node = walker.nextNode())) {
        var text = node.nodeValue
        if (!text || !text.trim()) continue
        var next = text
        if (/\[[^\]]{1,48}\]/.test(next)) {
          next = next.replace(/\[[^\]]{1,48}\]/g, heading)
        }
        if (/lorem ipsum/i.test(next)) {
          next = next.replace(/lorem ipsum[^.!?。]*[.!?。]?/gi, hstFirstClause(lead, 24) || heading)
        }
        if (/\bplaceholder\b/i.test(next)) {
          next = next.replace(/\bplaceholder\b/gi, heading)
        }
        if (/your (title|text|headline|name|content) here/i.test(next)) {
          next = next.replace(/your (title|text|headline|name|content) here/gi, heading)
        }
        if (next !== text) node.nodeValue = next
      }
    }

    // ── 克隆 / 删除 / 页码重排 ────────────────────────────────────────────────
    var hstIdSeq = 0
    function hstCloneNode(node) {
      var clone = node.cloneNode(true)
      var ids = []
      if (clone.nodeType === 1 && clone.id) ids.push(clone)
      clone.querySelectorAll && Array.prototype.forEach.call(clone.querySelectorAll('[id]'), function (el) { ids.push(el) })
      ids.forEach(function (el) {
        var oldId = el.id
        var newId = oldId + '-hst' + (++hstIdSeq)
        el.id = newId
        if (clone.querySelectorAll) {
          Array.prototype.forEach.call(clone.querySelectorAll('[href],[xlink\\:href],[fill],[stroke],[for],[aria-labelledby],[aria-describedby]'), function (ref) {
            var attrs = ['href', 'xlink:href', 'fill', 'stroke', 'for', 'aria-labelledby', 'aria-describedby']
            attrs.forEach(function (name) {
              var v = ref.getAttribute && ref.getAttribute(name)
              if (v && v.indexOf('#' + oldId) >= 0) ref.setAttribute(name, v.split('#' + oldId).join('#' + newId))
            })
          })
          Array.prototype.forEach.call(clone.querySelectorAll('[style*="url("]'), function (ref) {
            var st = ref.getAttribute('style') || ''
            if (st.indexOf('#' + oldId) >= 0) ref.setAttribute('style', st.split('#' + oldId).join('#' + newId))
          })
        }
      })
      if (clone.classList) {
        HST_SLIDE_ACTIVE.forEach(function (cls) { clone.classList.remove(cls) })
      }
      if (clone.removeAttribute) {
        clone.removeAttribute('data-deck-active')
        clone.removeAttribute('data-hst-filled')
      }
      return clone
    }

    function hstCloneSlide(donor, before) {
      var clone = hstCloneNode(donor)
      if (before && before.parentNode) before.parentNode.insertBefore(clone, before)
      else donor.parentNode.appendChild(clone)
      return clone
    }

    function hstActiveClass(slides) {
      for (var i = 0; i < HST_SLIDE_ACTIVE.length; i++) {
        var cls = HST_SLIDE_ACTIVE[i]
        for (var j = 0; j < slides.length; j++) {
          if (slides[j].classList && slides[j].classList.contains(cls)) return cls
        }
      }
      return 'active'
    }

    function hstActivate(slide, slides, activeCls) {
      slides.forEach(function (el) {
        HST_SLIDE_ACTIVE.forEach(function (cls) { if (el.classList) el.classList.remove(cls) })
        if (el.removeAttribute) el.removeAttribute('data-deck-active')
      })
      if (slide && slide.classList) {
        slide.classList.add(activeCls)
        slide.classList.add('active')
        slide.setAttribute('data-deck-active', '')
      }
    }

    function hstUpdatePageText(doc, total) {
      var slides = hstSlides(doc)
      slides.forEach(function (slide, i) {
        var walker = doc.createTreeWalker(slide, 4, {
          acceptNode: function (node) {
            var p = node.parentElement
            if (!p) return 2
            if (HST_SKIP_TAG.test(p.tagName)) return 2
            return 1
          }
        })
        var node
        while ((node = walker.nextNode())) {
          var text = node.nodeValue
          if (!text || !text.trim()) continue
          var next = text
          next = next.replace(/^(\s*)(\d{1,2})(\s*[/·–—]\s*)(\d{1,2})(\s*)$/, function (all, a, b, sep, c, d) {
            return a + hstPad2(i + 1) + sep + hstPad2(total) + d
          })
          next = next.replace(/^(\s*)(?:page\s+)?(\d{1,2})(\s+of\s+)(\d{1,2})(\s*)$/i, function (all, a, b, sep, c, d) {
            return a + hstPad2(i + 1) + sep + hstPad2(total) + d
          })
          if (next !== text) node.nodeValue = next
        }
        if (slide.hasAttribute('data-slide')) slide.setAttribute('data-slide', String(i + 1))
        if (slide.hasAttribute('data-index')) slide.setAttribute('data-index', String(i))
        if (slide.hasAttribute('data-screen-label')) {
          var label = slide.getAttribute('data-screen-label') || ''
          slide.setAttribute('data-screen-label', label.replace(/^\d+\s*/, hstPad2(i + 1) + ' '))
        }
      })
      // 全局计数器
      var current = doc.getElementById('current')
      if (current) current.textContent = '01'
      var totalEl = doc.getElementById('total')
      if (totalEl) totalEl.textContent = hstPad2(total)
      var counters = doc.querySelectorAll('.counter,.slide-counter,.page-counter')
      Array.prototype.forEach.call(counters, function (el) {
        var t = hstText(el)
        if (hstIsPageNumber(t)) {
          el.textContent = '01 / ' + hstPad2(total)
        }
      })
      // 静态导航点
      var dotParents = []
      Array.prototype.forEach.call(doc.querySelectorAll('.nav-dot'), function (dot) {
        if (dot.parentElement && dotParents.indexOf(dot.parentElement) < 0) dotParents.push(dot.parentElement)
      })
      dotParents.forEach(function (parent) {
        var dots = Array.prototype.filter.call(parent.children, function (el) { return el.classList && el.classList.contains('nav-dot') })
        if (!dots.length) return
        var first = dots[0]
        for (var i = dots.length - 1; i >= total; i--) hstRemove(dots[i])
        var last = dots[Math.min(total, dots.length) - 1]
        for (var j = dots.length; j < total && last; j++) {
          var clone = last.cloneNode(true)
          parent.insertBefore(clone, last.nextSibling)
          last = clone
        }
        var finalDots = Array.prototype.filter.call(parent.children, function (el) { return el.classList && el.classList.contains('nav-dot') })
        finalDots.forEach(function (dot, i) {
          dot.setAttribute('data-slide', String(i + 1))
          dot.classList.remove('active')
          if (i === 0) dot.classList.add('active')
        })
      })
    }

    // 清掉模板自带的、没有被我们填过的文案，避免导出稿里残留示例内容。
    function hstScrub(slide) {
      var doc = slide.ownerDocument
      var walker = doc.createTreeWalker(slide, 4, {
        acceptNode: function (node) {
          var p = node.parentElement
          if (!p) return 2
          if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(p.tagName)) return 2
          return 1
        }
      })
      var nodes = []
      var node
      while ((node = walker.nextNode())) nodes.push(node)
      nodes.forEach(function (node) {
        var text = node.nodeValue
        if (!text || !text.trim()) return
        var p = node.parentElement
        if (!p) return
        if (p.closest('[data-hst-filled]')) return
        if (hstIsPageNumber(text)) return
        if (/^[\s·•—–|/\\←→↑↓<>«»()[\]{}]+$/.test(text)) return
        if (/^\s*\d{1,3}\s*$/.test(text) && /(^|[\s_-])(nav|page|pager|counter|dot|pagination|number|num|index|slide-meta|meta)([\s_-]|$)/i.test(p.className || '')) return
        node.nodeValue = ''
      })
    }

    function hstPruneEmpty(slide) {
      var group = hstRepeatedGroup(slide)
      if (group && group.items.some(function (el) { return hstText(el) })) {
        group.items.forEach(function (el) { if (!hstText(el)) hstRemove(el) })
      }
      var deco = hstDecoGroup(slide)
      if (deco) {
        var live = deco.items.filter(function (el) { return hstText(el) })
        if (live.length) deco.items.forEach(function (el) { if (!hstText(el)) hstRemove(el) })
      }
    }

    function hstRemoveMeasure(doc) {
      var nodes = doc.querySelectorAll('[data-hst-measure],style[data-hst-measure]')
      Array.prototype.forEach.call(nodes, function (el) { hstRemove(el) })
      Array.prototype.forEach.call(doc.querySelectorAll('[data-hst-filled]'), function (el) {
        el.removeAttribute('data-hst-filled')
      })
    }

    function hstSerialize(doc) {
      hstRemoveMeasure(doc)
      var html = doc.documentElement.outerHTML
      if (!/^<!doctype/i.test(html)) html = '<!doctype html>\n' + html
      return html
    }

    // ── 版式分析：给每个正文页打分，挑出适合克隆的版式 ──────────────────────
    function hstAnalyzeSlide(slide, index, total, slides, activeCls) {
      hstActivate(slide, slides, activeCls)
      var group = hstRepeatedGroup(slide)
      var type = hstClassify(slide, index, total, group)
      var headline = hstHeadline(slide, group)
      var lead = hstLead(slide, headline, group)
      var bodySlots = hstBodySlots(slide, headline, lead, group)
      var list = hstMainList(slide)
      var text = hstText(slide)
      var svg = slide.querySelectorAll('svg').length
      var img = slide.querySelectorAll('img').length
      var gc = group ? group.count : 0
      var cardOk = 0
      var numeric = 0
      if (group) {
        group.items.forEach(function (item) {
          var p = hstCardParts(item)
          if (p.heading && p.body && p.heading !== p.body && hstText(p.body).length >= 2) cardOk++
          if (/\d/.test(hstText(item))) numeric++
        })
      }
      var textLen = text.length
      var textScore = -100
      if (headline) {
        textScore = 22 + Math.min(bodySlots.length, 4) * 8 + (lead ? 8 : 0) + (list ? 8 : 0)
        if (type === 'generic' || type === 'split') textScore += 8
        if (type === 'chapter') textScore += 2
        if (group) textScore -= 80
        if (svg) textScore -= Math.min(svg, 6) * 3
        if (img) textScore -= Math.min(img, 4) * 10
        if (textLen > 1400) textScore -= 26
        if (textLen > 2200) textScore -= 26
        if (!bodySlots.length && !lead) textScore -= 24
      }
      var cardScore = -100
      if (group && gc >= 2 && gc <= 5) {
        cardScore = 34 + cardOk * 12
        if (type === 'cards') cardScore += 10
        if (headline) cardScore += 6
        if (numeric >= Math.max(2, Math.ceil(gc * 0.7))) cardScore -= 26
        if (img) cardScore -= 18
        if (svg > 2) cardScore -= Math.min(svg, 8) * 2
        if (group.isList) cardScore -= 8
        if (cardOk < Math.ceil(gc * 0.6)) cardScore -= 45
        if (textLen < 80) cardScore -= 18
        if (group.parent && /chart|bar|graph|timeline/i.test(group.parent.className || '')) cardScore -= 40
      }
      var statementScore = -100
      if (headline && !group && bodySlots.length === 0) {
        statementScore = 38 + (type === 'chapter' ? 14 : 0) + (textLen < 120 ? 6 : 0)
        if (lead) statementScore += 4
      }
      var tocScore = -100
      if (type === 'toc') tocScore = 50 + (group ? 10 : 0)
      var quoteScore = -100
      if (type === 'quote') quoteScore = 48
      else if (slide.querySelector('blockquote')) quoteScore = 34
      var statScore = -100
      var isChart = group && group.parent && /chart|bar|graph|timeline/i.test(group.parent.className || '')
      if (type === 'stats' && !isChart) statScore = 44
      return {
        slide: slide, index: index, type: type, headline: headline, lead: lead,
        bodySlots: bodySlots, list: list, group: group, gc: gc, cardOk: cardOk,
        numeric: numeric, textScore: textScore, cardScore: cardScore,
        statementScore: statementScore, tocScore: tocScore, quoteScore: quoteScore,
        statScore: statScore, textLen: textLen, className: slide.className || ''
      }
    }

    function hstPickLayouts(analyses) {
      var text = analyses.filter(function (a) { return a.textScore > 15 }).sort(function (a, b) { return b.textScore - a.textScore })
      var cards = analyses.filter(function (a) { return a.cardScore > 20 }).sort(function (a, b) { return b.cardScore - a.cardScore })
      var statements = analyses.filter(function (a) { return a.statementScore > 30 }).sort(function (a, b) { return b.statementScore - a.statementScore })
      var tocs = analyses.filter(function (a) { return a.tocScore > 30 }).sort(function (a, b) { return b.tocScore - a.tocScore })
      var quotes = analyses.filter(function (a) { return a.quoteScore > 30 }).sort(function (a, b) { return b.quoteScore - a.quoteScore })
      var stats = analyses.filter(function (a) { return a.statScore > 20 }).sort(function (a, b) { return b.statScore - a.statScore })
      var textA = text[0] || statements[0] || cards[0] || null
      var textB = null
      if (textA) {
        for (var i = 0; i < text.length; i++) {
          if (text[i] !== textA && text[i].className !== textA.className) { textB = text[i]; break }
        }
      }
      if (!textB) textB = textA
      return {
        textA: textA, textB: textB,
        cards: cards[0] || null, statement: statements[0] || null,
        toc: tocs[0] || null, quote: quotes[0] || null, stats: stats[0] || null
      }
    }

    function hstSectionChunks(section, maxBlocks) {
      var blocks = section.blocks.slice()
      if (!blocks.length) return [{ lead: section.lead, blocks: [] }]
      var out = [{ lead: section.lead, blocks: blocks.slice(0, maxBlocks) }]
      var rest = blocks.slice(maxBlocks)
      while (rest.length) {
        out.push({ lead: '', blocks: rest.slice(0, maxBlocks) })
        rest = rest.slice(maxBlocks)
      }
      return out
    }

    function hstBuildPlan(sections, layouts, content) {
      var plan = []
      var contentPages = 0
      if (layouts.toc && sections.length >= 3 && sections.length <= 9) {
        plan.push({ kind: 'toc', layout: layouts.toc, sections: sections })
      }
      sections.forEach(function (section) {
        var blocks = section.blocks
        var useCards = layouts.cards && blocks.length >= 2 && blocks.length <= 5 &&
          (contentPages % 2 === 1 || blocks.every(function (b) { return !!hstBlockLabel(b).label }) || blocks.every(function (b) { return b.list }))
        if (useCards) {
          plan.push({ kind: 'cards', layout: layouts.cards, section: section })
          contentPages++
          return
        }
        if (!blocks.length && layouts.statement && contentPages > 0) {
          plan.push({ kind: 'statement', layout: layouts.statement, section: section })
          contentPages++
          return
        }
        if (!layouts.textA) {
          if (layouts.statement) {
            plan.push({ kind: 'statement', layout: layouts.statement, section: section })
            contentPages++
          }
          return
        }
        var chunks = hstSectionChunks(section, 3)
        chunks.forEach(function (chunk, ci) {
          plan.push({
            kind: 'text',
            layout: (contentPages + ci) % 2 === 1 ? layouts.textB : layouts.textA,
            section: section, chunk: chunk, part: ci
          })
          contentPages++
        })
      })
      if (content.quote && layouts.quote) {
        var firstContent = -1
        for (var i = 0; i < plan.length; i++) {
          if (plan[i].kind !== 'toc') { firstContent = i; break }
        }
        plan.splice(firstContent >= 0 ? firstContent + 1 : 0, 0, { kind: 'quote', layout: layouts.quote })
      }
      if (layouts.stats) {
        var hasNums = sections.some(function (s) {
          return hstNumbersIn([s.heading, s.lead].concat(s.blocks.map(function (b) { return b.text })).join(' ')).length
        })
        if (hasNums) plan.push({ kind: 'stats', layout: layouts.stats, sections: sections })
      }
      return plan
    }

    // ── 落地页：保留首屏 / CTA / 页脚，正文按章节克隆模板里的内容版式 ──────────
    function hstLandingTopSections(doc) {
      var all = Array.prototype.slice.call(doc.querySelectorAll('section'))
      return all.filter(function (s) { return !(s.parentElement && s.parentElement.closest('section')) })
    }

    function hstLandingSectionOf(el) {
      var n = el
      var root = el.ownerDocument ? el.ownerDocument.body : null
      while (n && n !== root) {
        if (n.tagName === 'SECTION' || n.tagName === 'HEADER' || n.tagName === 'MAIN' || n.tagName === 'FOOTER') return n
        n = n.parentElement
      }
      return null
    }

    function hstLandingH2(section) {
      var hs = Array.prototype.slice.call(section.querySelectorAll('h1,h2,h3,h4'))
      for (var i = 0; i < hs.length; i++) {
        if (!hstIsChrome(hs[i]) && hstText(hs[i]).length) return hs[i]
      }
      return null
    }

    function hstLandingGroupOk(group) {
      if (!group || group.count < 2) return false
      if (!group.parent || /^(UL|OL)$/.test(group.parent.tagName)) return false
      var sample = group.items[0]
      var cls = sample.getAttribute('class') || ''
      if (/^(P|H[1-6]|A|SPAN|SMALL|STRONG|EM|LI)$/.test(sample.tagName)) return false
      if (/\b(card|step|feature|col|tile|panel|box|plan|price|point|cell|service|team|testimonial|stat)\b/i.test(cls)) return true
      if (sample.querySelector('img,svg,h2,h3,h4,.icon,.num,.number')) return true
      return false
    }

    function hstLandingLead(section, skip) {
      var ps = Array.prototype.filter.call(section.querySelectorAll('p'), function (p) {
        if (skip && (p === skip || skip.contains(p))) return false
        if (p.closest('li,button,a,nav,footer')) return false
        var t = hstText(p)
        return t.length > 18 && !/©|copyright/i.test(t)
      })
      ps.sort(function (a, b) { return hstText(b).length - hstText(a).length })
      return ps[0] || null
    }

    function hstLandingClean(root, keepCTA) {
      var doc = root.ownerDocument
      var walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT, null)
      var nodes = []
      while (walker.nextNode()) nodes.push(walker.currentNode)
      nodes.forEach(function (node) {
        var parent = node.parentElement
        if (!parent) return
        if (parent.closest('[data-hst-filled]')) return
        if (parent.closest('script,style,noscript')) return
        if (keepCTA && parent.closest('a,button')) return
        if (!node.nodeValue || !node.nodeValue.trim()) return
        node.nodeValue = ''
      })
      var empties = Array.prototype.slice.call(root.querySelectorAll('p,small,span,em,strong,div,a,button,h3,h4,h5,h6'))
      empties.forEach(function (el) {
        if (el.closest('[data-hst-filled]')) return
        if (el.querySelector('img,svg,picture')) return
        if (el.children.length) return
        if ((el.textContent || '').trim()) return
        hstRemove(el)
      })
    }

    function hstLandingFillHero(hero, content, sections) {
      if (!hero) return
      var h1 = hero.querySelector('h1')
      var title = content.title || (sections[0] && sections[0].heading) || ''
      if (h1) {
        var lines = hstLeaves(h1)
        if (lines.length > 1) {
          hstSetLeaf(lines[0], title)
          for (var i = 1; i < lines.length; i++) hstRemove(lines[i])
        } else {
          hstSetPlain(h1, title)
        }
      }
      var lead = hstLandingLead(hero, h1)
      var subtitle = content.subtitle || (sections[0] && sections[0].lead) || ''
      if (lead) hstSetPlain(lead, subtitle)
      else if (h1 && subtitle) {
        var p = hero.ownerDocument.createElement('p')
        p.setAttribute('data-hst-filled', '1')
        p.textContent = subtitle
        p.style.cssText = 'margin:1em 0 0;font-size:1.1em;line-height:1.6;opacity:.85'
        h1.parentNode.insertBefore(p, h1.nextSibling)
      }
      var ctas = Array.prototype.filter.call(hero.querySelectorAll('a,button'), function (el) {
        return /btn|button|cta/i.test(el.getAttribute('class') || '') || el.tagName === 'BUTTON'
      })
      if (ctas.length) {
        var label = content.cta || '立即开始'
        ctas.forEach(function (cta, index) {
          hstSetLeaf(hstLeaves(cta)[0] || cta, index === 0 ? label : '了解更多')
        })
      }
      var notes = Array.prototype.filter.call(hero.querySelectorAll('small,.note,.ui-text-note'), function (el) {
        return hstText(el).length > 3 && !el.closest('a,button')
      })
      if (notes.length && content.meta) hstSetPlain(notes[0], content.meta)
    }

    function hstLandingPruneDuplicateLayouts(section) {
      // 模板里一个 section 常放 2~3 个重复的 feature 版式；只留第一个带 h2 的。
      var h2 = hstLandingH2(section)
      if (!h2) return
      var container = section
      // 跳过 section 里唯一的包裹层（如 .ui-layout-container）。
      while (container.children.length === 1 && container.firstElementChild.tagName === 'DIV') {
        container = container.firstElementChild
      }
      var block = h2
      while (block.parentElement && block.parentElement !== container) block = block.parentElement
      if (!block.parentElement || block.parentElement !== container) return
      var siblings = Array.prototype.slice.call(container.children)
      var withH2 = siblings.filter(function (sib) { return sib.querySelector && sib.querySelector('h2') })
      if (withH2.length < 2) return
      siblings.forEach(function (sib) { if (sib !== block) hstRemove(sib) })
    }

    function hstLandingCardText(card, block, index) {
      var parts = hstCardParts(card)
      var ct = hstCardText(block, { heading: '', lead: '' }, index)
      var text = ct.heading || block.text || ''
      if (parts.heading) hstSetLeaf(parts.heading, text)
      else {
        var leaf = hstLeaves(card)[0]
        if (leaf) hstSetLeaf(leaf, text)
      }
      if (parts.body && parts.body !== parts.heading) {
        if (ct.body) hstSetLeaf(parts.body, ct.body)
        else hstRemove(parts.body)
      }
      if (parts.num) hstSetPlain(parts.num, hstPad2(index + 1))
    }

    function hstLandingLeadOutside(clone, skip, group) {
      var ps = Array.prototype.filter.call(clone.querySelectorAll('p'), function (p) {
        if (skip && (p === skip || skip.contains(p))) return false
        if (p.closest('li,button,a,nav,footer')) return false
        if (group && group.items.some(function (item) { return item === p || item.contains(p) })) return false
        var t = hstText(p)
        return t.length > 18 && !/©|copyright/i.test(t)
      })
      ps.sort(function (a, b) { return hstText(b).length - hstText(a).length })
      return ps[0] || null
    }

    function hstLandingInsertLead(clone, heading, text) {
      if (!text) return
      var doc = clone.ownerDocument
      var p = doc.createElement('p')
      p.setAttribute('data-hst-filled', '1')
      p.textContent = text
      p.style.cssText = 'margin:1rem 0 0;max-width:52ch;line-height:1.7;opacity:.85'
      var after = heading
      if (after && after.parentNode) after.parentNode.insertBefore(p, after.nextSibling)
    }

    function hstLandingFillGroup(clone, section, content, group) {
      var doc = clone.ownerDocument
      var heading = hstLandingH2(clone)
      if (heading && group.items.some(function (item) { return item === heading || item.contains(heading) })) heading = null
      if (heading) {
        hstSetPlain(heading, section.heading || content.title || '')
      } else if (section.heading && group && group.parent) {
        var h = doc.createElement('h2')
        h.setAttribute('data-hst-filled', '1')
        h.textContent = section.heading
        h.style.cssText = 'margin:0 0 1rem'
        group.parent.parentNode.insertBefore(h, group.parent)
        heading = h
      }
      var lead = hstLandingLeadOutside(clone, heading, group)
      if (lead && section.lead) hstSetPlain(lead, section.lead)
      else if (lead) hstRemove(lead)
      else if (section.lead) hstLandingInsertLead(clone, heading, section.lead)
      var blocks = (section.blocks || []).filter(function (b) { return b.text })
      if (!blocks.length) {
        // 纯段落页：去掉卡片，只留标题和导语。
        group.items.forEach(function (item) { hstRemove(item) })
        return
      }
      var cards = group.items.slice()
      var used = 0
      for (var i = 0; i < cards.length; i++) {
        if (i < blocks.length) {
          hstLandingCardText(cards[i], blocks[i], i)
          used++
        } else {
          hstRemove(cards[i])
        }
      }
      var last = cards[used - 1]
      for (var j = used; j < blocks.length && last; j++) {
        var copy = last.cloneNode(true)
        last.parentNode.insertBefore(copy, last.nextSibling)
        hstLandingCardText(copy, blocks[j], j)
        last = copy
        if (j > 8) break
      }
    }

    function hstLandingFillSection(clone, section, content) {
      hstLandingPruneDuplicateLayouts(clone)
      var group = hstRepeatedGroup(clone)
      if (!hstLandingGroupOk(group)) group = null
      if (group) {
        hstLandingFillGroup(clone, section, content, group)
        Array.prototype.forEach.call(clone.querySelectorAll('a,button'), function (el) { hstRemove(el) })
        hstLandingClean(clone, false)
        return
      }
      var h2 = hstLandingH2(clone)
      if (!h2 && section.heading) {
        var anchor = clone.firstElementChild
        if (anchor && anchor.parentNode) {
          h2 = clone.ownerDocument.createElement('h2')
          h2.textContent = section.heading
          h2.setAttribute('data-hst-filled', '1')
          anchor.parentNode.insertBefore(h2, anchor)
        }
      }
      if (h2) hstSetPlain(h2, section.heading || content.title || '')
      var lead = hstLandingLead(clone, h2)
      if (lead && section.lead) hstSetPlain(lead, section.lead)
      else if (!lead && section.lead) hstLandingInsertLead(clone, h2, section.lead)
      var list = clone.querySelector('ul,ol')
      var blocks = (section.blocks || []).filter(function (b) { return b.text })
      if (list && blocks.length) {
        hstFillList(list, blocks)
      } else if (list) {
        hstRemove(list)
      } else if (blocks.length) {
        var ul = clone.ownerDocument.createElement('ul')
        ul.setAttribute('data-hst-filled', '1')
        ul.style.cssText = 'margin:1.2em 0 0;padding-left:1.2em;line-height:1.8'
        blocks.slice(0, 6).forEach(function (b) {
          var li = clone.ownerDocument.createElement('li')
          li.textContent = b.text
          ul.appendChild(li)
        })
        var after = lead || h2
        if (after && after.parentNode) after.parentNode.insertBefore(ul, after.nextSibling)
      } else if (!section.lead && hstText(clone).length < 10 && content.subtitle) {
        var p = hstLandingLead(clone, h2)
        if (p) hstSetPlain(p, content.subtitle || '')
      }
      Array.prototype.forEach.call(clone.querySelectorAll('a,button'), function (el) { hstRemove(el) })
      hstLandingClean(clone, false)
    }

    function hstLandingFillFooter(footer, content, sections) {
      if (!footer) return
      var year = new Date().getFullYear()
      var line = '© ' + year + ' ' + (content.title || '') + (content.footer ? ' · ' + content.footer : '')
      var leaves = hstLeaves(footer)
      var contactLeaf = null
      for (var i = 0; i < leaves.length; i++) {
        var t = hstText(leaves[i])
        if (/©|copyright|all rights/i.test(t)) { hstSetLeaf(leaves[i], line); contactLeaf = 'done'; break }
      }
      if (contactLeaf !== 'done') {
        for (var j = 0; j < leaves.length; j++) {
          var tj = hstText(leaves[j])
          if (/@|hello|contact/i.test(tj)) { hstSetLeaf(leaves[j], content.footer || tj); contactLeaf = 'done'; break }
        }
      }
      if (contactLeaf !== 'done' && content.footer) {
        var p = footer.querySelector('p') || footer.querySelector('div')
        if (p) hstSetPlain(p, content.footer)
      }
      var links = footer.querySelectorAll('a')
      Array.prototype.forEach.call(links, function (a) {
        var t = hstText(a)
        if (/privacy|terms|license|cookie/i.test(t)) hstRemove(a)
      })
    }

    // 抓取的真实站点：结构/图片/交互都是设计的一部分，只换首屏文案与页脚版权，
    // 不做逐段清洗和版式克隆，避免把产品截图、导航、卡片等内容清空。
    function hstFillCapturedLanding(doc, content) {
      content = content || {}
      var h1 = doc.querySelector('h1') || doc.querySelector('[class*="hero"] h2, [class*="hero"] h1')
      var hero = h1 ? hstLandingSectionOf(h1) : null
      var title = content.title || '未命名演示'
      if (h1) {
        var leaves = hstLeaves(h1)
        if (leaves.length > 1) {
          hstSetLeaf(leaves[0], title)
          for (var i = 1; i < leaves.length; i++) hstRemove(leaves[i])
        } else {
          hstSetPlain(h1, title)
        }
      }
      var subtitle = content.subtitle || ''
      if (hero && subtitle) {
        var lead = hstLandingLead(hero, h1)
        if (lead) hstSetPlain(lead, subtitle)
      }
      if (hero) {
        var ctas = Array.prototype.filter.call(hero.querySelectorAll('a,button'), function (el) {
          return hstText(el).length > 2 && !/nav|menu|toggle|hamburger/i.test(el.getAttribute('class') || '')
        })
        if (ctas.length) hstSetLeaf(hstLeaves(ctas[0])[0] || ctas[0], content.cta || '立即开始')
      }
      // 页脚版权行替换成当前内容。
      var footer = doc.querySelector('footer') || hstLandingTopSections(doc).slice(-1)[0]
      if (footer) {
        var walker = doc.createTreeWalker(footer, 4, null, false)
        var node
        while ((node = walker.nextNode())) {
          var t = (node.nodeValue || '').trim()
          if (/©|copyright|all rights reserved/i.test(t)) {
            node.nodeValue = '© 2026 ' + title
            var host = node.parentElement
            if (host) host.setAttribute('data-hst-filled', '1')
            break
          }
        }
      }
      if (doc.title) doc.title = title
      return doc
    }

    function hstFillLanding(doc, content) {
      content = content || {}
      if (content.captured) return hstSerialize(hstFillCapturedLanding(doc, content))
      var sections = hstParseContent(content.body)
      if (!sections.length) {
        sections = [{ heading: content.title || '', lead: content.subtitle || '', blocks: [] }]
      }
      var tops = hstLandingTopSections(doc)
      var h1 = doc.querySelector('h1')
      var hero = h1 ? hstLandingSectionOf(h1) : (tops[0] || null)

      // 页脚：优先 <footer>，否则最后一个含版权/联系方式的 section。
      var footer = doc.querySelector('footer')
      if (!footer) {
        for (var i = tops.length - 1; i >= 0; i--) {
          if (/©|copyright|contact|hello|@/i.test(hstText(tops[i])) && tops[i] !== hero) { footer = tops[i]; break }
        }
      }

      // CTA：hero / footer 之外，带按钮（a/button）的 section。
      var cta = null
      for (var k = tops.length - 1; k >= 0; k--) {
        var sec = tops[k]
        if (sec === hero || sec === footer) continue
        if (sec.querySelector('h2') && sec.querySelector('a,button')) { cta = sec; break }
      }

      // 内容版式原型：优先有标题/卡片/列表的 section，跳过导航与菜单。
      var feature = null
      var textProto = null
      tops.forEach(function (sec) {
        if (sec === hero || sec === footer || sec === cta) return
        var cls = sec.getAttribute('class') || ''
        if (/\b(nav|navbar|menu|header|footer)\b/i.test(cls)) return
        if (sec.querySelector('nav') && hstText(sec).length < 400) return
        var heading = hstLandingH2(sec)
        var group = hstRepeatedGroup(sec)
        if (!hstLandingGroupOk(group)) group = null
        var score = sec.querySelectorAll('li').length * 2 + sec.querySelectorAll('p').length
        if (group) score += group.count * 3
        if (heading) score += 5
        if (!heading && !group && hstText(sec).length < 60) return
        if (!feature || score > feature.score) feature = { sec: sec, score: score }
        if (!textProto && heading) textProto = { sec: sec, score: score }
      })
      if (!feature && textProto) feature = textProto
      if (!textProto) textProto = feature
      if (!feature) feature = { sec: hero, score: 0 }
      if (!textProto) textProto = feature

      var protoFeature = feature.sec.cloneNode(true)
      var protoText = textProto.sec.cloneNode(true)

      // 删除旧的正文 / CTA / 页脚之外的所有 section，只保留 hero、cta、footer。
      tops.forEach(function (sec) {
        if (sec !== hero && sec !== footer && sec !== cta) hstRemove(sec)
      })

      if (hero && feature && feature.sec === hero) {
        var heroGroup = hstRepeatedGroup(hero)
        if (hstLandingGroupOk(heroGroup)) hstRemove(heroGroup.parent)
      }
      hstLandingFillHero(hero, content, sections)
      if (hero) hstLandingClean(hero, true)

      var host = (hero && hero.parentNode) || doc.body
      var anchor = cta || footer || null
      function insertBeforeAnchor(node) {
        if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(node, anchor)
        else host.appendChild(node)
      }

      sections.forEach(function (section, si) {
        if (!section.heading && !section.lead && !section.blocks.length) return
        var hasList = (section.blocks || []).length >= 2
        var clone = (hasList ? protoFeature : (protoText || protoFeature)).cloneNode(true)
        hstLandingFillSection(clone, section, content)
        insertBeforeAnchor(clone)
      })

      if (cta) {
        var ctaH2 = cta.querySelector('h2')
        if (ctaH2) hstSetPlain(ctaH2, content.closing || ('现在开始使用 ' + (content.title || '')))
        var ctaLead = hstLandingLead(cta, ctaH2)
        if (ctaLead && content.subtitle) hstSetPlain(ctaLead, content.subtitle)
        var ctaBtn = cta.querySelector('a,button')
        if (ctaBtn) hstSetLeaf(hstLeaves(ctaBtn)[0] || ctaBtn, content.cta || '立即开始')
        hstLandingClean(cta, true)
      }

      hstLandingFillFooter(footer, content, sections)
      doc.title = content.title || 'Landing page'
      return hstSerialize(doc)
    }

    // ── 主流程：封面 + 结尾固定，正文用挑中的版式克隆重建 ────────────────────
    function hstFillDocument(doc, content) {
      content = content || {}
      var slides = hstSlides(doc)
      if (!slides.length) throw new Error('这个模板里没有找到幻灯片节点')
      var activeCls = hstActiveClass(slides)

      var measure = doc.createElement('style')
      measure.setAttribute('data-hst-measure', '1')
      measure.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}.slide{transition:none!important}'
      ;(doc.head || doc.documentElement).appendChild(measure)

      var analyses = []
      for (var i = 0; i < slides.length; i++) {
        analyses.push(hstAnalyzeSlide(slides[i], i, slides.length, slides, activeCls))
      }
      var cover = slides[0]
      var closing = slides[slides.length - 1]
      var body = analyses.slice(1, slides.length - 1)
      var sections = hstParseContent(content.body)
      var layouts = hstPickLayouts(body)

      body.forEach(function (a) { hstRemove(a.slide) })

      hstActivate(cover, hstSlides(doc), activeCls)
      hstFillCover(cover, content, sections)

      var plan = hstBuildPlan(sections, layouts, content)
      if (!plan.length && sections.length && body.length) {
        // 兜底：没有识别出版式时，至少用第一张正文页重建内容页。
        var fallback = body[0].slide
        sections.forEach(function (section, si) {
          var clone = hstCloneSlide(fallback, closing)
          var current = hstSlides(doc)
          hstActivate(clone, current, activeCls)
          hstFillTextPage(clone, { section: section, chunk: { lead: section.lead, blocks: section.blocks.slice(0, 3) }, part: 0 }, content)
        })
      } else {
        plan.forEach(function (item) {
          var clone = hstCloneSlide(item.layout.slide, closing)
          var current = hstSlides(doc)
          hstActivate(clone, current, activeCls)
          if (item.kind === 'text') hstFillTextPage(clone, item, content)
          else if (item.kind === 'cards') hstFillCardsPage(clone, item, content)
          else if (item.kind === 'statement') hstFillStatementPage(clone, item.section, content)
          else if (item.kind === 'toc') hstFillTocPage(clone, item, content)
          else if (item.kind === 'quote') hstFillQuotePage(clone, item, content, sections)
          else if (item.kind === 'stats') hstFillStatsPage(clone, item, content)
        })
      }

      hstActivate(closing, hstSlides(doc), activeCls)
      hstFillClosing(closing, content, sections)

      var finalSlides = hstSlides(doc)
      finalSlides.forEach(function (slide) { hstScrub(slide); hstPruneEmpty(slide) })
      hstActivate(finalSlides[0], finalSlides, activeCls)
      hstUpdatePageText(doc, finalSlides.length)
      if (content.title) doc.title = content.title + ' · ' + (content.templateName || 'HTML deck')
      return hstSerialize(doc)
    }

    // ── 浏览器入口：把模板 HTML 塞进脚本被禁用的同源 iframe 里填 ───────────────
    function hstRender(templateHtml, content) {
      return new Promise(function (resolve, reject) {
        var frame = document.createElement('iframe')
        frame.setAttribute('sandbox', 'allow-same-origin')
        frame.setAttribute('aria-hidden', 'true')
        frame.setAttribute('title', '模板生成器')
        frame.style.cssText = 'position:fixed;left:-20000px;top:0;width:1920px;height:1080px;border:0;visibility:hidden'
        var done = false
        var timer = setTimeout(function () { finish() }, 9000)
        function finish() {
          if (done) return
          done = true
          clearTimeout(timer)
          try {
            var doc = frame.contentDocument
            if (!doc || !doc.documentElement) throw new Error('模板文档不可用')
            var html = content.kind === 'landing' ? hstFillLanding(doc, content) : (content.kind === 'motion' ? hstSerialize(doc) : hstFillDocument(doc, content))
            resolve(html)
          } catch (error) {
            reject(error)
          } finally {
            if (frame.parentNode) frame.parentNode.removeChild(frame)
          }
        }
        frame.onload = function () {
          var doc = frame.contentDocument
          var fonts = doc && doc.fonts && doc.fonts.ready ? doc.fonts.ready : Promise.resolve()
          Promise.race([fonts, new Promise(function (r) { setTimeout(r, 1200) })]).then(function () {
            setTimeout(finish, 40)
          })
        }
        frame.onerror = function () {
          clearTimeout(timer)
          done = true
          reject(new Error('模板加载失败'))
          if (frame.parentNode) frame.parentNode.removeChild(frame)
        }
        frame.srcdoc = String(templateHtml || '')
        document.body.appendChild(frame)
      })
    }

    // 调试：分析模板版式，返回每页分数与选中的版式 / plan。
    function hstInspect(templateHtml, content) {
      content = content || {}
      return new Promise(function (resolve, reject) {
        var frame = document.createElement('iframe')
        frame.setAttribute('sandbox', 'allow-same-origin')
        frame.setAttribute('aria-hidden', 'true')
        frame.style.cssText = 'position:fixed;left:-20000px;top:0;width:1920px;height:1080px;border:0;visibility:hidden'
        var done = false
        function finish() {
          if (done) return
          done = true
          try {
            var doc = frame.contentDocument
            var slides = hstSlides(doc)
            var activeCls = hstActiveClass(slides)
            var measure = doc.createElement('style')
            measure.setAttribute('data-hst-measure', '1')
            measure.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}'
            ;(doc.head || doc.documentElement).appendChild(measure)
            var analyses = slides.map(function (slide, i) { return hstAnalyzeSlide(slide, i, slides.length, slides, activeCls) })
            var body = analyses.slice(1, analyses.length - 1)
            var layouts = hstPickLayouts(body)
            var sections = hstParseContent(content.body)
            var plan = hstBuildPlan(sections, layouts, content)
            function cls(l) { return l ? (l.className || '') : null }
            resolve({
              slides: analyses.map(function (a) {
                return {
                  i: a.index, type: a.type, cls: a.className, gc: a.gc, cardOk: a.cardOk,
                  text: a.textScore, cards: a.cardScore, statement: a.statementScore,
                  toc: a.tocScore, quote: a.quoteScore, stats: a.statScore,
                  head: a.headline ? hstText(a.headline).slice(0, 60) : '',
                  body: hstText(a.slide).slice(0, 120)
                }
              }),
              layouts: { textA: cls(layouts.textA), textB: cls(layouts.textB), cards: cls(layouts.cards), statement: cls(layouts.statement), toc: cls(layouts.toc), quote: cls(layouts.quote), stats: cls(layouts.stats) },
              plan: plan.map(function (p) { return { kind: p.kind, layout: cls(p.layout), heading: p.section ? p.section.heading : '', part: p.part } })
            })
          } catch (e) {
            reject(e)
          } finally {
            if (frame.parentNode) frame.parentNode.removeChild(frame)
          }
        }
        frame.onload = function () {
          var doc = frame.contentDocument
          var fonts = doc && doc.fonts && doc.fonts.ready ? doc.fonts.ready : Promise.resolve()
          Promise.race([fonts, new Promise(function (r) { setTimeout(r, 1200) })]).then(function () { setTimeout(finish, 30) })
        }
        frame.onerror = function () { done = true; reject(new Error('模板加载失败')) }
        frame.srcdoc = String(templateHtml || '')
        document.body.appendChild(frame)
      })
    }

    window.__HST_FILL__ = {
      parse: hstParseContent,
      fillDocument: hstFillDocument,
      fillLanding: hstFillLanding,
      render: hstRender,
      inspect: hstInspect,
      slides: hstSlides,
      classify: hstClassify
    }
