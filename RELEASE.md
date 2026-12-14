# 发布流程与检查约定

本仓库通过 GitHub Actions(`.github/workflows/npm-publish.yml`)发布:**推送 `v*` tag 即触发**
`npm publish`(OIDC Trusted Publishing,无需本地令牌)。因此 **打 tag 前必须完成以下检查**,
tag 一旦推送即发布,不可撤回(只能发新版本覆盖)。

## 发布前检查清单

1. **版本号一致**
   - `package.json` 的 `version` 已按语义化版本递增;
   - 计划打的 tag 必须是 `v<version>`(如 `0.1.17` → `v0.1.17`),两者不一致视为流程错误,禁止发布。

2. **CHANGELOG.md 已补条目**(Keep a Changelog 格式)
   - 顶部新增 `## [<version>] - <日期>`,按 新增 / 变更 / 修复 / 文档 / 其他 分类;
   - 底部补 `[<version>]: https://github.com/xqkeji/xq-template/compare/v<上一版>...v<version>` 链接;
   - 纯文档提交(如仅改 README / CHANGELOG)不占版本号、不打 tag。

3. **语法与功能自检**(在仓库根执行)
   ```bash
   node --check index.js                                  # 语法
   node index.js --help                                   # 帮助正常输出
   node index.js t-plain && node index.js t-ppt --ppt        # 两种模式各生成一个临时工程
   ```
   - **提问路径**(无 TTY 时用 `XQ_ASK=1` 强制提问,管道输入作答):
     `XQ_ASK=1 printf '2\n2\n'` → deck 工程且**不含** `export-pdf.mjs` / `scripts.pdf` / `playwright` / `pdf-lib`;
     `XQ_ASK=1 printf '2\n\n'` → deck 工程且带 PDF(回车=默认带);
     `XQ_ASK=1 printf '2\n' | node index.js x --no-pdf` → **只问工程类型**,不再问 PDF;
     `XQ_ASK=0 node index.js x` 与非 TTY 管道 → **完全不提问**,按默认(原型 + 带 PDF),且不得因 readline 悬挂而卡住。
   - `t-plain`:**不得**含 `src/ts/deck.ts`、`src/scss/_ppt.scss`、`src/pages/ppt/`、`src/partials/ppt/`、`docs/`、`export-docs.mjs`;
     `package.json` 的 `scripts` **不得含** `doc`;
     `README.md` / `AGENTS.md` / `.gitignore` / `src/scss/style.scss` 中**不得残留** `xq:slides` / `xq:noslides` / `xq:pdf` 标记或课件章节内容;
   - `t-ppt`:上述 deck 文件与 `docs/`（README + `教学大纲.md` + `授课计划.md` + `教案/` + `教材/` + `章节测试/` + `上机实验/`）齐全,`export-docs.mjs` 与 `scripts.doc` 存在,`AGENTS.md` 含「## 8. 课件模式」与「## 9. 教学文档流水线」,`template/AGENTS.md` 与 `template/CLAUDE.md` 逐字节相同;
   - 两个临时工程分别 `npm install && npm run build` 均应成功;
   - `t-ppt` 还需验证 `file://`:构建后双击 `html/pages/ppt/01-课件骨架与规范/index.html`,
     翻页 / 进度 / 深链 / 测验 / 跨课时「下一章」/ 返回目录可用、无控制台错误(可用 Playwright 脚本自动验证);
     并跑 `npm run pdf -- --ppt`（全课时，书签「N 章 / M 条」）与 `npm run pdf -- --ppt --only 02`（只 1 个课件）；`--slides` 作为别名同样可用;
   - `npm run doc` 三条路径都要过：无参数时列出 docs 下 6 份课时级文档（不含 `README.md` 与 `docs/out/`）、
     `npm run doc -- 01` 只命中编号 01 的文件、`npm run doc -- 99` 报错并列出可用文档且退出码 1；
     本机无 pandoc 时必须打印安装提示并退出码 1（**不得**让 `npm run build` / `npm run pdf` 受影响），
     装了 pandoc 的机器再抽查一份 `.docx` 是否真生成、中文路径有没有乱码（可用 `PANDOC_BIN` 指向全路径）;
   - 验证完毕删除临时工程,不得把 `html/`、`*.pdf`、`docs/out/`、`package-lock.json` 等产物提交进模板目录。

4. **工作区干净**
   - `git status` 无未提交的应发布改动,无构建产物混入(`template/html`、`template/prototype.pdf`、`template/ppt.pdf`、`template/public/bootstrap`、`template/public/deck` 均不应被提交)。

## 发布步骤

```bash
git add -A && git commit -m "chore: release <version>"   # 或功能提交已含版本号
git tag v<version>
git push origin main && git push origin v<version>        # 推 tag 即触发 CI 发布
```

> 网络中断时 commit / tag 可先在本地就绪,恢复后仅需重推;推送结果以
> `git rev-list --left-right --count origin/main...main` 为 `0 0` 且 tag 已上传为准。

## 发布后确认

```bash
npm view create-xq-template dist-tags --json    # latest 应为新版本号
```

CI 约需 1~2 分钟;若 versions 已含新版本但 `latest` 未动,多为 registry CDN 缓存滞后,稍后复查。
若发布失败,到仓库 Actions 页面查看 `Publish to npm` 工作流日志(常见问题:Trusted Publishing
配置、tag 与 package.json 版本不一致)。
