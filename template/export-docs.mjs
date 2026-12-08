// 把 docs/ 下的教学文档导出为 Word：零 npm 依赖，只做 pandoc 的参数转发与落盘目录管理。
// 用法:
//   npm run doc                    列出 docs 下可导出的 .md
//   npm run doc -- 教案/01         按路径子串匹配（只写课时编号即可，可多个：-- 01 03）
//   npm run doc -- --all           全部导出
//   npm run doc -- --all 章节测试   只导某一类
//   npm run doc -- --ref x.docx    指定 Word 参考模板（默认自动用 docs/templates/word.docx）
// 中文路径按参数数组交给 pandoc，不需要手写引号；pandoc 不在 PATH 时用 PANDOC_BIN 指定可执行文件全路径。
// 产物落 docs/out/<与 docs 相同的子路径>.docx（docs/out 已 gitignore）。
// 依赖: 本机 pandoc（未安装时本脚本报错退出，不影响 npm run build / pdf）
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'

const argv = process.argv.slice(2)
const ALL = argv.includes('--all')
const refFlag = argv.find((a) => a === '--ref' || a.startsWith('--ref='))
const REF = refFlag
  ? (refFlag.includes('=') ? refFlag.slice(refFlag.indexOf('=') + 1) : argv[argv.indexOf(refFlag) + 1] ?? '')
  : ''
const KEYS = argv.filter((a) => !a.startsWith('-') && a !== REF)

const DOCS = resolve('docs')
const OUT = join(DOCS, 'out')
const PANDOC = process.env.PANDOC_BIN || 'pandoc'
const toPosix = (p) => p.split(sep).join('/')

if (!existsSync(DOCS)) {
  console.error(`✗ 未找到文档目录 ${DOCS}`)
  console.error('  本脚本只在课件模式（--ppt / --slides）生成的工程里有意义。')
  process.exit(1)
}

// 收集可导出的 .md：排除导出产物 out/、参考模板 templates/ 与约定说明 README.md
function collect(dir) {
  let files = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (entry.name === 'out' || entry.name === 'templates' || entry.name.startsWith('.')) continue
      files = files.concat(collect(join(dir, entry.name)))
    } else if (entry.name.endsWith('.md') && entry.name !== 'README.md') {
      files.push(join(dir, entry.name))
    }
  }
  return files.sort()
}

const allDocs = collect(DOCS)
if (!allDocs.length) {
  console.error('✗ docs 下没有可导出的 .md（骨架文件被删空了？）')
  process.exit(1)
}

const rel = (f) => toPosix(relative(DOCS, f))

if (!ALL && !KEYS.length) {
  console.log(`docs 下可导出的教学文档 ${allDocs.length} 份（npm run doc -- <编号或路径片段> 导出）:`)
  for (const f of allDocs) console.log(`  · ${rel(f)}`)
  process.exit(0)
}

let targets = ALL ? allDocs : allDocs.filter((f) => KEYS.some((k) => rel(f).includes(k)))
const missed = ALL ? [] : KEYS.filter((k) => !allDocs.some((f) => rel(f).includes(k)))
if (missed.length) {
  console.error(`✗ 未匹配任何文档: ${missed.join(', ')}\n  可用文档:\n${allDocs.map((f) => `    · ${rel(f)}`).join('\n')}`)
}
if (!targets.length) process.exit(1)
console.log(`匹配 ${targets.length}/${allDocs.length} 份: ${targets.map(rel).join(', ')}`)

// 参考模板决定字号 / 标题样式 / 页眉页脚，没有就用 pandoc 自带样式
let reference = REF ? resolve(REF) : join(DOCS, 'templates', 'word.docx')
if (REF && !existsSync(reference)) {
  console.error(`✗ --ref 指定的参考模板不存在: ${reference}`)
  process.exit(1)
}
if (!existsSync(reference)) reference = ''

const probe = runPandoc(['--version'])
if (probe.status !== 0) {
  console.error(`✗ 未找到可用的 pandoc（尝试执行: ${PANDOC} --version）`)
  console.error('  安装: winget install --id JohnMacFarlane.Pandoc   或   choco install pandoc')
  console.error('  已装但不在 PATH: 设 PANDOC_BIN=<pandoc.exe 全路径> 再运行')
  console.error('  说明: 本脚本不参与构建，不装 pandoc 不影响 npm run build / npm run pdf')
  process.exit(1)
}

// 路径一律交给参数数组，中文与空格都不需要引号；pandoc 若被包成 .cmd / .bat 壳，
// CreateProcess 认不出（EINVAL），改用 cmd.exe 转发、参数仍走数组，不启用 shell 拼接。
function runPandoc(args) {
  const direct = spawnSync(PANDOC, args, { encoding: 'utf8' })
  if (!direct.error) return direct
  if (/\.(cmd|bat)$/i.test(PANDOC)) {
    return spawnSync(process.env.ComSpec || 'cmd.exe', ['/d', '/c', PANDOC, ...args], { encoding: 'utf8' })
  }
  return direct
}

console.log(`导出 ${targets.length} 份文档为 Word${reference ? `（参考模板 ${reference}）` : '（pandoc 默认样式，可放 docs/templates/word.docx 定制）'}:`)
mkdirSync(OUT, { recursive: true })

let ok = 0
const failed = []
for (const file of targets) {
  const out = join(OUT, rel(file).replace(/\.md$/, '.docx'))
  mkdirSync(dirname(out), { recursive: true })
  const args = [file, '-f', 'markdown+east_asian_line_breaks', '-o', out, '--toc', '--toc-depth=2']
  if (reference) args.push('--reference-doc', reference)
  const res = runPandoc(args)
  if (res.status === 0 && existsSync(out) && statSync(out).size > 0) {
    ok++
    console.log(`  ✓ ${rel(file)} → ${toPosix(relative(process.cwd(), out))}`)
  } else {
    failed.push(rel(file))
    console.error(`  ✗ ${rel(file)}: ${(res.stderr || res.error?.message || '').trim().split('\n')[0] || `pandoc 退出码 ${res.status}`}`)
  }
}

console.log(`\n${failed.length || missed.length ? '✗' : '✓'} 已导出 ${ok}/${targets.length} 份 → ${toPosix(relative(process.cwd(), OUT))}/`)
if (failed.length) console.error(`  失败: ${failed.join(', ')}`)
if (missed.length) console.error(`  未匹配的关键词: ${missed.join(', ')}`)
if (failed.length || missed.length) process.exit(1)
