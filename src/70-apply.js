    // ── 注册进 DSH 客户端 ─────────────────────────────────────────────────────
    // 一对注册：sidebar.panellist 出侧栏入口（图标组件即第二个参数，props 为
    // {size, active}），main 用同一个 key 挂面板本体。全部包在 effect 里，卸载
    // 时由 slots 自动回收；样式 <style> 也跟着 effect 的生命周期挂上/摘掉。
    function apply(ctx) {
      // 画廊的「AI 生成」需要把需求发给当前对话。DSH 客户端提供 conversation
      // 服务（send(text)），这里把 ctx 暴露给 React 树里的弹窗使用。
      try { window.__HST_CLIENT_CTX__ = ctx } catch (e) {}

      ctx.effect(function () {
        var styleEl = document.createElement('style')
        styleEl.setAttribute('data-html-style-template', 'editor')
        styleEl.textContent = editorCss()
        document.head.appendChild(styleEl)
        return function () {
          if (styleEl.parentNode) styleEl.parentNode.removeChild(styleEl)
        }
      })

      ctx.effect(function () {
        return ctx.slots.inject('main', function () {
          return ctx.slots.register({ name: 'main', key: ID }, Panel)
        })
      })

      // 会话输入框桥：拿到当前 Session 的 inputActions，用于把 AI 提示词直接填进输入框。
      ctx.effect(function () {
        return ctx.slots.inject('conversation.input.dock', function () {
          return ctx.slots.register({
            name: 'conversation.input.dock',
            id: 'html-style-template-input',
            order: 90
          }, InputBridge)
        })
      })

      ctx.effect(function () {
        return ctx.slots.inject('sidebar.panellist', function () {
          return ctx.slots.register({
            name: 'sidebar.panellist',
            id: ID,
            order: 55,
            label: function () { return TITLE }
          }, Icon)
        })
      })
    }

    exports.apply = apply
    exports.inject = ['slots', 'sessions']
    return module.exports
  }
})
