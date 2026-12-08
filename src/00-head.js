window.__ModuleLoader__.load({
  id: 'html-style-template',
  factory(require) {
    'use strict'

    // 模块形态与 dsh-video-skin/client.js 一致：自建 module/exports，最后把
    // apply / inject 挂上去再 return module.exports，loader 才认得。
    var module = { exports: {} }
    var exports = module.exports

    var React = require('react')
    var h = React.createElement

    var STORAGE_KEY = 'dsh.html-style-template.v1'
    var PAGE_W = 1920
    var PAGE_H = 1080
    var ACCENTS = ['coral', 'lime', 'lavender', 'sky', 'violet', 'yellow', 'peach', 'mint']
    var ACCENT_LABEL = {
      coral: '珊瑚', lime: '柠檬', lavender: '雾紫', sky: '雾蓝',
      violet: '紫罗兰', yellow: '柠黄', peach: '蜜桃', mint: '薄荷'
    }

    function esc(value) {
      return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
        return ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '"' ? '&quot;' : '&#39;'
      })
    }

    function pad2(n) {
      return (n < 10 ? '0' : '') + n
    }

    function lines(text) {
      return String(text == null ? '' : text)
        .split('\n')
        .map(function (s) { return s.trim() })
        .filter(Boolean)
    }

    function paras(text) {
      return String(text == null ? '' : text)
        .split(/\n\s*\n/)
        .map(function (s) { return s.trim() })
        .filter(Boolean)
    }

    function pairOf(line) {
      var parts = String(line).split('|')
      return {
        a: (parts[0] || '').trim(),
        b: parts.slice(1).join('|').trim()
      }
    }

    function pairsOf(text) {
      return lines(text).map(pairOf).filter(function (p) { return p.a || p.b })
    }

    function maxLineWidth(text) {
      var w = 0
      String(text == null ? '' : text).split('\n').forEach(function (line) {
        var lineW = 0
        for (var i = 0; i < line.length; i++) {
          var code = line.charCodeAt(i)
          lineW += code >= 0x2e80 && code <= 0x9fff ? 1 : 0.56
        }
        if (lineW > w) w = lineW
      })
      return w
    }

    // 让标题落在给定的宽度预算里：中文按 1em、西文按 .56em 估宽。
    function titleSize(text, budget, max, min) {
      var w = maxLineWidth(text)
      if (w <= 0) return max
      var size = Math.floor(budget / w)
      if (size > max) size = max
      if (size < min) size = min
      return Math.floor(size / 2) * 2
    }

    var HL_COLORS = { coral: 1, lime: 1, lavender: 1, sky: 1, violet: 1, yellow: 1, peach: 1, mint: 1 }

    function rich(text, words, palette) {
      var plain = String(text == null ? '' : text)
      var list = Array.isArray(words)
        ? words
        : String(words == null ? '' : words).split(/[,，、]/)
      list = list.map(function (w) { return String(w).trim() }).filter(Boolean).slice(0, 3)
      var pal = (Array.isArray(palette) ? palette : []).filter(function (name) { return HL_COLORS[name] })
      if (!pal.length) pal = ['lime', 'sky', 'peach']
      var ranges = []
      list.forEach(function (needle) {
        var at = plain.indexOf(needle)
        if (at >= 0) ranges.push({ at: at, len: needle.length })
      })
      ranges.sort(function (a, b) { return a.at - b.at })
      var kept = []
      ranges.forEach(function (range) {
        var last = kept[kept.length - 1]
        if (!last || range.at >= last.at + last.len) kept.push(range)
      })
      var out = ''
      var cursor = 0
      kept.forEach(function (range, index) {
        out += esc(plain.slice(cursor, range.at)) +
          '<span class="hl hl-' + pal[index % pal.length] + '">' +
          esc(plain.slice(range.at, range.at + range.len)) + '</span>'
        cursor = range.at + range.len
      })
      out += esc(plain.slice(cursor))
      return out.replace(/\n/g, '<br>')
    }

    function deckTitleOf(deck) {
      var first = deck.slides && deck.slides[0]
      if (first && first.fields && first.fields.title) return first.fields.title
      return deck.title || '未命名幻灯片'
    }

    function relLuminance(hex) {
      var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim())
      if (!m) return 1
      var n = parseInt(m[1], 16)
      var channels = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function (v) {
        v /= 255
        return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
      })
      return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
    }

    function contrast(a, b) {
      var la = relLuminance(a)
      var lb = relLuminance(b)
      var hi = Math.max(la, lb)
      var lo = Math.min(la, lb)
      return (hi + 0.05) / (lo + 0.05)
    }
