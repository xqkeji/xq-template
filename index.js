#!/usr/bin/env node
import { promises as fs } from 'node:fs'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const TEMPLATE_DIR = path.join(__dirname, 'template')

const BINARY_EXTS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.ico', '.webp',
  '.woff', '.woff2', '.ttf', '.eot', '.svg', '.pdf',
])

// 模板目录里若残留本地构建产物 / lockfile（未清理的工作区），不应拷进新生成的工程
const SKIP_TOP_LEVEL = new Set([
  'node_modules', '.git', 'html', 'prototype.pdf', 'package-lock.json',
])
// 构建期由插件生成的 vendor 目录（模板自身 public/ 下用户资源仍会拷贝）
const SKIP_GENERATED = ['public/bootstrap']
// --no-pdf 时整份不拷入的文件
const PDF_ONLY_FILES = ['export-pdf.mjs']

// 模板源文件里用 `# xq:pdf` / `<!-- xq:pdf -->` 标记只有 PDF 工程才该有的行，
// 成对的 begin / end 标记整块；标记行本身在任何模式下都不输出。
// 必须声明在顶层 await copyTemplate(...) 之前，否则 const 尚未初始化。
const PDF_LINE = /\s*(?:<!--\s*xq:pdf|#\s*xq:pdf)(?::(begin|end))?\s*(?:-->)?\s*$/

function applyPdfMarkers(text, drop) {
  const out = []
  let depth = 0
  for (const line of text.split('\n')) {
    const cr = line.endsWith('\r')
    const body = cr ? line.slice(0, -1) : line
    const mark = body.match(PDF_LINE)
    if (mark) {
      if (mark[1] === 'begin') depth++
      else if (mark[1] === 'end') depth = Math.max(0, depth - 1)
      else if (depth === 0) {
        const rest = body.replace(PDF_LINE, '')
        if (!drop && rest.trim() !== '') out.push(rest + (cr ? '\r' : ''))
      }
      continue
    }
    if (drop && depth > 0) continue
    out.push(line)
  }
  return out.join('\n')
}

// playwright / pdf-lib 是 devDependencies 的末尾两项，整行删会留下尾逗号，
// 所以走 JSON 解析再按原 EOL 序列化
function dropPdfJsonKeys(text) {
  const eol = text.includes('\r\n') ? '\r\n' : '\n'
  const pkg = JSON.parse(text)
  delete pkg.scripts?.pdf
  delete pkg.devDependencies?.playwright
  delete pkg.devDependencies?.['pdf-lib']
  return JSON.stringify(pkg, null, 2).split('\n').join(eol) + eol
}

const HELP = `xq-template — 基于 Vite + xq 插件的 HTML 产品原型脚手架

用法:
  npm create xq-template <project-name> [-- <选项>]    (发布后)
  node xq-template/index.js <project-name> [选项]      (本地, 未发布时)

选项:
  --install    脚手架生成后自动执行 npm install
  --no-pdf     不启用 PDF 导出: 不拷 export-pdf.mjs, 去掉 pdf 脚本与 playwright / pdf-lib
  -h, --help   显示本帮助

注意: 经 npm 传选项要加 -- 分隔, 否则 npm 会先把它吃掉:
  npm create xq-template my-prototype -- --no-pdf

示例:
  npm create xq-template my-prototype
  cd my-prototype && npm install && npm run dev

生成的工程包含:
  · vite-plugin-xq-include  HTML 片段复用
  · vite-plugin-xq-multi-input  多页面自动入口
  · xq-banner               构建产物版权信息生成
  · xq-util                 基础工具库
  · bootstrap               最新版 UI 框架
  · export-pdf.mjs          用 Playwright 把所有页面合并导出为一个 PDF（--no-pdf 时不含）
`

function fail(msg) {
  console.error('✗ ' + msg)
  process.exit(1)
}

const args = process.argv.slice(2)
if (!args.length || args.includes('-h') || args.includes('--help')) {
  console.log(HELP)
  process.exit(args.length ? 0 : 1)
}

const FLAGS = new Set(['--install', '--no-pdf'])
const unknown = args.filter((a) => a.startsWith('-') && !FLAGS.has(a))
if (unknown.length) {
  fail(`未知参数: ${unknown.join(' ')}\n` +
    `  可用参数: ${[...FLAGS].join(' / ')}\n` +
    '  经 npm 传选项要加 -- 分隔，例如: npm create xq-template my-prototype -- --no-pdf')
}

const projectName = args.find((a) => !a.startsWith('-')) ?? ''
const doInstall = args.includes('--install')
const skipPdf = args.includes('--no-pdf')
const targetDir = path.resolve(process.cwd(), projectName)

if (!/^[\w.-]+$/.test(projectName)) {
  fail(`项目名不合法: ${projectName || '(未提供)'}（仅允许字母/数字/./-/_）`)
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
if (skipPdf) console.log('· 按 --no-pdf 生成: 不含 export-pdf.mjs、pdf 脚本与 playwright / pdf-lib')

if (doInstall) {
  console.log('\n正在执行 npm install ...')
  const res = spawnSync('npm', ['install'], { cwd: targetDir, stdio: 'inherit', shell: true })
  if (res.status !== 0) fail('npm install 失败，请手动进入目录执行 npm install')
}

const pdfStep = skipPdf ? '' : '\n  npm run pdf          # 合并导出 prototype.pdf（首次需: npx playwright install chromium）'
console.log(`\n下一步:\n  cd ${projectName}\n  npm install          # 若未加 --install\n  npm run dev          # 启动开发服务器\n  npm run build        # 构建 HTML 页面${pdfStep}`)

async function copyTemplate(src, dest, ph) {
  await fs.mkdir(dest, { recursive: true })
  const entries = await fs.readdir(src, { withFileTypes: true })
  for (const e of entries) {
    if (src === TEMPLATE_DIR && SKIP_TOP_LEVEL.has(e.name)) continue
    const s = path.join(src, e.name)
    const rel = path.relative(TEMPLATE_DIR, s).split(path.sep).join('/')
    if (SKIP_GENERATED.includes(rel)) continue
    if (skipPdf && PDF_ONLY_FILES.includes(rel)) continue
    const d = path.join(dest, e.name)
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
  content = applyPdfMarkers(content, skipPdf)
  if (skipPdf && rel === 'package.json') content = dropPdfJsonKeys(content)
  for (const [k, v] of Object.entries(ph)) {
    content = content.split(`{{${k}}}`).join(v)
  }
  await fs.writeFile(dest, content)
}
