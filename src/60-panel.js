    // ── 侧栏图标与面板外壳 ────────────────────────────────────────────────────
    function Icon(props) {
      var size = props && props.size ? props.size : 20
      var active = !!(props && props.active)
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        'aria-hidden': 'true',
        focusable: 'false'
      },
        h('rect', { x: 2.3, y: 4.6, width: 19.4, height: 13, rx: 3.2, stroke: 'currentColor', strokeWidth: 1.7 }),
        h('rect', { x: 5.6, y: 8.1, width: 9.2, height: 3.2, rx: 1.6, fill: 'currentColor' }),
        h('rect', { x: 5.6, y: 13.2, width: 5.6, height: 1.6, rx: 0.8, fill: 'currentColor', opacity: 0.45 }),
        h('circle', { cx: 18.4, cy: 8.6, r: 1.9, fill: active ? 'currentColor' : '#E85D4E' })
      )
    }

    function Panel() {
      return h('div', { className: 'ss-panel' }, h(Editor))
    }
