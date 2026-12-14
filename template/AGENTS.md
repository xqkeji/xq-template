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
  2. **构建产物**：`npm run build` 把站点产出到仓库根 `html/` 目录，之后可直接打开 `html/index.html`（已是完整静态、无占位符的成品；`file://` 下样式、图标与 Bootstrap 交互均正常，仅站点自有的 module 脚本不执行）。 <!-- xq:nolib -->
  2. **构建产物**：`npm run html` 把站点产出到仓库根 `html/` 目录（组件模式下 `npm run build` 打的是 `dist/` 库产物，见第 10 节），之后可直接打开 `html/index.html`（已是完整静态、无占位符的成品；`file://` 下样式、图标与 Bootstrap 交互均正常，仅站点自有的 module 脚本不执行）。 <!-- xq:lib -->
- **导出 PDF**：`npm run pdf` 用 Playwright 把 `html/` 下所有页面合并导出为单个 `prototype.pdf`（A4、保留背景色）。**页面顺序跟随 `vite.config.mjs` 里 `build.rollupOptions.input` 的注册顺序**（不是文件名字母序）——要调整 PDF 章节顺序就改入口注册顺序；未注册的游离 HTML 会按路径排在末尾。首次需安装浏览器内核：`npx playwright install chromium`。导出前必须先构建站点（非组件模式 `npm run build`；组件模式的 `npm run pdf` 已自动先跑 `npm run html`）。 <!-- xq:pdf -->
- **AI 工具预览约定**：当 AI（WorkBuddy / Trae 等会读取本文件或其 `CLAUDE.md` 副本的工具）需要向用户展示某个页面时，**应提供 dev server URL（如 http://localhost:5173/<页面路径>）或 build 后的 `html/<页面>` 产物路径，而不要直接传 `src/` 下的源文件路径**——否则内置预览会被当作未解析源文件打开，呈现破页面。若 dev server 未启动，先执行 `npm run dev` 再提供 URL。
- 生成器（`xq-template/index.js`）会把本仓库 `AGENTS.md` 与 `CLAUDE.md` 一并拷贝到新项目，因此以上约定对所有由本模板生成的项目自动生效。
<!-- xq:slides:begin -->

## 8. 课件模式（deck）
本项目启用了课件（幻灯片）模式，生成 / 修改教学课件页时必须遵守：
- **一次授课 = 一个课件目录**：每个 HTML 课件放在 `src/pages/ppt/<NN-标题>/index.html`（如 `01-课件骨架与规范`、`02-编写教学内容`），彼此独立。`vite.config.mjs` 的 `pptInputs()` 会递归扫描该目录并自动注册每个入口，**新增课件无需改任何配置**（目录名排序即授课顺序，也是 PDF 导出的章节顺序）。编号 `NN` 取自 `docs/授课计划.md`，命名禁用字符见第 9 节。
- **课件目录页是首页 `src/index.html`**：`--ppt` 生成时首页即「课件列表」，用 Bootstrap 卡片列出各课时，链接**用相对路径** `pages/ppt/<NN-标题>/index.html` 进入（不要用 `/` 开头，保证 `file://` 双击也能跳）。新增课件要同步在首页加一张卡片。
- **课件页结构**：`<body class="deck deck-theme-dark">`（通过 header include 的 `docClass` 传入）。每张幻灯片是一个 `<section class="slide" data-title="页标题">`，放在 `.deck` 容器内；**每页务必写 `data-title`**（页内目录与 PDF 书签都取它，缺省回退首个 h1-h3）。幻灯片**内部**排版仍一律用 Bootstrap class（第 1、4 节规则不变）。点击热区、底部导航条、帮助模态框已整体抽成 `src/partials/ppt/deck-ui.html`，章节页在 `.deck` 之后、footer include 之前放一个 `<xq-include file="/partials/ppt/deck-ui.html">` 即可，**不要再内联重复写**（其中「返回目录」按钮 `href="../../../index.html"` 的路径层级照抄不要改）。**页面首行 include 的 `title="NN 标题"` 必须与目录名同步**：跨课时「上一章 / 下一章」按钮和 PDF 一级书签取的是页面 `<title>`（构建时从 `<xq-include … title="…">` 提取），不是目录名，不同步就会显示成别的课时。
- **CSS 白名单**：分页、过渡、热区、底部导航条、主题、备注浮层、沉浸模式、打印分页等 deck 效果只允许写在 `src/scss/_ppt.scss`（由 `style.scss` 的 `@use 'ppt'` 引入）。这是对第 1 节「禁止手写布局 CSS」的唯一课件模式豁免——但仅限该文件，且不得影响非 deck 页面（所有规则都挂在 `body.deck` / `.deck` / `.slide` 选择器下）。
- **翻页引擎**：`src/ts/deck.ts` 由 `vite.config.mjs` 的 `deck-classic` 插件用 typescript 转译为 IIFE，输出 `public/deck/deck.js`，以 classic `<script defer>` 注入 `pages/ppt` 下的每个课件页——**因此 deck.ts 里禁止写 import / export**（无模块系统，Bootstrap API 用 `window.bootstrap`）。`public/deck/` 与 `public/bootstrap/` 一样是构建生成物，已 gitignore，不要手工编辑或提交。
- **deck 提供的钩子**（样式与交互依赖这些 class / 属性，新增幻灯片时沿用）：`.slide.active` / `.slide.before`（引擎切换，勿手写）、`.slide .fragment`（要点逐步显示：按 → 先逐条加 `.on`，全部显示后才翻页；TOC/数字键/深链跳入视为全显示）、`data-title`（页内目录与 PDF 书签标题）、`data-notes`（演讲者备注，放映时按 N 浮层显示，换行用 `&#10;`）、`.deck-zone-left|right`（点击热区）、`.deck-bar` + `.progress-bar` + `.deck-counter` + `#deckScore`（底部导航条与测验计分徽标，双击徽标重置）、`[data-deck="prev|next|first|last|toc|help|full"]`（控制按钮）、`#deckToc`（页内目录 offcanvas，由引擎自动生成）、`#deckNotes`（备注浮层，引擎自动生成）、`#deckHelp`（帮助模态框，由 deck-ui 提供）、`.quiz-option[data-correct]` + `.quiz-feedback`（测验页反馈，答对即计分并持久化到 localStorage）、`body.deck-immersive` + `body.deck-idle`（沉浸模式状态类，引擎切换）。多个课件时引擎还会按 `window.__DECK_CHAPTERS__`（构建时注入）在导航条自动加「上一章 / 下一章」按钮，无需手写。快捷键：`←→/空格/PgUp/PgDn` 翻页、`Home/End` 首尾、`1-9` 跳页、`M` 目录、`N` 备注、`I` 沉浸模式、`F` 全屏、`?` 帮助、触摸滑动翻页。
- **主题与舞台**：`docClass` 可选 `deck-theme-dark`（深色投影）或浅色预设 `deck-theme-blue|red|green|ocean|purple|sunset|sakura`（定义于 `_ppt.scss` 的 `$deck-themes`，加新配色改该 map 即可）；需要不同分辨率/投影/PDF 所见一致时给 `<body>` 另加 `data-stage="fixed"`（1280×720 固定画布自动缩放，引擎经 `--deck-scale` 控制）。代码块写 `<pre><code class="language-xxx">`，构建后 highlight.js 自动高亮（classic script，file:// 可用）。
- **版式片段**：可复用版式放 `src/partials/ppt/`（cover / two-col / quiz / goals / section / compare / timeline / summary / end / code / deck-ui 为范例），用 `<xq-include file="/partials/ppt/xxx.html">` 静态复用；片段本身要写成完整的 `<section class="slide" data-title="…">…</section>`（**片段也要带 `data-title`**，否则页内目录与书签退化成回退标题），注意第 3 节的 include 变量坑。片段是通用静态文案，课时封面等含专名的页建议直接写在页面里。
- **新增幻灯片**：在对应课件目录的 `.deck` 内加 `<section class="slide">` 即可，deck 引擎自动纳管（页码 / 进度 / 深链 `#/n`）；不需要改 TS。
- **导出 PDF**：`npm run pdf -- --ppt`（`--slides` 是同义别名）只导出含 `.deck` 的课件页（首页目录页不含 deck，自动排除），横版 16:9（297×167mm），每张 `.slide` 一页（依赖 `_ppt.scss` 的 `@media print` 规则），课时顺序即目录名注册顺序，输出 `ppt.pdf`，并按「页面 `<title>` → 各页 `data-title`」自动写入两级 PDF 书签；`--only 03,05` 只导指定课时（按目录名子串匹配）；不带 `--ppt` 仍是原有 A4 竖版行为。导出前必须先 `npm run build`。
- **验收**：课件页必须验证 `file://` 双击 `html/pages/ppt/<NN-标题>/index.html` 可翻页、可跨课时跳转、可返回目录（classic script 不受 module 限制）；dev 下改 `deck.ts` 会自动重编译，刷新即生效。

## 9. 教学文档流水线（教学大纲 → 授课计划 → 教案 / 教材 / 章节测试 / 上机实验 → 课件）
课件不是凭空写的。仓库根 `docs/` 存教学文档源（`.md`，目录与文件名用中文，课时文件用 `NN-标题`），**它们不进构建产物**（Vite `root='src'`，只有 html 入口与 `public/` 会进 `html/`），是人与 AI 共用的底稿，可按需导出 Word 或不导出。
- **生成方向是单向流水线**，每一层只以上一层为依据：
  1. `docs/教学大纲.md` → 2. `docs/授课计划.md` → 3. `docs/教案/NN-标题.md`、`docs/教材/NN-标题.md`、`docs/章节测试/NN-标题.md`、`docs/上机实验/NN-标题.md` → 4. `src/pages/ppt/NN-标题/index.html` 课件。
  用户让「先出大纲和授课计划」时，阶段 1 定稿前**不要**顺手生成后面几层。
- **`授课计划.md` 的课时清单是唯一来源**：`课时编号` + `标题` 两列拼出课件目录名与所有课时级文件名（表里已有 教案 / 教材 / 章节测试 / 上机实验 / 课件 五列路径）。新增 / 调整一次授课，先改这张表，再动目录与页面；跨层对齐**一律用编号而不是标题**（标题会被改写，编号不会）。
- **命名契约**：目录 / 文件名用 `NN-标题`，编号两位零填充、词间用 `-`、不留空格；建议标题 ≤12 字。
  **禁用字符**（实测）：半角 `:` `*` `?` `"` `<` `>` `|` 在 Windows 直接 `EINVAL` 建不出来；`/` 会变成子目录；`#` 目录名合法但会截断 deck 的 `#/n` 深链与章节 `href`——一并禁用。需要冒号用全角 `：`。
  别用 Git Bash 的 `mkdir` 验证文件名合法性：它对含 `:` 的名字会「假成功」，要以 Node / 资源管理器为准。
- **三处必须同步**（改一处就要改齐，否则导航与书签错位）：目录名 `NN-标题`、页面首行 `<xq-include … title="NN 标题">`、首页卡片链接与卡标题。
- **教案 ↔ 课件**：`docs/教案/NN-标题.md` 的「教学过程」环节顺序就是幻灯片的页序，每个环节对应一个 `<section class="slide" data-title="环节名">`；页内目录（M 键）与 PDF 二级书签直接取 `data-title`，沿用教案措辞即可自动一致。教材 `docs/教材/NN-标题.md` 是课件正文的取材来源，比幻灯片详实。章节测试与课件里的随堂测验是**同题同答案的两份东西**，改一处要改两处。
- **导出 Word**：`npm run doc`（`export-docs.mjs`，零 npm 依赖，只转发 pandoc 参数）——`npm run doc` 列出可导出的文档，`npm run doc -- 03` 按编号 / 路径子串匹配，`npm run doc -- --all` 全导；产物落 `docs/out/`（已 gitignore），有 `docs/templates/word.docx` 时自动作为参考模板。**pandoc 不在本机时脚本会明确报错退出，不影响 `npm run build` / `npm run pdf`，不要为此给工程加依赖**。一次性、少量或要精细排版的 Word 仍可直接在会话里用 docx 能力生成。
- **中文路径与 git**：中文目录 / 文件名对 git 与构建都正常，但 `git status` 默认把非 ASCII 路径显示成八进制转义。**给 AI 读的路径请用 `git -c core.quotepath=false status`**（单命令生效，不依赖谁的机器上有没有配 `core.quotepath`）。
- 目录布局、表格列定义与骨架示例见 `docs/README.md`。
<!-- xq:slides:end -->
<!-- xq:lib:begin -->

## 10. 组件打包（把本仓库同时做成可引入的组件包）
本工程带 `build.config.ts`、`src/ts/index.ts`、`src/scss/component.scss` 三处接线，`npm run build` 打**库产物**到 `dist/`，站点构建改名为 `npm run html`（第 7 节）。参考实现见 `xq-rows`（`xq-mask` / `xq-confirm` 同一套形态）。
- **产物**：`dist/index.mjs` + `index.cjs` + `index.d.ts`（打包器 / TS 工程 import 用）、`dist/js/component.js` + `.min.js`（classic `<script>` 用）、`dist/css/component.css` + `.min.css`。版权头由 `npx xq-banner`（无参只写 `dist/*`，不动 `src/`）在链路末尾补上。
- **对外 API 只从 `src/ts/index.ts` 导出**：组件本体写 `src/ts/*.ts`，`index.ts` 负责 re-export；页面（`src/pages/**`）继续直接引源文件、不走 `dist/`，所以改组件不需要先 build 也能在 dev 里生效。
- **`window.xqComponent` 不是可选的**：esbuild `--bundle` 默认产 IIFE 并**丢弃顶层 export**，`<script>` 用法拿不到模块导出，只能靠这个全局。重命名组件时同步改 `index.ts` 里的全局名与文档。
- **有 DOM 单例的依赖不能被 `inlineDependencies` 内联**（如 `xq-confirm` 的 `#xq-bs-modal`）：这类包留在 `dependencies` 里让 unbuild 外置，宿主与组件共用同一份实例；`inlineDependencies: true` 只会内联 devDependencies 级别的工具。
- **`build.config.ts` 里的 `failOnWarn: false` 不要删**：`clean: true` 每轮先清空 `dist/`，而 `exports` 指向的 `dist/css/*` 要到后面的 `sass` / `min-css` 步骤才存在，unbuild 的「package.json 引用的文件缺失」检查会把它当失败并以退出码 1 中断整条链路。
- **`exports` 一旦存在就禁止深层引用**：`xq-rows/dist/index.mjs` 这类路径会得到 `ERR_PACKAGE_PATH_NOT_EXPORTED`；新增对外文件（例如新的 css）要在 `exports` 里补一条子路径。
- **发布前**：`package.json` 的 `private: true` 要去掉、`version` 要定、`repository` / `homepage` 建议补；npm 不接受中文包名，所以组件包的 `name` 用 ASCII。`files: ["dist"]` 已保证 `src/`、`html/` 不进包，发布前用 `npm pack` 核对文件清单。
<!-- xq:lib:end -->
