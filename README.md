# create-xq-template

基于 **Vite 8** + xq 插件体系的 **HTML 产品原型**脚手架。一条命令生成一个自带多页面、片段复用、版权信息生成、并可一键导出 PDF 的原型工程（不需要 PDF 导出可加 `--no-pdf`）。加 `--slides`（别名 `--ppt`）则生成**教学课件（deck）**工程：首页为课件目录，每个章节是一个全屏 HTML 课件，支持键盘/触摸翻页、页内目录（M 键）、要点逐步显示、演讲者备注（N 键）、测验计分（localStorage 持久化）、沉浸模式（I 键）、跨章节上一章/下一章、8 套配色主题、代码高亮、深链、固定 16:9 舞台，以及带书签的横版 PDF 导出。

## 包含的依赖

| 包 | 作用 |
| --- | --- |
| `vite-plugin-xq-cp-dep` | 把 `dependencies` 全部复制到 `public/` |
| `vite-plugin-xq-include` | HTML 片段复用（`<xq-include file="...">`） |
| `vite-plugin-xq-multi-input` | 自动扫描页面目录、配置多 HTML 入口 |
| `xq-banner` | 构建产物自动生成版权信息头 |
| `xq-util` | 前端基础工具库 |
| `bootstrap` | 最新版 UI 框架 |
| `playwright` + `pdf-lib` | 把所有页面合并导出为一个 PDF（`--no-pdf` 时不装，少约 36 MB 依赖） |

## 使用方式

### 发布到 npm 之后
```bash
npm create xq-template my-prototype                 # 产品原型工程
npm create xq-template my-prototype -- --no-pdf     # 不要 PDF 导出
npm create xq-template my-course -- --slides        # 教学课件（deck）工程
npm create xq-template my-course -- --ppt --install # --ppt 是 --slides 的别名，顺带自动装依赖
```

> **关于 `--` 分隔**：`--slides` / `--ppt` / `--install` 是脚手架自定义选项。**npm 12 起会把未知 flag 直接拒绝**（`EUNKNOWNCONFIG: Unknown cli flag`，脚手架不会被执行），因此 `npm create` 方式**必须加 `--` 分隔**透传。npm 11 及更早可不加（npm 会吞成 `npm_config_*` 环境变量，脚手架已自动识别）。也可用不校验未知 flag 的 `npx create-xq-template my-course --slides`。最省事的写法是不带任何 flag 的 `npm create xq-template my-course`——交互式终端会提问选择「产品原型 / 教学课件 deck」。`--no-pdf` 在 npm 11 也建议加 `--`（npm 对 `--no-*` 取反的处理不同）。

### 本地（未发布时）
```bash
# 在 npm 工作区根目录执行
node xq-template/index.js my-prototype
node xq-template/index.js my-prototype --no-pdf
node xq-template/index.js my-course --slides          # 或 --ppt
node xq-template/index.js my-course --ppt --install   # 本地直连脚本，选项直接写即可
```

> `npm create ./xq-template` 这类本地路径写法在 npm 12 已不被支持（`EUNSUPPORTED: Unrecognized initializer`），本地调试请直连脚本。

> **npx 缓存坑**：`npm create` / `npx` 会把包缓存到 `~/.npm/_npx`，裸写包名可能执行**旧版本**（表现为新功能不出现，如终端不提问；脚手架启动时会打印实际运行版本可自查）。注意 **`npm cache clean --force` 不会清 `_npx`**，需手动删除该目录（PowerShell：`Remove-Item $env:LOCALAPPDATA\npm-cache\_npx -Recurse -Force`）；或直接用 `npm create xq-template@<版本号> demo` 显式指定版本。

### 选项

| 选项 | 作用 |
| --- | --- |
| `--install` | 生成后自动执行 `npm install` |
| `--no-pdf` | 不启用 PDF 导出：不拷 `export-pdf.mjs`，去掉 `pdf` 脚本与 `playwright` / `pdf-lib`，同时不生成 README / AGENTS.md / 首页里与 PDF 相关的说明 |
| `--slides`, `--ppt` | 启用课件（deck）模式：拷入课件目录页、`src/pages/slides/<章节>/` 示例课件、`deck.ts` 翻页引擎（页内目录 / fragment 逐步显示 / 演讲者备注 / 测验计分 / 沉浸模式 / 跨章节导航 / 触摸 / 数字键 / 固定舞台）、`_slides.scss` 布局与 8 套主题、`src/partials/slides/` 版式片段（含 deck-ui 公共骨架），highlight.js 代码高亮与带书签的 `--slides` PDF 导出，并在 README / AGENTS.md 补充课件说明、首页改为课件目录 |
| `-h`, `--h`, `--help` | 显示用法与选项 |

> **查看脚手架帮助**：`npm create xq-template -h` / `--help` 会被 **npm 自身拦截**（打印的是 npm 的 `init` 帮助，脚手架不会执行，属 npm 行为无法从包侧接管）。要看脚手架帮助请用 `npm create xq-template`（不带项目名）、`npm create xq-template -- --help`（`--` 分隔透传）或 `npx create-xq-template -h`（npx 不拦截 `-h`）；本地直连脚本用 `node xq-template/index.js --help`。

### 生成后（产品原型）
```bash
cd my-prototype
npm install
npm run dev        # 启动开发服务器，编辑 src/ 与 pages/ 下的 HTML
npm run build      # 构建所有 HTML 页面到 html/
npm run pdf        # 合并 html/ 下所有页面导出为 prototype.pdf
```

### 生成后（课件 `--slides` / `--ppt`）
```bash
cd my-course
npm install
npm run dev        # 首页即课件目录，点卡片进入各章节全屏 deck
npm run build      # 构建所有页面（含各章节课件）到 html/
npm run pdf -- --slides   # 只导出课件页，横版 16:9、每幻灯片一页 → slides.pdf
```

> 课件模式下双击 `html/index.html` 即可离线浏览目录并进入各章节；章节课件在 `html/pages/slides/<章节>/index.html`，`file://` 下翻页 / 测验 / 返回均可用。新增章节：建 `src/pages/slides/<新章节>/index.html`（照抄示例骨架）并在首页加一张卡片，入口与翻页引擎会自动接管。

> 首次使用 `npm run pdf` 前需安装一次浏览器内核：
> ```bash
> npx playwright install chromium
> ```
>
> 用 `--no-pdf` 生成的工程没有 `npm run pdf`，也不需要装浏览器内核。

## 项目结构（生成后）

```
my-prototype/
├─ src/                          # 源码根（Vite root = 'src'）
│  ├─ index.html                 # 首页（课件模式下为课件目录页）
│  ├─ pages/
│  │  ├─ about/index.html        # 关于页
│  │  ├─ components/index.html   # 组件样板间（Bootstrap 组件范例）
│  │  ├─ contact/index.html      # 联系页（新增页面加子目录即可）
│  │  └─ slides/                 # 【--slides】各章节目录 = 一个 HTML 课件（chapter-1 / chapter-2 ...）
│  ├─ partials/
│  │  ├─ header.html             # 公共头部（导航）
│  │  ├─ footer.html             # 公共底部
│  │  └─ slides/                 # 【--slides】可复用幻灯片版式片段（cover / two-col / quiz）
│  ├─ ts/
│  │  ├─ main.ts                 # 入口脚本（TypeScript：引入 bootstrap / xq-util）
│  │  └─ deck.ts                 # 【--slides】翻页引擎（classic script 注入，file:// 可用）
│  ├─ scss/
│  │  ├─ style.scss              # 样式（Sass / SCSS）
│  │  └─ _slides.scss            # 【--slides】deck 布局引擎（分页 / 过渡 / 打印白名单）
│  └─ vite-env.d.ts             # Vite 类型声明
├─ .github/
│  └─ copilot-instructions.md   # AI 助手（GitHub Copilot）开发约定
├─ AGENTS.md                     # AI 助手（Agent / Claude）开发约定
├─ CLAUDE.md                     # AI 助手（Claude Code）开发约定
├─ LICENSE                       # 双授权文本（AGPL-3.0-only 或 xqkeji 商业授权）
├─ tsconfig.json                 # TypeScript 配置
├─ export-pdf.mjs                # Playwright 合并导出 PDF（--no-pdf 时不生成）
├─ vite.config.mjs               # 三个 xq 插件接线（--slides 时含 deck-classic 注入与章节入口扫描）
└─ package.json
```

> 标注 **【--slides】** 的文件仅在课件模式（`--slides` / `--ppt`）生成；产品原型工程不含这些文件，`vite.config.mjs` 中的课件相关逻辑会自动失效。

## 新增一个页面

1. 在 `src/pages/` 下新建子目录，例如 `src/pages/order/index.html`；
2. 在 `vite.config.mjs` 的 `rollupOptions.input` 增加一条入口：
   ```js
   order: resolve(__dirname, 'src/pages/order/index.html'),
   ```
   `vite-plugin-xq-multi-input` 会自动把它纳入构建；
3. 页面内用 `<xq-include file="/partials/header.html"></xq-include>` 复用公共片段。

## 新增一个课件章节（`--slides` / `--ppt` 工程）

1. 在 `src/pages/slides/` 下新建章节目录，例如 `src/pages/slides/chapter-3/index.html`（照抄 `chapter-2` 骨架，`docClass="deck deck-theme-dark"`，正文用 `<section class="slide">` 逐页写）；
2. **无需改 `vite.config.mjs`**——`slidesInputs()` 会递归扫描该目录自动注册入口，`deck-classic` 插件自动注入翻页引擎；
3. 在首页 `src/index.html` 的课件目录里加一张卡片，链接用**相对路径** `pages/slides/chapter-3/index.html`（保证 `file://` 双击也能跳）。

## 发布与维护

- **发布流程与检查约定**见 [RELEASE.md](file:///f:/docker/code/npm/xq-template/RELEASE.md)：推送 `v*` tag 即经 GitHub Actions（OIDC Trusted Publishing）触发 `npm publish`，**打 tag 前须按清单完成版本号 / CHANGELOG / 语法与双模式生成 / `file://` 翻页等自检**。
- **历史变更**见 [CHANGELOG.md](file:///f:/docker/code/npm/xq-template/CHANGELOG.md)（Keep a Changelog 格式，每次发版顶部补一条）。
