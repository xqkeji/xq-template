#!/usr/bin/env node
import { promises as fs } from 'node:fs'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { createInterface } from 'node:readline/promises'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const TEMPLATE_DIR = path.join(__dirname, 'template')

const BINARY_EXTS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.ico', '.webp',
  '.woff', '.woff2', '.ttf', '.eot', '.svg', '.pdf',
])

// 模板目录里若残留本地构建产物 / lockfile（未清理的工作区），不应拷进新生成的工程
// .npmignore 是发包时的排除清单（npm 不把它打进 tarball，但本地跑脚手架时文件是在的）
const SKIP_TOP_LEVEL = new Set([
  'node_modules', '.git', '.npmignore', 'html', 'prototype.pdf', 'ppt.pdf', 'package-lock.json',
])
// 构建期由插件生成的 vendor 目录 / 导出产物目录（模板 public/ 下用户资源仍会拷贝）
const SKIP_GENERATED = ['public/bootstrap', 'public/deck', 'docs/out']
// --no-pdf 时整份不拷入的文件
const PDF_ONLY_FILES = ['export-pdf.mjs']
// 未加 --lib 时整份不拷入的组件库接线（库入口 + 库样式 + unbuild 配置）
const LIB_ONLY_FILES = ['build.config.ts', 'src/ts/index.ts', 'src/scss/component.scss']
// npm 发包会剥掉 .gitignore，模板里只能以 _gitignore 存名，落地时改回真名
const RENAME_ON_COPY = new Map([['_gitignore', '.gitignore']])
// 未加 --ppt / --slides 时整份不拷入的课件（deck）文件 / 目录、教学文档源与文档导出脚本
const SLIDES_ONLY_PATHS = [
  'src/ts/deck.ts',
  'src/scss/_ppt.scss',
  'src/pages/ppt',
  'src/partials/ppt',
  'docs',
  'export-docs.mjs',
]
const isUnder = (rel, dir) => rel === dir || rel.startsWith(dir + '/')

// 模板源文件里用 `xq:<tag>` 注释标记（pdf / slides ...）按模式裁剪的内容：
// `xq:pdf:begin` / `xq:pdf:end` 成对块，`<!-- xq:pdf -->` 单行；
// 标记行本身在任何模式下都不输出。被裁剪的 tag 见 dropTags。
// 必须声明在顶层 await copyTemplate(...) 之前，否则 const 尚未初始化。
const MARKER = /\s*(?:<!--\s*xq:([a-z][a-z-]*)|(?:#|\/\/)\s*xq:([a-z][a-z-]*))(?::(begin|end))?\s*(?:-->)?\s*$/

function applyMarkers(text, dropTags) {
  const out = []
  const depth = Object.create(null)
  for (const line of text.split('\n')) {
    const cr = line.endsWith('\r')
    const body = cr ? line.slice(0, -1) : line
    const mark = body.match(MARKER)
    if (mark) {
      const tag = mark[1] || mark[2]
      if (mark[3] === 'begin') depth[tag] = (depth[tag] || 0) + 1
      else if (mark[3] === 'end') depth[tag] = Math.max(0, (depth[tag] || 0) - 1)
      else if (!depth[tag]) {
        const rest = body.replace(MARKER, '')
        if (!dropTags.has(tag) && rest.trim() !== '') out.push(rest + (cr ? '\r' : ''))
      }
      continue
    }
    let dropped = false
    for (const tag of Object.keys(depth)) {
      if (depth[tag] > 0 && dropTags.has(tag)) { dropped = true; break }
    }
    if (dropped) continue
    out.push(line)
  }
  return out.join('\n')
}

// playwright / pdf-lib 是 devDependencies 的末尾两项，整行删会留下尾逗号，
// 所以走 JSON 解析再按原 EOL 序列化
function dropJsonKeys(text, { scripts = [], devDependencies = [] }) {
  const eol = text.includes('\r\n') ? '\r\n' : '\n'
  const pkg = JSON.parse(text)
  for (const key of scripts) delete pkg.scripts?.[key]
  for (const key of devDependencies) delete pkg.devDependencies?.[key]
  return JSON.stringify(pkg, null, 2).split('\n').join(eol) + eol
}

// --lib 时把 package.json 改成组件库发布形态（与 xq-mask / xq-confirm / xq-rows 一致）：
// 站点构建让位给 html，build 变成库链路，并补 files / main / module / types / exports 与四个构建工具。
// 同样走 JSON 往返，不逐行插字符串：脚本值里带 && 与引号，行级替换会破坏缩进和逗号。
function applyLibJson(text) {
  const eol = text.includes('\r\n') ? '\r\n' : '\n'
  const pkg = JSON.parse(text)
  const scripts = pkg.scripts || {}
  const siteBuild = scripts.build || 'vite build'
  delete scripts['build:full']
  scripts.html = siteBuild
  // build 让位给库链路后，PDF 导出依赖的 html/ 不再由它产出，所以自己先构建站点，
  // 否则 npm run pdf 会撞上 export-pdf.mjs 里「未找到构建产物目录」的分支。
  if (scripts.pdf) scripts.pdf = 'npm run html && node export-pdf.mjs'
  scripts.build = 'npx unbuild && npm run convert && npm run min-js && npm run sass && npm run min-css && npx xq-banner'
  scripts.convert = 'esbuild ./src/ts/index.ts --outfile=./dist/js/component.js --bundle'
  scripts['min-js'] = 'uglifyjs ./dist/js/component.js -m -o ./dist/js/component.min.js'
  scripts.sass = 'sass ./src/scss/component.scss ./dist/css/component.css'
  scripts['min-css'] = 'cleancss -o ./dist/css/component.min.css ./dist/css/component.css'
  pkg.scripts = scripts
  const devDependencies = pkg.devDependencies || {}
  Object.assign(devDependencies, {
    unbuild: '^1.1.1',
    esbuild: '^0.27.0',
    'uglify-js': '^3.17.4',
    'clean-css-cli': '^5.6.2',
  })
  pkg.devDependencies = devDependencies
  pkg.files = ['dist']
  pkg.main = './dist/index.mjs'
  pkg.module = './dist/index.mjs'
  pkg.types = './dist/index.d.ts'
  pkg.exports = {
    '.': {
      types: './dist/index.d.ts',
      import: './dist/index.mjs',
      require: './dist/index.cjs',
    },
    './css/component.css': './dist/css/component.css',
    './css/component.min.css': './dist/css/component.min.css',
  }
  return JSON.stringify(pkg, null, 2).split('\n').join(eol) + eol
}

const HELP = `xq-template — 基于 Vite + xq 插件的 HTML 产品原型脚手架

用法:
  npm create xq-template <project-name> [-- <选项>]    (发布后)
  node xq-template/index.js <project-name> [选项]      (本地, 未发布时)

选项:
  --install       脚手架生成后自动执行 npm install
  --no-pdf        不启用 PDF 导出: 不拷 export-pdf.mjs, 去掉 pdf 脚本与 playwright / pdf-lib
  --pdf           直接启用 PDF 导出, 不再提问（与 --no-pdf 同时给出时按 --no-pdf 处理）
  --ppt, --slides 启用课件(deck)模式: 拷入 src/pages/ppt 示例课件、deck 引擎、_ppt.scss、
                  版式片段, 与 docs 教学文档骨架（教学大纲 / 授课计划 / 教案 / 教材 /
                  章节测试 / 上机实验）和 npm run doc 的 Word 导出脚本
  --lib           启用组件打包: 拷入 build.config.ts / src/ts/index.ts / src/scss/component.scss,
                  npm run build 产出 dist/（index.mjs + index.cjs + index.d.ts + js/component.js
                  + .min.js + css/component.css + .min.css），站点构建改名为 npm run html，
                  并加 unbuild / esbuild / uglify-js / clean-css-cli 四个 devDependencies
  --no-lib        不启用组件打包（默认，纯原型站）；与 --lib 同时给出时按 --no-lib 处理
  -h, --h, --help 显示本帮助

帮助提示: npm create xq-template -h / --help 会被 npm 自身拦截(打印 npm 的 init 帮助,
  脚手架不会被执行), 这是 npm 的行为, 包侧无法接管。想看脚手架帮助, 用以下任一方式:
    npm create xq-template                    # 不带项目名, 直接打印本帮助
    npm create xq-template -- --help          # 加 -- 分隔把 --help 透传给脚手架
    npx create-xq-template -h                 # npx 不拦截 -h, 直达脚手架
    node xq-template/index.js --help          # 本地直连脚本

npm 传选项的方式: npm 12 起会把未知 flag 直接拒绝（EUNKNOWNCONFIG，脚手架不会执行），
  因此 npm create 方式必须加 -- 分隔透传:
    npm create xq-template my-course -- --ppt
    npm create xq-template my-course -- --ppt --install
    npm create xq-template my-rows -- --lib --install
  npm 11 及更早可不加 --（会被吞成 npm_config_* 环境变量，脚手架已自动识别）。
  也可用不校验未知 flag 的 npx: npx create-xq-template my-course --ppt
  最省事: 不带任何 flag 直接 npm create xq-template my-course，
  交互式终端会依次提问「产品原型 / 教学课件 deck」「是否启用 PDF 导出」
  （回车=带 PDF）和「是否启用组件打包」（回车=不带）；选课件时不再问组件打包。
  任一提问都可由对应 flag 跳过: --ppt / --slides 定工程类型, --pdf / --no-pdf 定 PDF,
  --lib / --no-lib 定组件打包。
  非交互式终端(如 CI、管道)不提问, 按默认: 产品原型 + 带 PDF + 不带组件打包。

注意: npm create / npx 会把包缓存在 ~/.npm/_npx, 裸写包名可能执行旧版本
  （表现为没有新功能, 如不提问）。npm cache clean --force 不会清 _npx,
  需手动删除该目录。确认最新版用: npm create xq-template@<版本号> demo

项目名: 允许字母/数字/./-/_ 及中文等 Unicode 文字（如 PHP程序设计基础教程），
  不含 \\ / : * ? " < > |；中文名会写进 package.json 的 name，本地工程正常安装构建，
  若日后要发布到 npm 需改成 ASCII 名。
  要发布组件库（--lib）的工程建议直接用 ASCII 名：npm 不接受中文包名。
  库产物文件名与项目名无关，固定为 dist/js/component.js 与 dist/css/component.css。

示例:
  npm create xq-template my-prototype
  npm create xq-template my-course -- --ppt
  npm create xq-template my-course -- --ppt --install
  npm create xq-template my-rows -- --lib --install   # 可发布的组件包 + 原型演示站
  npx create-xq-template my-course --ppt             # npx 无需 -- 分隔
  cd my-prototype && npm install && npm run dev

生成的工程包含:
  · vite-plugin-xq-include  HTML 片段复用
  · vite-plugin-xq-multi-input  多页面自动入口
  · xq-banner               构建产物版权信息生成
  · xq-util                 基础工具库
  · bootstrap               最新版 UI 框架
  · export-pdf.mjs          用 Playwright 把所有页面合并导出为一个 PDF（--no-pdf 时不含）
  · deck 课件模式           单页幻灯片 + classic script 翻页引擎（--ppt / --slides 时含，见 AGENTS.md 第 8、9 节）
  · docs 教学文档骨架       教学大纲 / 授课计划 / 教案 / 教材 / 章节测试 / 上机实验的 md 底稿（同上，不进构建产物）
  · export-docs.mjs         npm run doc 把教学文档导出为 Word（同上，需本机 pandoc，不装不影响构建）
  · 组件打包(--lib)         build.config.ts + src/ts/index.ts + src/scss/component.scss，npm run build
                            产出 dist/ 的 mjs / cjs / d.ts / IIFE js / css，供其他工程 import（见 AGENTS.md 第 10 节）
`

function fail(msg) {
  console.error('✗ ' + msg)
  process.exit(1)
}

const args = process.argv.slice(2)

// 版本横幅：npm create / npx 会把包缓存在 ~/.npm/_npx（npm cache clean 不会清它），
// 裸包名可能执行旧版本。打印实际运行的版本号，方便一眼定位。
try {
  const pkg = JSON.parse(await fs.readFile(path.join(__dirname, 'package.json'), 'utf8'))
  console.log(`create-xq-template v${pkg.version}`)
} catch { /* 独立运行时忽略 */ }

// npm 会把自定义 flag（如 --slides）吞成 npm_config_<name> 环境变量而非透传到 argv，
// 因此这里同时检查 argv 与这些环境变量，使 `npm create xq-template x --slides` 无需 -- 分隔。
const envOn = (name) => {
  const v = process.env['npm_config_' + name]
  return v !== undefined && v !== '' && v !== 'false' && v !== '0'
}

// 帮助：无项目名，或 -h / --help / --h（含 npm 吞成环境变量、或经 -- 分隔透传两种形式）。
// 注意：`npm create xq-template --help` 会被 npm 自身拦截打印 npm 的帮助，
// 拿不到本脚手架帮助；请用 `npm create xq-template`（不带项目名）或 `... -- --help`。
const wantsHelp = !args.length ||
  args.includes('-h') || args.includes('--help') || args.includes('--h') ||
  envOn('help') || envOn('h')
if (wantsHelp) {
  console.log(HELP)
  process.exit(args.length ? 0 : 1)
}

const FLAGS = new Set(['--install', '--no-pdf', '--pdf', '--slides', '--ppt', '--lib', '--no-lib', '--h'])
const unknown = args.filter((a) => a.startsWith('-') && !FLAGS.has(a))
if (unknown.length) {
  fail(`未知参数: ${unknown.join(' ')}\n` +
    `  可用参数: ${[...FLAGS].join(' / ')}\n` +
    '  经 npm 传选项可加 -- 分隔，也可依赖 npm_config_* 环境变量自动识别')
}

const projectName = args.find((a) => !a.startsWith('-')) ?? ''
const doInstall = args.includes('--install') || envOn('install')
let skipPdf = args.includes('--no-pdf') || envOn('no_pdf') || envOn('no-pdf')
const wantsPdf = args.includes('--pdf') || envOn('pdf')
let withSlides = args.includes('--slides') || args.includes('--ppt') || envOn('slides') || envOn('ppt')
// 组件打包默认关闭（多数原型没有对外导出），--lib 打开；--lib 与 --no-lib 同时给出时按关闭处理（少装依赖）。
let withLib = (args.includes('--lib') || envOn('lib')) &&
  !(args.includes('--no-lib') || envOn('no_lib') || envOn('no-lib'))
const noLibArg = args.includes('--no-lib') || envOn('no_lib') || envOn('no-lib')

// npm 12+ 会把未知 CLI flag 直接拒绝（EUNKNOWNCONFIG），`npm create xq-template demo --slides`
// 不加 -- 分隔在 npm 层就报错，脚手架根本不会执行；而位置参数不受影响。
// 因此：交互式终端下未显式指定模式时提问，让 `npm create xq-template demo`（不带任何 flag）
// 也能进课件模式，并决定是否带 PDF 导出。
// XQ_ASK=1 可强制提问（无 TTY 的测试场景），XQ_ASK=0 强制跳过提问按默认处理。
const askOn =
  (process.env.XQ_ASK === '1' || (process.stdin.isTTY && process.stdout.isTTY)) &&
  process.env.XQ_ASK !== '0'
// 提问自己维护行队列，不用 rl.question：question 只能接住「正在 emit 的那一行」，
// 而管道里 printf '1\n2\n3\n' 的多行会在同一个同步循环里全部 emit，第二问之后的答案直接丢失
// （表现为只认第一问）。队列把答案按问序一一对应上；输入流结束（管道 EOF / Ctrl+D）后
// 拿不到答案即按该问的默认处理，避免顶层 await 挂死（退出码 13、工程完全不生成）。
let rl = null
const bufferedLines = []
const waitingAsk = []
let stdinEnded = false
const ask = async (prompt) => {
  process.stdout.write(prompt)
  rl ??= createInterface({ input: process.stdin, output: process.stdout })
  if (!rl.listenerCount('line')) {
    rl.on('line', (line) => {
      const settle = waitingAsk.shift()
      settle ? settle(line) : bufferedLines.push(line)
    })
    rl.on('close', () => {
      stdinEnded = true
      while (waitingAsk.length) waitingAsk.shift()('')
    })
  }
  if (bufferedLines.length) return bufferedLines.shift().trim()
  if (stdinEnded) return ''
  return (await new Promise((settle) => waitingAsk.push(settle))).trim()
}

if (!withSlides && askOn) {
  const ans = await ask(
    '选择工程类型:\n' +
      '  1) 产品原型（默认）\n' +
      '  2) 教学课件 deck（同 --ppt / --slides）\n' +
      '请输入 1 / 2: '
  )
  withSlides = ans === '2' || /^(deck|ppt|slides)$/i.test(ans)
}

// 两个 flag 都没给才提问；同时给了 --pdf 与 --no-pdf 时按 --no-pdf 处理（少装依赖是更安全的一侧）。
if (!skipPdf && !wantsPdf && askOn) {
  const ans = await ask(
    '是否启用 PDF 导出?\n' +
      '  1) 带 PDF 导出（默认，装 playwright / pdf-lib）\n' +
      '  2) 不带（同 --no-pdf，少装约 36 MB 依赖）\n' +
      '请输入 1 / 2 [回车=1]: '
  )
  skipPdf = ans === '2' || /^(no|n|false)$/i.test(ans)
}
// 课件工程没有对外导出需求，不占这一问；显式给了 --lib / --no-lib 也不再提问。
if (!withLib && !noLibArg && !withSlides && askOn) {
  const ans = await ask(
    '是否启用组件打包?\n' +
      '  1) 不带（默认，纯原型站，npm run build 出 html/）\n' +
      '  2) 带（同 --lib，npm run build 出 dist/ 库产物，站点构建改名为 npm run html）\n' +
      '请输入 1 / 2 [回车=1]: '
  )
  withLib = ans === '2' || /^(yes|y|lib)$/i.test(ans)
}
rl?.close()

// 标记裁剪集合：未启用的模式对应的 xq:<tag> 块 / 行整块删除；
// noslides = 仅原型模式输出的内容（如首页原型介绍），--slides 时被裁掉
// lib / nolib = 仅组件模式 / 仅非组件模式输出的文档行（--lib 决定站点构建叫 build 还是 html）
const dropTags = new Set()
if (skipPdf) dropTags.add('pdf')
if (!withSlides) dropTags.add('slides')
if (withSlides) dropTags.add('noslides')
if (!withLib) dropTags.add('lib')
if (withLib) dropTags.add('nolib')
const targetDir = path.resolve(process.cwd(), projectName)

// 项目名同时用作目录名与 package.json 的 name：
// - 目录名在 Windows 下允许中文等 Unicode 文字，但禁用 \ / : * ? " < > |
// - \p{L}\p{N} 覆盖中文等文字的字母/数字，本地课件工程不发布 npm，中文 name 不影响 install / build
if (/[\\/:*?"<>|]/.test(projectName) || !/^[\p{L}\p{N}._-]+$/u.test(projectName)) {
  fail(`项目名不合法: ${projectName || '(未提供)'}（仅允许字母/数字/./-/_ 及中文等文字，不含 \\ / : * ? " < > |）`)
}

if (existsSync(targetDir) && (await fs.readdir(targetDir)).length > 0) {
  fail(`目标目录已存在且非空: ${targetDir}`)
}

const placeholders = {
  name: projectName,
  year: String(new Date().getFullYear()),
}

await copyTemplate(TEMPLATE_DIR, targetDir, placeholders)
console.log(`✓ 已创建项目: ${projectName}`)
if (skipPdf) console.log('· 未启用 PDF 导出: 不含 export-pdf.mjs、pdf 脚本与 playwright / pdf-lib（--no-pdf 或提问选 2）')
if (withSlides) console.log('· 已启用课件(deck)模式: 含课件页 src/pages/ppt/、deck 引擎、版式片段与 docs 教学文档骨架（见 AGENTS.md 第 8、9 节）')
if (withLib) console.log('· 已启用组件打包: npm run build 产出 dist/（库入口 src/ts/index.ts、库样式 src/scss/component.scss），站点构建改名为 npm run html（见 AGENTS.md 第 10 节）')

if (doInstall) {
  console.log('\n正在执行 npm install ...')
  const res = spawnSync('npm', ['install'], { cwd: targetDir, stdio: 'inherit', shell: true })
  if (res.status !== 0) fail('npm install 失败，请手动进入目录执行 npm install')
}

const pdfStep = skipPdf ? '' : '\n  npm run pdf          # 合并导出 prototype.pdf（首次需: npx playwright install chromium）'
const slidesStep = withSlides && !skipPdf ? '\n  npm run pdf -- --ppt        # 课件页横版 16:9 导出 ppt.pdf（--only 03 只导指定课时）' : ''
const docStep = withSlides ? '\n  npm run doc -- --all        # docs 教学文档导出 Word 到 docs/out/（需本机 pandoc，未装不影响构建）' : ''
// --lib 时 build 已经是库链路，站点构建改叫 html
const siteStep = withLib
  ? '\n  npm run html         # 构建 HTML 页面到 html/\n  npm run build        # 构建组件库到 dist/（mjs / cjs / d.ts / js / css）'
  : '\n  npm run build        # 构建 HTML 页面'
console.log(`\n下一步:\n  cd ${projectName}\n  npm install          # 若未加 --install\n  npm run dev          # 启动开发服务器${siteStep}${pdfStep}${slidesStep}${docStep}`)

async function copyTemplate(src, dest, ph) {
  await fs.mkdir(dest, { recursive: true })
  const entries = await fs.readdir(src, { withFileTypes: true })
  for (const e of entries) {
    if (src === TEMPLATE_DIR && SKIP_TOP_LEVEL.has(e.name)) continue
    const s = path.join(src, e.name)
    const rel = path.relative(TEMPLATE_DIR, s).split(path.sep).join('/')
    if (SKIP_GENERATED.includes(rel)) continue
    if (skipPdf && PDF_ONLY_FILES.includes(rel)) continue
    if (!withLib && LIB_ONLY_FILES.includes(rel)) continue
    if (!withSlides && SLIDES_ONLY_PATHS.some((p) => isUnder(rel, p))) continue
    const d = path.join(dest, RENAME_ON_COPY.get(e.name) ?? e.name)
    if (e.isDirectory()) {
      await copyTemplate(s, d, ph)
    } else {
      await copyFileWithReplace(s, d, ph, rel)
    }
  }
}

async function copyFileWithReplace(src, dest, ph, rel) {
  if (BINARY_EXTS.has(path.extname(src).toLowerCase())) {
    await fs.copyFile(src, dest)
    return
  }
  let content = await fs.readFile(src, 'utf8')
  content = applyMarkers(content, dropTags)
  if (rel === 'package.json') {
    if (skipPdf) content = dropJsonKeys(content, { scripts: ['pdf'], devDependencies: ['playwright', 'pdf-lib'] })
    if (!withSlides) content = dropJsonKeys(content, { scripts: ['doc'] })
    if (withLib) content = applyLibJson(content)
  }
  for (const [k, v] of Object.entries(ph)) {
    content = content.split(`{{${k}}}`).join(v)
  }
  await fs.writeFile(dest, content)
}
