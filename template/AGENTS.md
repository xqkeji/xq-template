# 前端生成规范（AI 必读）

本目录是由 xq-template 生成的**纯 HTML 多页面**产品原型，构建工具为 Vite，技术栈为 **原生 HTML + TypeScript + SCSS**，UI **强制统一使用 Bootstrap 5** 风格。任何由 AI 生成或改写的页面 / 组件都必须遵守以下约定，否则视为不合格。

## 1. 核心规则：用 Bootstrap 5，不要手写布局 CSS
- 一切布局、间距、排版、颜色、卡片、按钮、表单、表格、提示、徽章等都**优先使用 Bootstrap 5 的 class**。
- **禁止**用自写 `<style>` 或内联 `style=` 去实现 Bootstrap 已提供的效果（栅格、margin/padding、字体颜色/粗细、圆角、阴影等）。
- 仅在极少数品牌定制（如主题色）时才写样式，且放进 `src/scss/style.scss`（SCSS），用 Bootstrap 变量/工具类扩展，不另起炉灶。
- 不要引入 Tailwind / Bulma 等其它 UI 框架，也不要使用 React / Vue 等前端框架——本项目就是原生 HTML + Bootstrap。

## 2. 技术栈：TypeScript + SCSS，Bootstrap CSS 走 main.ts、JS 走 classic script
- 源码入口是 `src/ts/main.ts`（**TypeScript，不是 .js**）。页面通过 `<script type="module" src="/ts/main.ts">` 引入。它内部 `import '../scss/style.scss'` 引入样式、`import 'xq-util'` 引入工具库。
- 样式写在 `src/scss/style.scss`（**SCSS，不是 .css**）。
- Bootstrap / bootstrap-icons 的 **CSS 只在 `src/ts/main.ts` 里 `import`**（`bootstrap/dist/css/bootstrap.min.css`、`bootstrap-icons/font/bootstrap-icons.css`），由 Vite 打包并按 `base: './'` 为每个页面注入相对路径的 `<link>`，兼容 http(s) 与 file://、任意嵌套层级。因此**不要在页面或 `header.html` 里手写 `<link ... bootstrap>`**。
- Bootstrap 的 **JS 不要在 `main.ts` 里 import**：由 `vite.config.mjs` 的 `bootstrap-classic` 插件把 `bootstrap.bundle.min.js` 拷到 `public/bootstrap/`，并在每个页面末尾注入 classic `<script defer>`（按页面层级算相对路径）。**`public/bootstrap/` 是构建生成物，已 gitignore，不要手工编辑或提交。**
- 之所以拆成 classic script：`type="module"` 脚本在 `file://`（origin 为 `null`）下会被 Chromium 按 CORS 拦掉不执行，classic script 不受限制 —— 这样**双击 `html/` 产物时 Bootstrap 交互依然可用**。
- `vite.config.mjs` 里的 `stripCrossorigin` 插件是 file:// 下样式生效的前提（带 `crossorigin` 的请求在 `file://` 会被按 CORS 拦截），**不要删除**。
- 下拉、折叠、模态、标签页等交互组件，直接用 Bootstrap 的 `data-bs-*` 属性即可自动初始化，无需手写 JS。注意：站点自有逻辑（`main.ts`）仍是 module 脚本，在 `file://` 下不执行 —— 涉及自有 JS 的验收请用 dev / http 预览。
- 类型检查：`npm run typecheck`（tsc --noEmit）。

## 3. 页面骨架（新增页面照抄）
整个 HTML 的开头（doctype / head / title / 打开 `<body>` / 顶部导航）已抽进 `src/partials/header.html`，结尾（页脚 / main.ts / 关闭 `</body></html>`）已抽进 `src/partials/footer.html`。内容页只写「开头片段 + 正文 + 结尾片段」：
```html
<xq-include file="/partials/header.html" title="页面标题" docClass=""></xq-include>

<main class="container py-4">
  <!-- 正文：全部用 Bootstrap class 布局 -->
</main>

<xq-include file="/partials/footer.html"></xq-include>
```
- `header.html` 内部用 `<?=$title?>` 输出页面标题、`<?=$docClass?>` 作为 `<body>` 的 class 令牌。**每个页面都必须显式传 `title`（页面标题）和 `docClass`（无额外 class 时传空 `""`）**——xq-include 的「未传变量清理」正则是有 bug 的，不传会残留 `<?`。
- **不要把正文写进 include 标签内部**：插件的 `<?=$content?>` 注入机制在 v1.1.x 是坏的，include 标签内部内容会被丢弃。正文必须放在 `header.html` 与 `footer.html` 两个 include 之间。
- 顶部导航在 `src/partials/header.html`（Bootstrap navbar，已存在），不要在页面里重复写导航；页脚在 `src/partials/footer.html`。
- 复用其它公共片段用 `<xq-include file="/partials/xxx.html">`，路径以 `/` 开头时相对源码根目录（src/）。`<?=$变量?>` 仅适合纯文本参数；**属性值里不能放含双引号的 HTML**（会被 Vite 解析搞坏），要传复杂结构就直接静态写进片段。

## 4. 必须套用的 Bootstrap 写法示例
- 容器与栅格：`<main class="container py-4">`、`<div class="row g-3"><div class="col-md-6">…</div></div>`、`.container-fluid`。
- 卡片：`<div class="card shadow-sm"><div class="card-body">…</div></div>`，标题用 `.card-title`、文本用 `.card-text`。
- 按钮：`<a class="btn btn-primary">`、`<button class="btn btn-outline-secondary">`。
- 表单：`<div class="mb-3"><label class="form-label">姓名</label><input class="form-control"></div>`；栅格表单用 `.row.g-3` + `.col-*`。
- 表格：`<table class="table table-striped table-hover align-middle">`。
- 提示与徽章：`<div class="alert alert-info">`、`<span class="badge bg-success rounded-pill">`。
- 工具类：间距 `mt-4`/`py-5`、文字 `text-muted`/`fw-bold`/`text-center`、弹性 `d-flex align-items-center justify-content-between` 等。
- 主题强调色变量为 `--xq-accent`（见 `src/scss/style.scss`），需要自定义颜色时优先复用它。
- 想看完整可运行范例，参考 `src/pages/components/index.html`（组件陈列页，集中展示上述所有组件的写法，新增页面应优先模仿它）。

## 5. 新增一个页面三步
1. 在 `src/pages/<页面名>/index.html` 新建，套用上方骨架（**务必传 `title` 与 `docClass`**）并用 Bootstrap 写内容。
2. 在 `vite.config.mjs` 的 `build.rollupOptions.input` 增加一条：`<页面名>: resolve(__dirname, 'src/pages/<页面名>/index.html')`。（注意 `root` 已设为 `'src'`，`__dirname` 是项目根，因此路径是 `src/pages/...`，**不要写成 `src/src/pages/...`**）
3. 在 `src/partials/header.html` 导航加一项：`<li class="nav-item"><a class="nav-link" href="/pages/<页面名>/index.html">菜单名</a></li>`。（`root='src'`，URL 以 `/` 开头时相对源码根，即 `/pages/...`，**不是** `/src/pages/...`）

## 6. 禁止事项
- 禁止写 `<style>` 块做布局；禁止引入其它 CSS / JS 框架。
- 禁止在 HTML 里手写引入 Bootstrap（CSS 由 `main.ts` import 经 Vite 打包，JS 由 `bootstrap-classic` 插件注入），也禁止在 `main.ts` 里 `import 'bootstrap'`。
- 禁止用前端框架（React/Vue 等）重写页面。

## 7. 运行与预览（AI 必读）
- 本仓库是 Vite 多页静态站（`root='src'`，构建产物输出到仓库根 `html/`）。**`src/` 下的 HTML 源文件不能用浏览器直接打开**：页面使用 `<xq-include>` 公共片段（以及可选的 `<?=$变量?>` 占位符），这些标记只有在经过 Vite 处理（dev / build）后才会被替换并注入 Bootstrap。直接双击/打开 `src/` 下的源文件，会看到未替换的占位标签和缺失样式（破页面）。
- 预览方式（二选一）：
  1. **开发预览（推荐）**：`npm run dev` 启动 Vite 开发服务器，默认地址 http://localhost:5173/ （具体端口以 `vite.config.mjs` 为准）。浏览器访问 http://localhost:5173/<页面路径> 即可看到已解析的完整页面，并支持热更新。
  2. **构建产物**：`npm run build` 把站点产出到仓库根 `html/` 目录，之后可直接打开 `html/index.html`（已是完整静态、无占位符的成品；`file://` 下样式、图标与 Bootstrap 交互均正常，仅站点自有的 module 脚本不执行）。
- **导出 PDF**：`npm run pdf` 用 Playwright 把 `html/` 下所有页面合并导出为单个 `prototype.pdf`（A4、保留背景色）。**页面顺序跟随 `vite.config.mjs` 里 `build.rollupOptions.input` 的注册顺序**（不是文件名字母序）——要调整 PDF 章节顺序就改入口注册顺序；未注册的游离 HTML 会按路径排在末尾。首次需安装浏览器内核：`npx playwright install chromium`。导出前必须先 `npm run build`。 <!-- xq:pdf -->
- **AI 工具预览约定**：当 AI（WorkBuddy / Trae 等会读取本文件或其 `CLAUDE.md` 副本的工具）需要向用户展示某个页面时，**应提供 dev server URL（如 http://localhost:5173/<页面路径>）或 build 后的 `html/<页面>` 产物路径，而不要直接传 `src/` 下的源文件路径**——否则内置预览会被当作未解析源文件打开，呈现破页面。若 dev server 未启动，先执行 `npm run dev` 再提供 URL。
- 生成器（`xq-template/index.js`）会把本仓库 `AGENTS.md` 与 `CLAUDE.md` 一并拷贝到新项目，因此以上约定对所有由本模板生成的项目自动生效。
<!-- xq:slides:begin -->

## 8. 课件模式（deck）
本项目启用了课件（幻灯片）模式，生成 / 修改教学课件页时必须遵守：
- **一个课件 = 一个章节目录**：每个 HTML 课件放在 `src/pages/slides/<章节名>/index.html`（如 `chapter-1`、`chapter-2`），彼此独立。`vite.config.mjs` 的 `slidesInputs()` 会递归扫描该目录并自动注册每个章节入口，**新增章节无需改任何配置**（章节顺序按目录名排序，也是 PDF 导出的章节顺序）。
- **课件目录页是首页 `src/index.html`**：`--slides` 生成时首页即「课件列表」，用 Bootstrap 卡片列出各章节，链接**用相对路径** `pages/slides/<章节>/index.html` 进入（不要用 `/` 开头，保证 `file://` 双击也能跳）。新增章节要同步在首页加一张卡片。
- **课件页结构**：`<body class="deck deck-theme-dark">`（通过 header include 的 `docClass` 传入）。每张幻灯片是一个 `<section class="slide" data-title="页标题">`，放在 `.deck` 容器内；**每页务必写 `data-title`**（页内目录与 PDF 书签都取它，缺省回退首个 h1-h3）。幻灯片**内部**排版仍一律用 Bootstrap class（第 1、4 节规则不变）。点击热区、底部导航条、帮助模态框已整体抽成 `src/partials/slides/deck-ui.html`，章节页在 `.deck` 之后、footer include 之前放一个 `<xq-include file="/partials/slides/deck-ui.html">` 即可，**不要再内联重复写**（其中「返回目录」按钮 `href="../../../index.html"` 的路径层级照抄不要改）。
- **CSS 白名单**：分页、过渡、热区、底部导航条、主题、备注浮层、沉浸模式、打印分页等 deck 效果只允许写在 `src/scss/_slides.scss`（由 `style.scss` 的 `@use 'slides'` 引入）。这是对第 1 节「禁止手写布局 CSS」的唯一课件模式豁免——但仅限该文件，且不得影响非 deck 页面（所有规则都挂在 `body.deck` / `.deck` / `.slide` 选择器下）。
- **翻页引擎**：`src/ts/deck.ts` 由 `vite.config.mjs` 的 `deck-classic` 插件用 typescript 转译为 IIFE，输出 `public/deck/deck.js`，以 classic `<script defer>` 注入 `pages/slides` 下的每个课件页——**因此 deck.ts 里禁止写 import / export**（无模块系统，Bootstrap API 用 `window.bootstrap`）。`public/deck/` 与 `public/bootstrap/` 一样是构建生成物，已 gitignore，不要手工编辑或提交。
- **deck 提供的钩子**（样式与交互依赖这些 class / 属性，新增幻灯片时沿用）：`.slide.active` / `.slide.before`（引擎切换，勿手写）、`.slide .fragment`（要点逐步显示：按 → 先逐条加 `.on`，全部显示后才翻页；TOC/数字键/深链跳入视为全显示）、`data-title`（页内目录与 PDF 书签标题）、`data-notes`（演讲者备注，放映时按 N 浮层显示，换行用 `&#10;`）、`.deck-zone-left|right`（点击热区）、`.deck-bar` + `.progress-bar` + `.deck-counter` + `#deckScore`（底部导航条与测验计分徽标，双击徽标重置）、`[data-deck="prev|next|first|last|toc|help|full"]`（控制按钮）、`#deckToc`（页内目录 offcanvas，由引擎自动生成）、`#deckNotes`（备注浮层，引擎自动生成）、`#deckHelp`（帮助模态框，由 deck-ui 提供）、`.quiz-option[data-correct]` + `.quiz-feedback`（测验页反馈，答对即计分并持久化到 localStorage）、`body.deck-immersive` + `body.deck-idle`（沉浸模式状态类，引擎切换）。多章节课件时引擎还会按 `window.__DECK_CHAPTERS__`（构建时注入）在导航条自动加「上一章 / 下一章」按钮，无需手写。快捷键：`←→/空格/PgUp/PgDn` 翻页、`Home/End` 首尾、`1-9` 跳页、`M` 目录、`N` 备注、`I` 沉浸模式、`F` 全屏、`?` 帮助、触摸滑动翻页。
- **主题与舞台**：`docClass` 可选 `deck-theme-dark`（深色投影）或浅色预设 `deck-theme-blue|red|green|ocean|purple|sunset|sakura`（定义于 `_slides.scss` 的 `$deck-themes`，加新配色改该 map 即可）；需要不同分辨率/投影/PDF 所见一致时给 `<body>` 另加 `data-stage="fixed"`（1280×720 固定画布自动缩放，引擎经 `--deck-scale` 控制）。代码块写 `<pre><code class="language-xxx">`，构建后 highlight.js 自动高亮（classic script，file:// 可用）。
- **版式片段**：可复用版式放 `src/partials/slides/`（cover / two-col / quiz / goals / section / compare / timeline / summary / end / code / deck-ui 为范例），用 `<xq-include file="/partials/slides/xxx.html">` 静态复用；片段本身要写成完整的 `<section class="slide" data-title="…">…</section>`，注意第 3 节的 include 变量坑。片段是通用静态文案，章封面等含章节专名的页建议直接写在页面里。
- **新增幻灯片**：在对应章节的 `.deck` 内加 `<section class="slide">` 即可，deck 引擎自动纳管（页码 / 进度 / 深链 `#/n`）；不需要改 TS。
- **导出 PDF**：`npm run pdf -- --slides` 只导出含 `.deck` 的课件页（首页目录页不含 deck，自动排除），横版 16:9（297×167mm），每张 `.slide` 一页（依赖 `_slides.scss` 的 `@media print` 规则），章节顺序即注册顺序，输出 `slides.pdf`，并按「页面 `<title>` → 各页 `data-title`」自动写入两级 PDF 书签；不带 `--slides` 仍是原有 A4 竖版行为。导出前必须先 `npm run build`。
- **验收**：课件页必须验证 `file://` 双击 `html/pages/slides/<章节>/index.html` 可翻页、可返回目录（classic script 不受 module 限制）；dev 下改 `deck.ts` 会自动重编译，刷新即生效。
<!-- xq:slides:end -->
