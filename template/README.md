# {{name}}

基于 **Vite 8 + xq 插件**的 HTML 产品原型工程（由 `xq-template` 生成）。

所有源码统一放在 `src/` 下；`npm run build` 的构建产物输出到 `src` 同级的 `html/` 目录。

## 快速开始

```bash
npm install
npm run dev      # 开发服务器，编辑 src/ 下的 HTML（页面位于 src/pages/...）
npm run build    # 构建所有页面到 html/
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
| `npm run build` | 构建全部 HTML 页面到 `html/` |
| `npm run banner` / `build:full` | 构建并生成版权信息头（xq-banner） |
| `npm run preview` | 预览构建产物 |
<!-- xq:pdf:begin -->
| `npm run pdf` | 按 `vite.config.mjs` 入口注册顺序把所有页面合并导出为 `prototype.pdf` |
<!-- xq:pdf:end -->
<!-- xq:slides:begin -->
| `npm run pdf -- --ppt` | 只导出课件页（含 `.deck`），横版 16:9、每幻灯片一页 → `ppt.pdf`；`--only 03` 只导指定课时（`--slides` 为同义别名） |
<!-- xq:slides:end -->

## 目录结构

```
src/index.html                 # 首页
src/pages/about/index.html     # 关于页
src/pages/contact/index.html   # 联系页（新增页面加子目录即可）
src/partials/header.html       # 公共头部
src/partials/footer.html       # 公共底部
src/ts/main.ts                 # 入口脚本（import bootstrap / bootstrap-icons 的 CSS、xq-util、样式）
src/scss/style.scss            # 站点样式（Bootstrap 变量扩展、主题色）
public/bootstrap/              # 构建期由 bootstrap-classic 插件拷入的 vendor JS（已 gitignore）
<!-- xq:slides:begin -->
src/index.html                 # 课件模式下首页即「课件目录」，卡片链入各课时
src/pages/ppt/<NN-标题>/index.html  # 一次授课一个 HTML 课件（deck，自动注册入口，编号即顺序）
src/partials/ppt/              # 可复用幻灯片版式片段（cover / two-col / quiz / goals / section / compare / timeline / summary / end / code / deck-ui）
src/scss/_ppt.scss             # deck 布局引擎样式（分页 / 过渡 / 打印白名单）
src/ts/deck.ts                 # 翻页引擎（构建期由 deck-classic 插件编译注入，已 gitignore 产物）
docs/README.md                 # 教学文档流水线约定（大纲 → 计划 → 教案 / 教材 → 课件）
docs/outline/                  # syllabus.md 教学大纲、schedule.md 授课计划（课时清单的唯一来源）
docs/plan/NN-标题.md           # 教案：一次授课一份
docs/book/NN-标题.md           # 教材：一次授课一份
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
