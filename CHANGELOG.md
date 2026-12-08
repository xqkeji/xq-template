# 更新日志

本文件遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 格式,
版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [0.2.1] - 2026-12-08

### 修复
- **项目名支持中文等 Unicode 文字**：原校验 `/^[\w.-]+$/` 中 `\w` 仅匹配 ASCII，导致 `PHP程序设计基础教程` 一类项目名被拒。改用 `/^[\p{L}\p{N}._-]+$/u`（`\p{L}` 含中文等文字的字母、`\p{N}` 含数字）并显式挡住 Windows 禁用字符 `\ / : * ? " < > |`；项目名仍用于目录名与 `package.json` 的 `name`，本地工程安装构建不受影响，如需发布 npm 应改用 ASCII 名。内置帮助与 README 同步说明。

## [0.2.0] - 2026-12-06

### 变更
- **课件模式主选项改为 `--ppt`**（`--slides` 保留为同义别名，`npm_config_slides` / `npm_config_ppt` 环境变量识别不变）：生成后工程的课件目录由 `src/pages/slides/` 改为 **`src/pages/ppt/`**，版式片段 `src/partials/ppt/`，样式 `_ppt.scss`，PDF 产物 `ppt.pdf`，构建入口 key 前缀 `ppt-`（`vite.config.mjs` 的 `slidesInputs()` 更名 `pptInputs()`）。引擎名（`deck.ts` / `deck-classic` / `public/deck/` / `.deck` / `.slide` / `--deck-scale`）保持不变。
- **课件粒度契约：一次授课 = 一个课件目录**，目录名 `NN-标题`（两位零填充，排序即授课顺序）。示例课件目录由 `chapter-1` / `chapter-2` 改为 `01-课件骨架与规范` / `02-编写教学内容`，首页卡片链接同步。
- README / `AGENTS.md` 第 8 节 / `RELEASE.md` 的命令行与路径全部改用 `--ppt`；`AGENTS.md` 与 `CLAUDE.md` 保持逐字节相同。

### 新增
- **`docs/` 教学文档骨架**（仅 `--ppt` / `--slides` 模式拷入，`.md` 不进构建产物）：`docs/README.md` 约定说明、`docs/outline/syllabus.md` 教学大纲、`docs/outline/schedule.md` 授课计划（**课时清单的唯一来源**）、`docs/plan/NN-标题.md` 教案、`docs/book/NN-标题.md` 教材。
- `AGENTS.md` 新增 **「## 9. 教学文档流水线」**：大纲 → 计划 → 教案 / 教材 → 课件的单向生成方向、跨层按课时编号对齐、`NN-标题` 命名契约、目录名 / 页面 `<title>` / 首页卡片三处同步、Word 导出不内置（按需 pandoc 或会话内生成，产物落 `docs/out/`）。
- `export-pdf.mjs` 支持 **`--only 01,03`**（或 `--only=01`）按课时子串过滤导出；未匹配时报错并列出可用课件，退出码 1；在非课件模式下传 `--only` 只警告并忽略。
- 版式片段 `cover.html` / `two-col.html` / `quiz.html` 补上 `data-title`（此前页内目录与 PDF 书签只能回退取首个标题，与「每页务必写 `data-title`」的约定不符）。

### 文档
- 命名禁用字符取证（Windows + Node `mkdirSync` 实测）：半角 `:` `*` `?` 直接 `EINVAL`，`/` 会变成子目录，`#` 目录名合法但会截断 deck 的 `#/n` 深链与章节 `href`；Git Bash 的 `mkdir` 对含 `:` 的名字会「假成功」，不可作为验证手段。
- 取证运行：双模式各生成一个临时工程，`npm install && npm run build` 均成功（t-ppt 924 ms / t-plain 849 ms，原型模式 CSS 312.12 kB、课件模式 325.87 kB，差值即 `_ppt.scss`）；`file://` 打开中文课件目录 12 张幻灯片、翻页 / 跨课时「下一章」/ 返回目录 / 页内目录均可用；`npm run pdf -- --ppt` 输出 18 页 / 书签 2 章 18 条，`--only 02` 输出 6 页；`npm run typecheck` 通过。

## [0.1.25] - 2026-12-05

### 新增
- 脚手架启动时打印 `create-xq-template v<版本号>` 横幅,便于确认 `npm create` / npx 缓存实际执行到的版本。

### 文档
- 修正缓存说明:`npm cache clean --force` 不会清理 `~/.npm/_npx`(实测旧条目存活),需手动删除该目录或用显式版本号。

## [0.1.24] - 2026-12-05

### 文档
- 补充 npx 缓存坑说明:`npm create xq-template <name>` 裸写包名可能命中 `~/.npm/_npx` 缓存执行旧版本(表现为 0.1.23 的交互式提问不出现),需显式 `xq-template@<版本号>` 或先 `npm cache clean --force`。

## [0.1.23] - 2026-12-05

### 新增
- **交互式工程类型选择**:npm 12+ 拒绝未知 CLI flag(`EUNKNOWNCONFIG`),`npm create xq-template <name> --slides` 不加 `--` 无法使用。现在交互式终端下不带模式 flag 运行 `npm create xq-template <name>` 会提问选择「产品原型(默认) / 教学课件 deck」,无需任何分隔符;非 TTY(CI)自动跳过提问按原型处理,`XQ_ASK=1/0` 可强制开/关提问。

## [0.1.22] - 2026-12-05

### 变更
- 适配 npm 12 严格 flag 校验:`npm create xq-template <name> --slides/--ppt/--install` 在 npm 12 会直接报 `EUNKNOWNCONFIG`(未知 flag 被 npm 拒绝,脚手架不执行),内置帮助与 README 改为推荐 `npm create xq-template <name> -- --slides`(`--` 分隔透传)或 `npx create-xq-template <name> --slides`(npx 不校验);npm 11 及更早的 `npm_config_*` 环境变量识别逻辑保留不变。

## [0.1.21] - 2026-12-05

### 变更
- 帮助可发现性:`npm create xq-template -h` 会被 npm 自身拦截(打印 npm 的 init 帮助,脚手架不执行,属 npm 行为无法从包侧接管)。内置帮助与 README 补充可用路径:`npx create-xq-template -h`(npx 不拦截 `-h`)、`npm create xq-template -- --help`、不带项目名直接运行。

## [0.1.20] - 2026-12-05

### 新增
- **演讲者备注**:幻灯片加 `data-notes="…"`(换行用 `&#10;`),放映时按 `N` 开关底部备注浮层,翻页自动刷新;打印 / PDF 导出时不呈现。
- **测验计分**:答对 `.quiz-option[data-correct="true"]` 即计分,导航条显示 `✓ 已答对/总题数` 徽标,结果按页面持久化到 `localStorage`(双击徽标重置);无测验页时徽标自动隐藏。
- **沉浸模式**:按 `I` 开启后导航条 / 热区 / 备注闲置 2.5s 自动隐藏(含光标),移动鼠标即恢复;再按 `I` 退出。
- **跨章节导航**:多章节课件时 `deck-classic` 构建期注入 `window.__DECK_CHAPTERS__`(章节标题取页面 `xq-include`/`<title>`),引擎在导航条自动渲染「上一章 / 下一章」按钮,相对路径跳转,`file://` 可用。
- 帮助模态框快捷键表补 `N` / `I` 与章节按钮说明;示例课件 chapter-1 与 quiz 片段补 `data-notes` 演示。

### 文档
- AGENTS.md / CLAUDE.md / README 课件模式章节同步新钩子与快捷键。

## [0.1.19] - 2026-12-05

### 新增
- **页内目录(TOC)**:每页 `<section class="slide" data-title="…">` 由引擎自动生成 offcanvas 目录(当前页高亮、点击跳转),`M` 键 / 目录按钮唤出;`npm run pdf -- --slides` 同步按「章节 `<title>` → 各页 `data-title`」写入两级 PDF 书签。
- **要点逐步显示**:`.fragment` 元素按 `→` 逐条揭示,全部显示后才翻页;TOC / 数字键 / 深链跳入视为全显示;打印时一律呈现。
- **7 套浅色主题预设**(`deck-theme-blue|red|green|ocean|purple|sunset|sakura`,色板取自公开课件素材习惯)+ 原有 `deck-theme-dark`,经 `_slides.scss` 的 `$deck-themes` map 生成,自动传导到 `btn-primary` / 链接 / 徽章 / 进度条;新增 `--deck-*` 令牌与中文字体栈。
- **固定 16:9 舞台**:`<body data-stage="fixed">` 时画布固定 1280×720 按视口缩放(`--deck-scale`),不同分辨率投影 / 屏幕与 PDF 导出所见一致。
- **代码高亮**:新增依赖 `@highlightjs/cdn-assets`,`deck-classic` 插件以 classic script 注入(先于 deck.js),`file://` 下 `<code class="language-xxx">` 自动高亮,依赖缺失时静默降级。
- **交互补充**:触摸滑动翻页、`1-9` 数字键直达、底部导航条「首页 / 末页」按钮。
- **版式片段**:`src/partials/slides/` 新增 goals(学习目标)/ section(小节过渡)/ compare(对比)/ timeline(流程步骤)/ summary(小结作业)/ end(结束)/ code(代码)7 个片段;热区 + 导航条 + 帮助模态框整体抽为 `deck-ui.html` 公共骨架,章节页不再内联重复。

### 变更
- 示例课件:chapter-1 扩为 12 页覆盖全部版式并全量标注 `data-title`;chapter-2 改用 `deck-theme-sunset` 演示浅色主题与 fragment。
- AGENTS.md / CLAUDE.md / README 课件模式章节同步新钩子与快捷键。

## [0.1.18] - 2026-12-05

### 新增
- `CHANGELOG.md`:补全 v0.1.0 ~ v0.1.17 的历史变更记录。
- `RELEASE.md`:发布流程与检查约定(tag 推送即触发 OIDC 发布,打 tag 前须完成版本号 / CHANGELOG / 双模式生成 / `file://` 翻页等自检)。

### 文档
- README 新增「发布与维护」小节,链向 RELEASE.md 与 CHANGELOG.md。

## [0.1.17] - 2026-12-05

### 新增
- **课件(deck)模式**:生成器新增 `--slides` 选项(别名 `--ppt`),生成教学课件工程:
  - 首页即「课件目录」,卡片链入各章节;一个章节目录 = 一个独立 HTML 课件(`src/pages/slides/<章节>/index.html`,内置 chapter-1 / chapter-2 示例);
  - `deck.ts` 翻页引擎(键盘 / 点击热区翻页、进度条、页码、`#/n` 深链、F 全屏、? 帮助、测验反馈),由 `deck-classic` 插件编译为 IIFE 并以 classic script 注入,`file://` 双击产物即可用;
  - `_slides.scss` 布局引擎(分页 / 过渡 / 深色主题 / `@media print` 分页),作为课件模式 CSS 白名单;
  - `src/partials/slides/` 可复用版式片段(cover / two-col / quiz);
  - 章节入口由 `slidesInputs()` 递归扫描自动注册,新增章节零配置;
  - `npm run pdf -- --slides` 横版 16:9 导出全部课件页为 `slides.pdf`(每幻灯片一页)。
- 标记机制泛化:模板内 `xq:<tag>` 注释(pdf / slides / noslides)按生成模式自动裁剪,README / AGENTS.md / CLAUDE.md / .gitignore 同步输出课件模式说明。
- 帮助:`--h` 别名;无项目名时直接打印帮助。

### 变更
- 自定义选项经 npm 传递时无需 `--` 分隔:自动识别 npm 吞入的 `npm_config_slides` / `npm_config_ppt` / `npm_config_install` 等环境变量(`--no-pdf` 仍建议加 `--`)。

## [0.1.16] - 2026-12-01

### 文档
- README 同步 `--no-pdf` 用法、选项表与 npm 传参 `--` 分隔说明。

## [0.1.15] - 2026-12-01

### 新增
- `--no-pdf` 选项:生成不含 PDF 导出的工程(剔除 `export-pdf.mjs`、`pdf` 脚本与 `playwright` / `pdf-lib` 依赖,少装约 36 MB)。
- 生成工程随附双授权文本(AGPL-3.0-only 或 xqkeji 商业授权)。

### 变更
- 脚手架与模板工程统一改为双授权许可。

## [0.1.14] - 2026-11-13

### 变更
- 许可证改为 AGPL-3.0(采用 SPDX 标识符 `AGPL-3.0-only`),更新 LICENSE / NOTICE / package.json 并重新生成产物 banner。

## [0.1.13] - 2026-10-19

### 变更
- 模板 PDF 导出顺序跟随 `vite.config.mjs` 入口注册顺序(未注册页面按路径排在末尾)。

## [0.1.12] - 2026-09-19

### 变更
- Bootstrap JS 改为 classic `<script defer>` 注入(`bootstrap-classic` 插件):`file://` 直接双击构建产物时,下拉 / 模态 / 折叠等 Bootstrap 交互依然可用。

## [0.1.11] - 2026-09-19

### 变更
- Bootstrap / bootstrap-icons 的 CSS 改由 `main.ts` import 经 Vite 打包注入,按 `base: './'` 生成相对路径 `<link>`,兼容 http(s) 与 `file://` 任意嵌套层级。

### 修复
- 生成器跳过模板目录里残留的本地产物(`node_modules` / `html` / `prototype.pdf` / lockfile / `public/bootstrap`)。

## [0.1.10] - 2026-09-19

### 修复
- Windows 下模板 PDF 导出无法启动的问题。

### 其他
- 忽略 `template/package-lock.json`。

## [0.1.9] - 2026-09-19

### 文档
- 补全 README 项目结构树(ts / scss 布局 + AGENTS / CLAUDE / .github)。

## [0.1.8] - 2026-09-19

### 文档
- 修正根 README 项目结构为 `src/` 下 TS / SCSS 布局、产物输出 `html/`。

## [0.1.7] - 2026-09-19

### 文档
- README 更新为 TS / SCSS 布局说明;修正模板 LICENSE(SSPL → Apache-2.0)。

## [0.1.6] - 2026-09-19

### 其他
- CI 升级 `actions/checkout` 与 `actions/setup-node` 到 v5(Node 24 运行时)。

## [0.1.5] - 2026-09-19

### 修复
- 规范 bin 路径(去掉 `./` 前缀,消除 npm 误报警告)。

## [0.1.4] - 2026-09-18

### 变更
- 工程结构完善。

## [0.1.3] - 2026-09-16

### 变更
- 许可证改为 Apache-2.0;新增 NOTICE 归属声明(xqkeji framework)。

## [0.1.2] - 2026-09-16

### 修复
- package.json 补充 repository url(OIDC provenance 需要);`index.js` 置可执行位以保证 bin 入口生效。

## [0.1.1] - 2026-09-16

### 新增
- dev server 自动打开浏览器;`vite-plugin-xq-cp-dep` 升至 ^1.1.2;AGENTS.md AI Bootstrap 生成规范;组件样板间页面。

## [0.1.0] - 2026-09-15

### 新增
- 首个版本:`create-xq-template` 脚手架(Vite 8 + xq 插件体系的 HTML 多页原型工程)与 OIDC Trusted Publishing 发布工作流。

[0.2.1]: https://github.com/xqkeji/xq-template/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/xqkeji/xq-template/compare/v0.1.25...v0.2.0
[0.1.25]: https://github.com/xqkeji/xq-template/compare/v0.1.24...v0.1.25
[0.1.24]: https://github.com/xqkeji/xq-template/compare/v0.1.23...v0.1.24
[0.1.23]: https://github.com/xqkeji/xq-template/compare/v0.1.22...v0.1.23
[0.1.22]: https://github.com/xqkeji/xq-template/compare/v0.1.21...v0.1.22
[0.1.21]: https://github.com/xqkeji/xq-template/compare/v0.1.20...v0.1.21
[0.1.20]: https://github.com/xqkeji/xq-template/compare/v0.1.19...v0.1.20
[0.1.19]: https://github.com/xqkeji/xq-template/compare/v0.1.18...v0.1.19
[0.1.18]: https://github.com/xqkeji/xq-template/compare/v0.1.17...v0.1.18
[0.1.17]: https://github.com/xqkeji/xq-template/compare/v0.1.16...v0.1.17
[0.1.16]: https://github.com/xqkeji/xq-template/compare/v0.1.15...v0.1.16
[0.1.15]: https://github.com/xqkeji/xq-template/compare/v0.1.14...v0.1.15
[0.1.14]: https://github.com/xqkeji/xq-template/compare/v0.1.13...v0.1.14
[0.1.13]: https://github.com/xqkeji/xq-template/compare/v0.1.12...v0.1.13
[0.1.12]: https://github.com/xqkeji/xq-template/compare/v0.1.11...v0.1.12
[0.1.11]: https://github.com/xqkeji/xq-template/compare/v0.1.10...v0.1.11
[0.1.10]: https://github.com/xqkeji/xq-template/compare/v0.1.9...v0.1.10
[0.1.9]: https://github.com/xqkeji/xq-template/compare/v0.1.8...v0.1.9
[0.1.8]: https://github.com/xqkeji/xq-template/compare/v0.1.7...v0.1.8
[0.1.7]: https://github.com/xqkeji/xq-template/compare/v0.1.6...v0.1.7
[0.1.6]: https://github.com/xqkeji/xq-template/compare/v0.1.5...v0.1.6
[0.1.5]: https://github.com/xqkeji/xq-template/compare/v0.1.4...v0.1.5
[0.1.4]: https://github.com/xqkeji/xq-template/compare/v0.1.3...v0.1.4
[0.1.3]: https://github.com/xqkeji/xq-template/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/xqkeji/xq-template/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/xqkeji/xq-template/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/xqkeji/xq-template/releases/tag/v0.1.0
