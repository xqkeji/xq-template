# {{name}}

基于 **Vite 8 + xq 插件**的 HTML 产品原型工程（由 `xq-template` 生成）。

所有源码统一放在 `src/` 下；`npm run build` 的构建产物输出到 `src` 同级的 `html/` 目录。 <!-- xq:nolib -->
所有源码统一放在 `src/` 下。本工程同时是**组件包**：`npm run build` 打库产物到 `dist/`，站点产物 `html/` 改由 `npm run html` 生成。 <!-- xq:lib -->

## 快速开始

```bash
npm install
npm run dev      # 开发服务器，编辑 src/ 下的 HTML（页面位于 src/pages/...）
npm run build    # 构建所有页面到 html/   # xq:nolib
npm run html     # 构建所有页面到 html/   # xq:lib
npm run build    # 构建组件库到 dist/     # xq:lib
npm run pdf      # 合并 html/ 下所有页面，导出 prototype.pdf  # xq:pdf
```

<!-- xq:pdf:begin -->
> 首次使用 `npm run pdf` 前需安装一次浏览器内核：
> ```bash
> npx playwright install chromium
> ```
<!-- xq:pdf:end -->

## 命令一览

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 启动 Vite 开发服务器 |
| `npm run build` | 构建全部 HTML 页面到 `html/` | <!-- xq:nolib -->
| `npm run html` | 构建全部 HTML 页面到 `html/` | <!-- xq:lib -->
| `npm run build` | 构建组件库到 `dist/`（unbuild → esbuild → uglifyjs → sass → cleancss → xq-banner） | <!-- xq:lib -->
| `npm run convert` / `min-js` / `sass` / `min-css` | 库产物的分步构建，可单独跑 | <!-- xq:lib -->
| `npm run banner` / `build:full` | 构建并生成版权信息头（xq-banner） | <!-- xq:nolib -->
| `npm run banner` | 给 `html/` 产物生成版权信息头（xq-banner） | <!-- xq:lib -->
| `npm run preview` | 预览构建产物 |
<!-- xq:pdf:begin -->
| `npm run pdf` | 按 `vite.config.mjs` 入口注册顺序把所有页面合并导出为 `prototype.pdf` |
<!-- xq:pdf:end -->
<!-- xq:slides:begin -->
| `npm run pdf -- --ppt` | 只导出课件页（含 `.deck`），横版 16:9、每幻灯片一页 → `ppt.pdf`；`--only 03` 只导指定课时（`--slides` 为同义别名） |
| `npm run doc` | 列出 `docs/` 下可导出的教学文档；`npm run doc -- 03` 按编号导出，`--all` 全导 → `docs/out/*.docx`（需本机 pandoc，未装不影响构建） |
<!-- xq:slides:end -->

## 目录结构

```
src/index.html                 # 首页
src/pages/about/index.html     # 关于页
src/pages/contact/index.html   # 联系页（新增页面加子目录即可）
src/partials/header.html       # 公共头部
src/partials/footer.html       # 公共底部
src/ts/main.ts                 # 入口脚本（import bootstrap / bootstrap-icons 的 CSS、xq-util、样式）
src/ts/index.ts                # 组件库入口（对外导出 + window 全局，供 npm run build 打 dist）  # xq:lib
src/scss/component.scss        # 组件自带样式（编译到 dist/css/component.css）  # xq:lib
src/scss/style.scss            # 站点样式（Bootstrap 变量扩展、主题色）
dist/                          # npm run build 的库产物（mjs / cjs / d.ts / js / css）  # xq:lib
build.config.ts                # unbuild 配置（entries: src/ts/index，emitCJS + 声明文件）  # xq:lib
public/bootstrap/              # 构建期由 bootstrap-classic 插件拷入的 vendor JS（已 gitignore）
<!-- xq:slides:begin -->
src/index.html                 # 课件模式下首页即「课件目录」，卡片链入各课时
src/pages/ppt/<NN-标题>/index.html  # 一次授课一个 HTML 课件（deck，自动注册入口，编号即顺序）
src/partials/ppt/              # 可复用幻灯片版式片段（cover / two-col / quiz / goals / section / compare / timeline / summary / end / code / deck-ui）
src/scss/_ppt.scss             # deck 布局引擎样式（分页 / 过渡 / 打印白名单）
src/ts/deck.ts                 # 翻页引擎（构建期由 deck-classic 插件编译注入，已 gitignore 产物）
docs/README.md                 # 教学文档流水线约定（教学大纲 → 授课计划 → 教案 / 教材 / 章节测试 / 上机实验 → 课件）
docs/教学大纲.md                # 课程级一份：定位 / 目标 / 学时学分 / 考核
docs/授课计划.md                # 课程级一份：课时清单的唯一来源（编号是跨层主键）
docs/教案/NN-标题.md            # 一次授课一份：环节顺序 = 幻灯片页序
docs/教材/NN-标题.md            # 一次授课一份：课件正文的取材来源
docs/章节测试/NN-标题.md        # 正式卷：与课件随堂测验同题同答案
docs/上机实验/NN-标题.md        # 环境 / 步骤 / 可复现验收点 / 评分表
export-docs.mjs                # npm run doc：把上面的 .md 导出为 Word（零依赖转发 pandoc，产物落 docs/out/）
# docs/ 只存 .md 源，不进构建产物（Vite root 是 src/）；导出的 Word / PDF 落 docs/out/（已 gitignore）
<!-- xq:slides:end -->
export-pdf.mjs                 # Playwright 合并导出 PDF  # xq:pdf
vite.config.mjs                # xq 插件接线 + Bootstrap JS 注入 + file:// 兼容处理
tsconfig.json                  # TypeScript 配置（src 下为 TS 入口）
```

> 页面内用 `<xq-include file="/partials/header.html">` 复用公共片段：
> 路径以 `/` 开头时相对源码根 `src/`，即 `src/partials/header.html`。

## 新增页面

1. 在 `src/pages/` 下新建子目录与 `index.html`；
2. 在 `vite.config.mjs` 的 `rollupOptions.input` 增加一条入口：
   ```js
   order: resolve(__dirname, 'src/pages/order/index.html'),
   ```
   `vite-plugin-xq-multi-input` 会自动纳入构建；
3. 用 `<xq-include file="/partials/header.html"></xq-include>` 复用公共片段。
<!-- xq:lib:begin -->

## 组件打包

`npm run build` 产出四种可引入形态（约定与坑见 `AGENTS.md` 第 10 节）：

| 产物 | 用法 |
| --- | --- |
| `dist/index.mjs` + `dist/index.d.ts` | 打包器 / TS 工程：`import { bind } from '<包名>'` |
| `dist/index.cjs` | `require('<包名>')` |
| `dist/js/component.js` / `.min.js` | classic `<script>` 直接引入（依赖全局 `bootstrap`），入口挂 `window.xqComponent` |
| `dist/css/component.css` / `.min.css` | `<link>` 或 `import '<包名>/css/component.css'` |

```html
<link rel="stylesheet" href="/vendor/component.min.css">
<script src="/vendor/bootstrap.bundle.min.js"></script>
<script src="/vendor/component.min.js"></script>
<script>xqComponent()</script>
```

组件本体写在 `src/ts/*.ts`，`src/ts/index.ts` 只负责对外导出；演示页照常直接引源文件，
不需要先 `npm run build` 就能看到改动。要发布到 npm 前记得去掉 `package.json` 的
`private: true`、定版本号，并用 `npm pack` 核对文件清单（`files: ["dist"]`）。
<!-- xq:lib:end -->
