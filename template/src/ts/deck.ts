// =====================================================================
// Deck 翻页导航引擎（课件模式）
// 本文件由 vite.config.mjs 的 deck-classic 插件编译为 IIFE，输出到
// public/deck/deck.js，再以 classic <script defer> 注入课件页。
// 之所以不走 main.ts（type="module"）：file:// 下 module 脚本会被按
// CORS 拦截不执行，而课件的翻页逻辑必须保证双击产物即可用。
// 因此本文件硬性约束：
//   · 不得包含 import / export（会被原样转译，无模块系统）
//   · 不得依赖 ESM 包；Bootstrap JS 已由 bootstrap.bundle 挂到 window.bootstrap
// 功能：翻页（键盘 / 热区 / 按钮 / 触摸滑动）、进度条、页码、#/n 深链、
//   页内目录（data-title 自动生成，M 键）、fragment 逐步显示、数字键跳页、
//   全屏、帮助模态框、测验反馈、固定 16:9 舞台（body[data-stage="fixed"]）、
//   代码高亮（window.hljs 存在时）。
// =====================================================================
(() => {
  const slides = Array.from(document.querySelectorAll<HTMLElement>('.deck .slide'));
  if (slides.length === 0) return;

  const fill = document.querySelector<HTMLElement>('.deck-bar .progress-bar');
  const counter = document.querySelector<HTMLElement>('.deck-counter');
  let current = -1;

  interface BsInstance { show(): void; hide(): void; toggle(): void }
  interface BsApi {
    Modal?: { getOrCreateInstance(el: Element): BsInstance };
    Offcanvas?: { getOrCreateInstance(el: Element): BsInstance };
  }
  const bs = (): BsApi | undefined =>
    (window as unknown as { bootstrap?: BsApi }).bootstrap;

  const clamp = (n: number): number => Math.max(0, Math.min(slides.length - 1, n));

  // 深链定位：#/3 表示第 3 页
  const parseHash = (): number => {
    const m = /^#\/(\d+)$/.exec(location.hash);
    return m ? clamp(Number(m[1]) - 1) : 0;
  };

  // ------------------------------------------------------------ fragments
  // .fragment 元素在页面激活后默认隐藏，按「下一页」逐条显示，全部显示后再翻页。
  const fragmentsOf = (i: number): HTMLElement[] =>
    Array.from(slides[i]?.querySelectorAll<HTMLElement>('.fragment') ?? []);

  const setFragments = (i: number, on: boolean): void =>
    fragmentsOf(i).forEach((f) => f.classList.toggle('on', on));

  // ------------------------------------------------------------ 页内目录
  const slideTitle = (s: HTMLElement, i: number): string =>
    s.getAttribute('data-title')?.trim() ||
    s.querySelector('h1,h2,h3')?.textContent?.trim() ||
    `第 ${i + 1} 页`;

  const tocItems: HTMLButtonElement[] = [];

  const buildToc = (): void => {
    const el = document.createElement('div');
    el.id = 'deckToc';
    el.className = 'offcanvas offcanvas-end deck-toc';
    el.tabIndex = -1;
    el.innerHTML =
      '<div class="offcanvas-header">' +
      '<h5 class="offcanvas-title"><i class="bi bi-list-ul me-2"></i>课件目录</h5>' +
      '<button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="关闭"></button>' +
      '</div>' +
      '<div class="offcanvas-body p-0"><div class="list-group list-group-flush"></div></div>';
    document.body.appendChild(el);
    const list = el.querySelector('.list-group');
    if (!list) return;
    slides.forEach((s, i) => {
      const a = document.createElement('button');
      a.type = 'button';
      a.className =
        'list-group-item list-group-item-action d-flex justify-content-between align-items-center';
      const t = document.createElement('span');
      t.className = 'text-truncate me-2';
      t.textContent = slideTitle(s, i);
      const b = document.createElement('span');
      b.className = 'badge text-bg-secondary rounded-pill';
      b.textContent = String(i + 1);
      a.append(t, b);
      a.addEventListener('click', () => {
        go(i);
        bs()?.Offcanvas?.getOrCreateInstance(el).hide();
      });
      list.appendChild(a);
      tocItems.push(a);
    });
  };

  const toggleToc = (): void => {
    const el = document.getElementById('deckToc');
    if (el) bs()?.Offcanvas?.getOrCreateInstance(el).toggle();
  };

  // ---------------------------------------------------------------- 翻页
  // showAllFrags=false 用于顺序前进：新页 fragments 保持隐藏，等待逐条揭示。
  const go = (n: number, syncHash: boolean = true, showAllFrags: boolean = true): void => {
    const next = clamp(n);
    slides.forEach((s, i) => {
      s.classList.toggle('active', i === next);
      s.classList.toggle('before', i < next);
    });
    current = next;
    setFragments(next, showAllFrags);
    if (fill) fill.style.width = `${((next + 1) / slides.length) * 100}%`;
    if (counter) counter.textContent = `${next + 1} / ${slides.length}`;
    tocItems.forEach((a, i) => a.classList.toggle('active', i === next));
    if (syncHash) history.replaceState(null, '', '#/' + (next + 1));
  };

  const nextSlide = (): void => {
    const f = fragmentsOf(current).find((x) => !x.classList.contains('on'));
    if (f) { f.classList.add('on'); return; }
    go(current + 1, true, false);
  };

  const prevSlide = (): void => {
    const on = fragmentsOf(current).filter((x) => x.classList.contains('on'));
    if (on.length) { on[on.length - 1].classList.remove('on'); return; }
    go(current - 1);
  };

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
    if (el) bs()?.Modal?.getOrCreateInstance(el).show();
  };

  // 键盘：← → / PgUp PgDn / 空格翻页，Home End 跳首尾，1-9 直达页码，
  // F 全屏，M 目录，? 帮助
  document.addEventListener('keydown', (e: KeyboardEvent) => {
    const t = e.target as HTMLElement | null;
    if (t && t.closest('input, textarea, select, [contenteditable]')) return;
    if (/^[1-9]$/.test(e.key)) { go(Number(e.key) - 1); e.preventDefault(); return; }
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
      case 'm':
      case 'M':
        toggleToc();
        break;
      case '?':
        showHelp();
        break;
    }
  });

  // 触摸滑动（平板投影场景）：水平位移超过 60px 翻页
  let touchX = 0;
  document.addEventListener('touchstart', (e: TouchEvent) => {
    touchX = e.changedTouches[0]?.clientX ?? 0;
  }, { passive: true });
  document.addEventListener('touchend', (e: TouchEvent) => {
    const dx = (e.changedTouches[0]?.clientX ?? 0) - touchX;
    if (dx < -60) nextSlide();
    else if (dx > 60) prevSlide();
  }, { passive: true });

  // 左右点击热区
  document.querySelector('.deck-zone-left')?.addEventListener('click', prevSlide);
  document.querySelector('.deck-zone-right')?.addEventListener('click', nextSlide);

  // 底部导航条按钮（data-deck="prev|next|first|last|toc|help|full"）
  document.querySelectorAll<HTMLElement>('[data-deck]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = btn.getAttribute('data-deck');
      if (act === 'prev') prevSlide();
      else if (act === 'next') nextSlide();
      else if (act === 'first') go(0);
      else if (act === 'last') go(slides.length - 1);
      else if (act === 'toc') toggleToc();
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

  // ------------------------------------------------------ 固定 16:9 舞台
  // body[data-stage="fixed"] 时幻灯片画布固定 1280×720，transform 缩放适配视口，
  // 保证不同分辨率投影 / 屏幕与 PDF 导出（297×167mm）所见一致。
  const applyStage = (): void => {
    if (document.body.getAttribute('data-stage') !== 'fixed') return;
    const bar = document.querySelector<HTMLElement>('.deck-bar');
    const availH = window.innerHeight - (bar?.offsetHeight ?? 56);
    const scale = Math.min(window.innerWidth / 1280, availH / 720);
    document.documentElement.style.setProperty('--deck-scale', String(scale));
  };
  window.addEventListener('resize', applyStage);

  // 代码高亮：highlight.min.js 由 deck-classic 插件先于本脚本注入（可选依赖）
  const hljs = (window as unknown as { hljs?: { highlightAll(): void } }).hljs;
  hljs?.highlightAll();

  buildToc();
  applyStage();
  window.addEventListener('hashchange', () => go(parseHash(), false));
  go(parseHash(), false);
})();
