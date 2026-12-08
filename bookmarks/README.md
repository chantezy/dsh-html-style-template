# 浏览器书签同步

`state.json` 记录浏览器「收藏夹栏 > 界面设计」下三个文件夹的同步状态：

| 文件夹 | id | 用途 |
| --- | --- | --- |
| 动效案例 | 2059 | 开源、可复用源码的动效 → `templates-motion/` |
| 开源落地页 | 3276 | 单文件 HTML 落地页 → `templates-landing/` |
| 幻灯片 | 2975 | 可复用 HTML 幻灯片 → `templates/` 或 `templates-landing/` |

每条书签字段：

- `status`: `added`（已收录为模板）、`seen`（看过但不适合收录）、`skipped`（抓取失败/许可问题）
- `slug`: 收录后的模板 slug（`added` 时必填）
- `reason`: 跳过原因

## 新增一套落地页的最小流程

1. 从 GitHub blob 链接换成 raw 链接下载 HTML，存到 `templates-landing/<slug>/index.html`。
2. 如引用本地图片，下载到同目录并在 `template.json` 里保留相对路径；构建时 `scripts/build-data.mjs` 会内联成 data URI。单张图 > 1MB 时先压到 WebP。
3. 写 `template.json`：`kind: "landing"`、`name`、`tagline`、`styles`（9 个设计运动之一或多个）、`source { name, url, license, copyright }`、`entry: "index.html"`、`fromBookmark: true`。
4. 截缩略图：Chrome `--headless=new --window-size=1440,900 --virtual-time-budget=3500 --screenshot`，裁顶部 16:9 缩放到 640×360 WebP，放 `assets/thumbs/<slug>.webp`。
5. 跑 `node scripts/build-data.mjs && node build.mjs && node test/check.mjs`，必要时同步 `test/check.mjs` 里的模板数量。

## 动效

只收录**明确开源许可**（MIT/Apache-2.0 等）且能独立复用的效果。每个 `templates-motion/<slug>/` 放一个自包含 `index.html` + `template.json`（`kind: "motion"`、`inspiredBy` 指向原始资源）。动效页不参与确定性填充，预览时直接滚动查看；「做同款」会让 AI 复用它的动效与视觉语言。

## 定时任务

- 每周一 10:00（Asia/Shanghai）自动检查一次。
- 任务提示词会要求：读取三个文件夹 → 与 `state.json` 对比 → 仅处理新增条目 → 抓取/收录 → 生成缩略图 → 重建 → 更新状态 → 汇报新增与跳过清单。
