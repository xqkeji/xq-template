// =====================================================================
// Deck 翻页导航引擎（课件模式）
// 本文件由 vite.config.mjs 的 deck-classic 插件编译为 IIFE，输出到
// public/deck/deck.js，再以 classic <script defer> 注入课件页。
// 之所以不走 main.ts（type="module"）：file:// 下 module 脚本会被按
// CORS 拦截不执行，而课件的翻页逻辑必须保证双击产物即可用。
// 因此本文件硬性约束：
//   · 不得包含 import / export（会被原样转译，无模块系统）
//   · 不得依赖 ESM 包；Bootstrap JS 已由 bootstrap.bundle 挂到 window.bootstrap
// =====================================================================
(() => {
  const slides = Array.from(document.querySelectorAll<HTMLElement>('.deck .slide'));
  if (slides.length === 0) return;

  const fill = document.querySelector<HTMLElement>('.deck-bar .progress-bar');
  const counter = document.querySelector<HTMLElement>('.deck-counter');
  let current = -1;

  const clamp = (n: number): number => Math.max(0, Math.min(slides.length - 1, n));

  // 深链定位：#/3 表示第 3 页
  const parseHash = (): number => {
    const m = /^#\/(\d+)$/.exec(location.hash);
    return m ? clamp(Number(m[1]) - 1) : 0;
  };

  const go = (n: number, syncHash: boolean = true): void => {
    const next = clamp(n);
    slides.forEach((s, i) => {
      s.classList.toggle('active', i === next);
      s.classList.toggle('before', i < next);
    });
    current = next;
    if (fill) fill.style.width = `${((next + 1) / slides.length) * 100}%`;
    if (counter) counter.textContent = `${next + 1} / ${slides.length}`;
    if (syncHash) history.replaceState(null, '', '#/' + (next + 1));
  };

  const nextSlide = (): void => go(current + 1);
  const prevSlide = (): void => go(current - 1);

  const toggleFullscreen = (): void => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  };

  // 帮助模态框：bootstrap 以 classic bundle 提供，挂在 window 上
  const showHelp = (): void => {
    const el = document.getElementById('deckHelp');
    const bs = (window as unknown as {
      bootstrap?: { Modal: { getOrCreateInstance(el: Element): { show(): void } } };
    }).bootstrap;
    if (el && bs) bs.Modal.getOrCreateInstance(el).show();
  };

  // 键盘：← → / PgUp PgDn / 空格翻页，Home End 跳首尾，F 全屏，? 帮助
  document.addEventListener('keydown', (e: KeyboardEvent) => {
    const t = e.target as HTMLElement | null;
    if (t && t.closest('input, textarea, select, [contenteditable]')) return;
    switch (e.key) {
      case 'ArrowRight':
      case 'PageDown':
      case ' ':
        nextSlide();
        e.preventDefault();
        break;
      case 'ArrowLeft':
      case 'PageUp':
        prevSlide();
        e.preventDefault();
        break;
      case 'Home':
        go(0);
        e.preventDefault();
        break;
      case 'End':
        go(slides.length - 1);
        e.preventDefault();
        break;
      case 'f':
      case 'F':
        toggleFullscreen();
        break;
      case '?':
        showHelp();
        break;
    }
  });

  // 左右点击热区
  document.querySelector('.deck-zone-left')?.addEventListener('click', prevSlide);
  document.querySelector('.deck-zone-right')?.addEventListener('click', nextSlide);

  // 底部导航条按钮（data-deck="prev|next|help|full"）
  document.querySelectorAll<HTMLElement>('[data-deck]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = btn.getAttribute('data-deck');
      if (act === 'prev') prevSlide();
      else if (act === 'next') nextSlide();
      else if (act === 'help') showHelp();
      else if (act === 'full') toggleFullscreen();
    });
  });

  // 测验选项：按钮带 data-correct="true|false"，反馈复用 Bootstrap alert
  document.querySelectorAll<HTMLElement>('.quiz-option').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slide = btn.closest('.slide');
      const feedback = slide?.querySelector<HTMLElement>('.quiz-feedback');
      if (!feedback) return;
      const ok = btn.getAttribute('data-correct') === 'true';
      feedback.classList.remove('d-none', 'alert-success', 'alert-danger');
      feedback.classList.add(ok ? 'alert-success' : 'alert-danger');
      feedback.textContent = ok ? '✓ 回答正确！' : '✗ 不对，再试一次';
    });
  });

  window.addEventListener('hashchange', () => go(parseHash(), false));
  go(parseHash(), false);
})();
