import { defineBuildConfig } from 'unbuild'

export default defineBuildConfig({
  entries: ['src/ts/index'],
  externals: ['vite'],
  clean: true,
  declaration: true,
  // exports 里的 dist/css/*.* 由 npm run sass / min-css 在 unbuild 之后生成，
  // 而 clean: true 每轮先清空 dist，故 unbuild 的「文件缺失」检查不能当失败。
  failOnWarn: false,
  rollup: {
    emitCJS: true,
    inlineDependencies: true
  }
})
