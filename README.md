# HTML style template · 模板画廊

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Templates](https://img.shields.io/badge/templates-97-111827.svg)](https://github.com/chantezy/dsh-html-style-template)
[![DeepSeek Harness](https://img.shields.io/badge/DeepSeek%20Harness-plugin-4f46e5.svg)](https://github.com/chantezy/dsh-html-style-template)
[![Stars](https://img.shields.io/github/stars/chantezy/dsh-html-style-template?style=flat&label=stars)](https://github.com/chantezy/dsh-html-style-template/stargazers)

给 DeepSeek Harness 左侧栏加一个模板画廊：**挑一套喜欢的网页模板，点「做同款」，自动新建一个会话并把提示词填好；补上你的主题和资料发送，由对话里的 AI 按这套模板的设计系统生成单文件 HTML。**

内置 **97 套**网页模板：38 套 HTML 幻灯片 + 19 套落地页 + 40 套动效。列表按模板加入时间倒序排列，同一时间加入的按名称稳定排序。落地页来自 [Uisual Freebies](https://github.com/uisual/freebies)、[instalanding.ai](https://github.com/RayVelez27/instalanding.ai)、[Open Design](https://github.com/nexu-io/open-design) 等 MIT/Apache-2.0 项目；幻灯片来自 [beautiful-html-templates](https://github.com/zarazhangrui/beautiful-html-templates)（34 套）、[html-ppt-skill](https://github.com/lewislulu/html-ppt-skill)（3 套）与 1 套原创基线「秩序与自由」；40 套动效均为原创演示。**本仓库不包含仅限本地私用的 30 套 lanshu 原版幻灯片和 4 套真实站点抓取案例**，它们不会随仓库发布。

![画廊](assets/screens/gallery.webp)

## 用起来是什么样

1. 点左侧栏的模板图标，打开画廊。
2. 卡片列表显示**缩略图、模板名、类型和风格标签**（极简 / 杂志 / 复古 / 大胆 / 科技）。顶部是一组筛选：全部 / 幻灯片 / 落地页 / 动效 + 5 个风格标签（悬停有说明）；列表按加入时间倒序；也支持搜索模板名、描述和使用场景。
3. **悬停卡片**时，缩略图右下角出现深色「✦ 做同款」按钮（不做整卡遮罩）。
4. **点卡片任意位置**（或按 Enter）打开预览弹窗：悬浮大弹窗，顶部是标题 / 描述 / 操作栏，下方预览区尽量铺满；幻灯片用键盘 / 滚轮 / 预览图两侧悬浮按钮翻页，右上角图标可展开 / 收起右侧一列**逐页缩略图**，点任意缩略图直接跳页；落地页与动效在弹窗里直接上下滚动。

![预览](assets/screens/preview.webp)

5. **点「做同款」**：插件会根据这套模板生成一段 AI 提示词，**自动新建一个会话页**并把它填进输入框；补上你的主题和资料，发送即可。不再弹表单，也不用手动复制模板信息。


6. 对话里的 Agent 会读取模板 HTML，复用它的字体、色板、栅格、装饰、图片和翻页脚本，重写页面内容，并把单文件 HTML 保存到 `HTML style template/generated/<slug>-<主题>.html`，回复里会给出路径。生成后还可以继续在对话里让 Agent 调整。

模板来源标注在详情弹窗的侧边栏顶部；侧边栏收起时不显示来源，展开后即可看到；落地页没有侧边栏，来源显示在弹窗标题下方。

## 内容怎么写

提示词里有「我的主题」和「我的需求 / 资料」两个空位，直接写在冒号后面即可。资料推荐用轻量 Markdown，Agent 更容易判断页面结构：

- `## 小标题` / `一、xxx` / `1. xxx` → 一节（幻灯片一页 / 落地页一个 section）
- `-` / `*` 开头 → 列表，通常对应卡片或要点
- 小节的第一段 → 导语
- 也可以直接粘贴整篇文档；Word 请另存为 md/txt 或复制正文

示例资料：

```
## 问题
设计工具被少数厂商锁定，团队每年为席位付费，资产却无法在本地运行。
- 订阅成本每年增长 30%
- 设计资产被锁在云端
- 模型与数据无法私有化

## 产品
一个开源的设计引擎：模型、模板和数据都留在本地，Agent 直接产出可交付的设计稿。
- 本地推理，零数据外传
- 模板即代码，团队可复用
- 一条命令导出 HTML

## 商业模式
开源核心免费，企业版按团队规模收费。

## 进展
已有 12 家设计团队在用，ARR 达到 $180K。
```

- 每个 `##` 小节通常生成一页（或落地页的一个 section）；页数会按内容自动增减。
- 资料越具体（数字、结论、行动项），生成结果越接近可直接交付的页面。
- 生成后可以在对话里继续让 Agent 改某一页、换配色或调整节奏。

## 导出

- 导出由对话里的 Agent 完成：生成后把单文件 HTML 写到 `HTML style template/generated/`，对话里会给出路径。
- 文件内联了模板的 `<style>`、导航脚本、`deck-stage.js` 和落地页本地图片；模板若引用 Google Fonts，仍是一条外链。
- 需要 PDF 时，用浏览器打开生成的 HTML，「打印 → 另存为 PDF」。
- 幻灯片翻页：方向键 / 空格 / Home / End；`deck-stage` 模板自带缩放与页码。

## 目录结构

```
HTML style template/
├── index.js                  # Node 侧入口（插件声明）
├── client.js                 # 构建产物：DSH 浏览器端 bundle
├── build.mjs                 # 拼接 src/*.js → client.js
├── src/
│   ├── 00-head.js            # bundle 外壳、React、h()
│   ├── 05-data.js            # 97 套模板元数据 + 模板 HTML（构建生成，勿手改）
│   ├── 40-fill.js            # 浏览器端确定性填充引擎（内部保留 + 回归测试）+ 动效直出
│   ├── 50-editor.js          # 画廊 UI（列表 / 预览弹窗 / 做同款 → 填 AI 提示词）
│   ├── 60-panel.js           # 侧栏图标与面板外壳
│   └── 70-apply.js           # 注册 main + sidebar.panellist + 捕获对话输入框
├── templates-motion/        # 40 套原创动效演示（kind: motion）
├── bookmarks/               # 浏览器书签同步状态与每周维护说明
├── assets/
│   ├── thumbs/               # 97 张模板封面（640×360 webp）+ slides/ 下 384 张逐页缩略图
│   └── screens/              # README 截图
├── templates/                # 38 套幻灯片模板 + index.json + LICENSE
├── templates-landing/        # 19 套落地页模板
├── scripts/build-data.mjs    # templates*/ → src/05-data.js
├── scripts/shot-slides.mjs   # headless 截取每套幻灯片的逐页缩略图
├── test/                     # 静态冒烟测试 + headless harness
├── locale/                   # zh / en
└── THIRD_PARTY_NOTICES.md
```

## 开发

```bash
# 1. 上游模板有更新时，重新生成数据模块
node scripts/build-data.mjs

# 2. 拼接浏览器 bundle
node build.mjs

# 3. 静态冒烟测试（不启浏览器，校验 97 套数据 / 缩略图 / 内联结果）
node test/check.mjs

# 4. headless Chrome 跑填充，产物在 test/out/
node test/run-fill.mjs            # 97 套全部
node test/run-fill.mjs --deck     # 只跑 44 套幻灯片
node test/run-fill.mjs --landing  # 只跑 19 套落地页
node test/run-fill.mjs capsule uisual-flow

# 5. 本地画廊 UI 调试（另开一个终端）
node test/serve.mjs
```

## 每周自动同步浏览器书签

`bookmarks/state.json` 是本地同步状态（已在 `.gitignore` 中排除，不随仓库提交），记录了「界面设计」下三个书签文件夹的已收录条目：

- 动效案例（id 2059）
- 开源落地页（id 3276）
- 幻灯片（id 2975）

已创建一个每周一 10:00（Asia/Shanghai）的定时任务：读取这三个文件夹，和 `bookmarks/state.json` 对比，把新增的、可静态复用的案例补进 `templates-landing/` 或 `templates-motion/`，生成缩略图、重建 `src/05-data.js` 与 `client.js`，再更新状态文件。抓不到或有版权问题的条目会记录到 `skipped` 并跳过。

手动触发时也可以直接对 Agent 说：「同步浏览器书签里的模板」。维护说明见 `bookmarks/README.md`。
