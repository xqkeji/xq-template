// 组件库入口：对外 API 从这里导出，npm run build 产出
//   dist/index.mjs + index.cjs + index.d.ts  —— 打包器 / TS 工程 import 用
//   dist/js/component.js + .min.js           —— classic <script> 直接引入用
const bind = (): void => {
  // 在这里初始化你的组件，例如 document.querySelectorAll('.xq-xxx').forEach(init)
  // 需要等 DOM 时用 xq-util 的 domReady（src/ts/main.ts 里的 ready() 就是它的包装）
}

// esbuild 的 --bundle 默认产 IIFE 并丢弃顶层 export，
// 所以 <script> 用法只能从这个全局拿入口；换成真实组件名时记得同步改这里和文档。
// @ts-expect-error
window.xqComponent = bind

export { bind }
