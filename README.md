# create-xq-template

基于 **Vite 8** + xq 插件体系的 **HTML 产品原型**脚手架。一条命令生成一个自带多页面、片段复用、版权信息生成、并可一键导出 PDF 的原型工程（不需要 PDF 导出可加 `--no-pdf`）。加 `--lib` 还能把工程同时做成**可引入的组件包**：`npm run build` 打库产物到 `dist/`（`mjs` / `cjs` / `d.ts` / 浏览器 `js` / `css`），站点构建改名为 `npm run html`。加 `--ppt`（别名 `--slides`）则生成**教学课件（deck）**工程：首页为课件目录，**一次授课对应一个全屏 HTML 课件**（`src/pages/ppt/NN-标题/`），并附 `docs/` 教学文档底稿约定（教学大纲 / 授课计划 / 教案 / 教材 / 章节测试 / 上机实验，中文目录、`.md` 不进构建产物，`npm run doc` 可导出 Word）。课件支持键盘/触摸翻页、页内目录（M 键）、要点逐步显示、演讲者备注（N 键）、测验计分（localStorage 持久化）、沉浸模式（I 键）、跨课时上一章/下一章、8 套配色主题、代码高亮、深链、固定 16:9 舞台，以及带书签的横版 PDF 导出。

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
| `unbuild` / `esbuild` / `uglify-js` / `clean-css-cli` | 仅 `--lib` 时装：把 `src/ts` 打成 `dist/index.mjs` + `.cjs` + `.d.ts` + `js/component(.min).js`，把 `src/scss` 编成 `css/component(.min).css` |

## 使用方式

> **项目名**：允许字母/数字/./-/_ 及中文等 Unicode 文字（例如 `PHP程序设计基础教程`），不含 `\ / : * ? " < > |`。中文名会写进生成工程的 `package.json` 的 `name` 与课件/文档标题，本地安装与构建不受影响；若日后要把生成工程发布到 npm，需把 `name` 改成 ASCII。

### 发布到 npm 之后
```bash
npm create xq-template my-prototype                 # 产品原型工程
npm create xq-template my-prototype -- --no-pdf     # 不要 PDF 导出
npm create xq-template my-course -- --ppt           # 教学课件（deck）工程
npm create xq-template my-course -- --ppt --install # --slides 是 --ppt 的别名，顺带自动装依赖
npm create xq-template my-rows -- --lib --install   # 原型站同时做成可引入的组件包
```

> **关于 `--` 分隔**：`--ppt`（别名 `--slides`）、`--lib`、`--install` 是脚手架自定义选项。**npm 12 起会把未知 flag 直接拒绝**（`EUNKNOWNCONFIG: Unknown cli flag`，脚手架不会被执行），因此 `npm create` 方式**必须加 `--` 分隔**透传。npm 11 及更早可不加（npm 会吞成 `npm_config_*` 环境变量，脚手架已自动识别）。也可用不校验未知 flag 的 `npx create-xq-template my-course --ppt`。最省事的写法是不带任何 flag 的 `npm create xq-template my-course`——交互式终端会提问（见下）。`--no-pdf` 在 npm 11 也建议加 `--`（npm 对 `--no-*` 取反的处理不同）。

### 交互式提问

不带对应 flag 时，脚手架在**交互式终端**（stdin 与 stdout 都是 TTY）会依次提问：

1. **选择工程类型**：`1)` 产品原型（默认） / `2)` 教学课件 deck —— 等价于 `--ppt` / `--slides`
2. **是否启用 PDF 导出**：`1)` 带（默认，回车即此） / `2)` 不带 —— 等价于 `--no-pdf`
3. **是否启用组件打包**：`1)` 不带（默认，回车即此） / `2)` 带 —— 等价于 `--lib`

已经用 flag 指定的那一问不会重复提问（给了 `--ppt` 只问 PDF 和组件打包，给了 `--no-pdf` 只问工程类型和组件打包，都给全了就不问）。**选了课件 deck 时不问第 3 题**（课件工程没有对外导出需求），所以课件模式最多两问。非交互式终端（CI、管道、重定向）不提问，直接按默认：产品原型 + 带 PDF + 不带组件打包。测试需要强制提问/跳过时可用环境变量 `XQ_ASK=1` / `XQ_ASK=0`（管道按问序逐行喂答案，回车走默认）。

### 本地（未发布时）
```bash
# 在 npm 工作区根目录执行
node xq-template/index.js my-prototype
node xq-template/index.js my-prototype --no-pdf
node xq-template/index.js my-course --ppt            # 或 --slides（别名）
node xq-template/index.js my-course --ppt --install   # 本地直连脚本，选项直接写即可
node xq-template/index.js my-rows --lib               # 组件打包模式
```

> `npm create ./xq-template` 这类本地路径写法在 npm 12 已不被支持（`EUNSUPPORTED: Unrecognized initializer`），本地调试请直连脚本。

> **npx 缓存坑**：`npm create` / `npx` 会把包缓存到 `~/.npm/_npx`，裸写包名可能执行**旧版本**（表现为新功能不出现，如终端不提问；脚手架启动时会打印实际运行版本可自查）。注意 **`npm cache clean --force` 不会清 `_npx`**，需手动删除该目录（PowerShell：`Remove-Item $env:LOCALAPPDATA\npm-cache\_npx -Recurse -Force`）；或直接用 `npm create xq-template@<版本号> demo` 显式指定版本。

### 选项

| 选项 | 作用 |
| --- | --- |
| `--install` | 生成后自动执行 `npm install` |
| `--no-pdf` | 不启用 PDF 导出：不拷 `export-pdf.mjs`，去掉 `pdf` 脚本与 `playwright` / `pdf-lib`，同时不生成 README / AGENTS.md / 首页里与 PDF 相关的说明 |
| `--pdf` | 直接启用 PDF 导出，跳过提问（与 `--no-pdf` 同时给出时按 `--no-pdf` 处理，少装依赖是更安全的一侧） |
| `--ppt`, `--slides` | 启用课件（deck）模式：拷入课件目录页、`src/pages/ppt/NN-标题/` 示例课件、`deck.ts` 翻页引擎（页内目录 / fragment 逐步显示 / 演讲者备注 / 测验计分 / 沉浸模式 / 跨课时导航 / 触摸 / 数字键 / 固定舞台）、`_ppt.scss` 布局与 8 套主题、`src/partials/ppt/` 版式片段（含 deck-ui 公共骨架）、`docs/` 教学文档骨架（教学大纲 / 授课计划 / 教案 / 教材 / 章节测试 / 上机实验，`.md` 不进构建产物）与 `npm run doc` 的 Word 导出脚本，highlight.js 代码高亮与带书签的 `npm run pdf -- --ppt` 导出，并在 README / AGENTS.md 第 8、9 节补充课件与文档流水线说明、首页改为课件目录 |
| `--lib` | 启用**组件打包**：额外生成 `build.config.ts`、`src/ts/index.ts`（库入口）、`src/scss/component.scss`，`package.json` 补 `files: ["dist"]` / `main` / `module` / `types` / `exports` 与 `unbuild` / `esbuild` / `uglify-js` / `clean-css-cli` 四个开发依赖；站点构建让位改名 `npm run html`，`npm run build` 变成打库产物到 `dist/`（`index.mjs` / `index.cjs` / `index.d.ts` / `js/component(.min).js` / `css/component(.min).css`）；带 PDF 时 `npm run pdf` 自动先跑 `npm run html`；README / AGENTS.md 第 10 节补组件打包说明。**课件模式不问也不受影响** |
| `--no-lib` | 显式关闭组件打包（纯原型站，默认如此），跳过该问；与 `--lib` 同时给出时按 `--no-lib` 处理（少装依赖是更安全的一侧） |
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

### 生成后（课件 `--ppt` / `--slides`）
```bash
cd my-course
npm install
npm run dev        # 首页即课件目录，点卡片进入各课时全屏 deck
npm run build      # 构建所有页面（含各课时课件）到 html/
npm run pdf -- --ppt         # 只导出课件页，横版 16:9、每幻灯片一页 → ppt.pdf
npm run pdf -- --ppt --only 03   # 只导第 3 次课的课件
npm run doc -- --all         # 把 docs/ 教学文档导出 Word 到 docs/out/（需本机 pandoc）
```

> 课件模式下双击 `html/index.html` 即可离线浏览目录并进入各课时；课件在 `html/pages/ppt/NN-标题/index.html`，`file://` 下翻页 / 测验 / 跨课时 / 返回均可用。
>
> 新增一次授课：先在 `docs/授课计划.md` 的课时清单加一行，再建 `src/pages/ppt/NN-标题/index.html`（照抄示例骨架，首行 `title="NN 标题"` 与目录名同步）并在首页加一张卡片——入口与翻页引擎自动接管，不需要改任何配置。教案 / 教材 / 章节测试 / 上机实验按同编号写进 `docs/` 同名中文目录，详见 `AGENTS.md` 第 9 节。

> 首次使用 `npm run pdf` 前需安装一次浏览器内核：
> ```bash
> npx playwright install chromium
> ```
>
> 用 `--no-pdf` 生成的工程没有 `npm run pdf`，也不需要装浏览器内核。

### 生成后（组件打包 `--lib`）
```bash
cd my-rows
npm install
npm run dev        # 开发服务器照旧，改 src/ts/*.ts 刷新即生效
npm run html       # 构建 HTML 页面到 html/（原型演示站产物）
npm run build      # 构建组件库到 dist/（mjs / cjs / d.ts / js / css）
npm run pdf        # 带 PDF 时已自动先跑 npm run html，再合并导出
```

> 无打包器的页面这样引（`dist/js/component.min.js` 依赖全局 `bootstrap`，入口挂 `window.xqComponent`）：
> ```html
> <link rel="stylesheet" href="/vendor/component.min.css">
> <script src="/vendor/bootstrap.bundle.min.js"></script>
> <script src="/vendor/component.min.js"></script>
> <script>xqComponent()</script>
> ```
> TS / 打包器工程用 `import { bind } from '<包名>'`，CSS 走 exports 子路径 `<包名>/css/component.css`。
> 组件写在哪、为什么必须有 `window` 全局、依赖为什么不能内联，见生成工程的 `AGENTS.md` 第 10 节 / README「组件打包」章节。
> 库产物文件名固定为 `dist/js/component.js`、`dist/css/component.css`，与项目名（含中文名）无关；真要发到 npm 记得去掉 `package.json` 的 `private: true`。

## 项目结构（生成后）

```
my-prototype/
├─ src/                          # 源码根（Vite root = 'src'）
│  ├─ index.html                 # 首页（课件模式下为课件目录页）
│  ├─ pages/
│  │  ├─ about/index.html        # 关于页
│  │  ├─ components/index.html   # 组件样板间（Bootstrap 组件范例）
│  │  ├─ contact/index.html      # 联系页（新增页面加子目录即可）
│  │  └─ ppt/                    # 【--ppt】一次授课一个 HTML 课件（01-标题 / 02-标题 ...）
│  ├─ partials/
│  │  ├─ header.html             # 公共头部（导航）
│  │  ├─ footer.html             # 公共底部
│  │  └─ ppt/                    # 【--ppt】可复用幻灯片版式片段（cover / two-col / quiz）
│  ├─ ts/
│  │  ├─ index.ts                # 【--lib】组件库入口（对外 API 导出 + window 全局）
│  │  ├─ main.ts                 # 入口脚本（TypeScript：引入 bootstrap / xq-util）
│  │  └─ deck.ts                 # 【--ppt】翻页引擎（classic script 注入，file:// 可用）
│  ├─ scss/
│  │  ├─ component.scss          # 【--lib】组件样式（npm run sass → dist/css/component.css）
│  │  ├─ style.scss              # 样式（Sass / SCSS）
│  │  └─ _ppt.scss                 # 【--ppt】deck 布局引擎（分页 / 过渡 / 打印白名单）
│  └─ vite-env.d.ts             # Vite 类型声明
├─ docs/                        # 【--ppt】教学文档源（.md，不进构建产物）
│  ├─ README.md                 # 流水线顺序与命名契约
│  ├─ 教学大纲.md                # 课程级一份
│  ├─ 授课计划.md                # 课程级一份（课时清单的唯一来源，编号是跨层主键）
│  ├─ 教案/NN-标题.md            # 一次授课一份
│  ├─ 教材/NN-标题.md            # 一次授课一份
│  ├─ 章节测试/NN-标题.md        # 正式卷（与随堂测验同题）
│  └─ 上机实验/NN-标题.md        # 环境 / 步骤 / 验收点 / 评分表
├─ .github/
│  └─ copilot-instructions.md   # AI 助手（GitHub Copilot）开发约定
├─ AGENTS.md                     # AI 助手（Agent / Claude）开发约定
├─ CLAUDE.md                     # AI 助手（Claude Code）开发约定
├─ LICENSE                       # 双授权文本（AGPL-3.0-only 或 xqkeji 商业授权）
├─ tsconfig.json                 # TypeScript 配置
├─ build.config.ts               # 【--lib】unbuild 配置（entries: src/ts/index，emitCJS + 声明文件）
├─ export-pdf.mjs                # Playwright 合并导出 PDF（--no-pdf 时不生成）
├─ export-docs.mjs               # 【--ppt】npm run doc：教学文档导出 Word（零依赖转发 pandoc）
├─ vite.config.mjs               # 三个 xq 插件接线（--ppt 时含 deck-classic 注入与课时入口扫描）
└─ package.json
```

> 标注 **【--ppt】** 的文件仅在课件模式（`--ppt` / 别名 `--slides`）生成；标注 **【--lib】** 的文件仅在组件打包模式（`--lib`）生成。产品原型工程不含这些文件，`vite.config.mjs` 中的课件相关逻辑会自动失效。

## 新增一个页面

1. 在 `src/pages/` 下新建子目录，例如 `src/pages/order/index.html`；
2. 在 `vite.config.mjs` 的 `rollupOptions.input` 增加一条入口：
   ```js
   order: resolve(__dirname, 'src/pages/order/index.html'),
   ```
   `vite-plugin-xq-multi-input` 会自动把它纳入构建；
3. 页面内用 `<xq-include file="/partials/header.html"></xq-include>` 复用公共片段。

## 新增一次授课的课件（`--ppt` / 别名 `--slides` 工程）

1. 先在 `docs/授课计划.md` 的课时清单加一行（编号 / 标题 / 周次 / 学时 / 内容 / 作业 + 四类文档与课件的路径），编号是后续所有文件的主键；
2. 在 `src/pages/ppt/` 下新建课件目录，例如 `src/pages/ppt/03-微分中值定理/index.html`（照抄 `02-编写教学内容` 骨架，`docClass="deck deck-theme-dark"`，正文用 `<section class="slide" data-title="…">` 逐页写），首行 include 的 `title="03 微分中值定理"` 要与目录名一致——跨课时按钮与 PDF 一级书签取的是它；
   目录名**禁用**半角 `:` `*` `?` `"` `<` `>` `|`（Windows 建不出来）、`/`（会变成子目录）、`#`（会截断深链与 `href`）；
3. **无需改 `vite.config.mjs`**——`pptInputs()` 会递归扫描该目录自动注册入口，`deck-classic` 插件自动注入翻页引擎；
4. 在首页 `src/index.html` 的课件目录里加一张卡片，链接用**相对路径** `pages/ppt/03-微分中值定理/index.html`（保证 `file://` 双击也能跳）；
5. 教案 / 教材 / 章节测试 / 上机实验按同编号写 `docs/教案/03-微分中值定理.md` 等同名中文目录，教案「教学过程」的环节顺序即幻灯片页序；
6. 要交 Word 就 `npm run doc -- 03`（全量 `--all`），产物落 `docs/out/`（已 gitignore，不进构建）。

## 发布与维护

- **发布流程与检查约定**见 [RELEASE.md](file:///f:/docker/code/npm/xq-template/RELEASE.md)：推送 `v*` tag 即经 GitHub Actions（OIDC Trusted Publishing）触发 `npm publish`，**打 tag 前须按清单完成版本号 / CHANGELOG / 语法与双模式生成 / `file://` 翻页等自检**。
- **历史变更**见 [CHANGELOG.md](file:///f:/docker/code/npm/xq-template/CHANGELOG.md)（Keep a Changelog 格式，每次发版顶部补一条）。
