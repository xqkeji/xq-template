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
//   全屏、帮助模态框、测验反馈 + 计分（localStorage 持久化）、
//   演讲者备注（slide 的 data-notes，N 键）、沉浸模式（I 键，导航条闲置自动隐藏）、
//   跨章节上一章/下一章（vite 注入 window.__DECK_CHAPTERS__）、
//   固定 16:9 舞台（body[data-stage="fixed"]）、代码高亮（window.hljs 存在时）。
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
    renderNotes();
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
      case 'n':
      case 'N':
        toggleNotes();
        break;
      case 'i':
      case 'I':
        toggleImmersive();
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

  // ------------------------------------------------------ 测验计分持久化
  // 每题（含 .quiz-option 的 slide）首次答对即计分，localStorage 按页面路径保存，
  // 刷新 / 重开不丢；导航条 #deckScore 徽标显示进度，双击徽标重置。
  const scoreBadge = document.querySelector<HTMLElement>('#deckScore');
  const quizIdx = slides
    .map((s, i) => (s.querySelector('.quiz-option[data-correct]') ? i : -1))
    .filter((i) => i >= 0);
  const scoreKey = 'xq-deck-score:' + location.pathname;
  let solved = new Set<number>();
  try {
    const raw = localStorage.getItem(scoreKey);
    if (raw) solved = new Set(JSON.parse(raw) as number[]);
  } catch {
    /* file:// 或隐私模式下 localStorage 不可用：降级为不持久化 */
  }
  const renderScore = (): void => {
    if (!scoreBadge) return;
    if (quizIdx.length === 0) { scoreBadge.classList.add('d-none'); return; }
    scoreBadge.classList.remove('d-none');
    scoreBadge.textContent = `✓ ${solved.size}/${quizIdx.length}`;
  };
  scoreBadge?.addEventListener('dblclick', () => {
    solved.clear();
    try { localStorage.removeItem(scoreKey); } catch { /* 忽略 */ }
    renderScore();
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
      if (ok && slide) {
        const i = slides.indexOf(slide as HTMLElement);
        if (i >= 0 && !solved.has(i)) {
          solved.add(i);
          try { localStorage.setItem(scoreKey, JSON.stringify([...solved])); } catch { /* 忽略 */ }
          renderScore();
        }
      }
    });
  });

  // ------------------------------------------------------------ 演讲者备注
  // slide 带 data-notes="..." 即有备注；N 键开关底部备注面板，翻页时自动刷新内容。
  let notesOn = false;
  const notesEl = document.createElement('div');
  notesEl.id = 'deckNotes';
  notesEl.className = 'deck-notes d-none';
  document.body.appendChild(notesEl);

  const renderNotes = (): void => {
    const text = notesOn ? slides[current]?.getAttribute('data-notes')?.trim() ?? '' : '';
    notesEl.classList.toggle('d-none', !text);
    notesEl.textContent = text;
  };

  const toggleNotes = (): void => {
    notesOn = !notesOn;
    renderNotes();
  };

  // ---------------------------------------------------------------- 沉浸模式
  // I 键切换：开启后鼠标闲置 2.5s 自动隐藏导航条 / 热区 / 备注，移动即恢复。
  let immersive = false;
  let idleTimer = 0;
  const wake = (): void => {
    document.body.classList.remove('deck-idle');
    window.clearTimeout(idleTimer);
    if (immersive) {
      idleTimer = window.setTimeout(() => document.body.classList.add('deck-idle'), 2500);
    }
  };
  const toggleImmersive = (): void => {
    immersive = !immersive;
    document.body.classList.toggle('deck-immersive', immersive);
    wake();
  };
  document.addEventListener('mousemove', () => { if (immersive) wake(); });

  // ------------------------------------------------------------ 跨章节导航
  // vite.config.mjs 的 deck-classic 在多个 deck 页时注入：
  //   window.__DECK_CHAPTERS__ = [{ title, href }]（按章节排序）
  //   window.__DECK_INDEX__    = 当前页在清单中的下标
  // 据此在导航条「目录」按钮前加上一章 / 下一章（href 为相对路径，file:// 可用）。
  interface Chapter { title: string; href: string }
  const win = window as unknown as { __DECK_CHAPTERS__?: Chapter[]; __DECK_INDEX__?: number };
  const chapters = win.__DECK_CHAPTERS__ ?? [];
  const chapterIdx = win.__DECK_INDEX__ ?? -1;
  const barRow = document.querySelector<HTMLElement>('.deck-bar .d-flex');
  const tocBtn = barRow?.querySelector<HTMLElement>('[data-deck="toc"]');
  if (barRow && tocBtn && chapters.length > 1 && chapterIdx >= 0 && chapterIdx < chapters.length) {
    const addChapterBtn = (dir: -1 | 1): void => {
      const ch = chapters[chapterIdx + dir];
      const b = document.createElement('button');
      b.className = 'btn btn-sm btn-outline-secondary';
      b.type = 'button';
      b.innerHTML = dir < 0
        ? '<i class="bi bi-skip-backward"></i>'
        : '<i class="bi bi-skip-forward"></i>';
      b.title = ch
        ? (dir < 0 ? '上一章：' : '下一章：') + ch.title
        : dir < 0 ? '已是第一章' : '已是最后一章';
      if (!ch) b.disabled = true;
      else b.addEventListener('click', () => { location.href = ch.href; });
      barRow.insertBefore(b, tocBtn);
    };
    addChapterBtn(-1);
    addChapterBtn(1);
  }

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
  renderScore();
  applyStage();
  window.addEventListener('hashchange', () => go(parseHash(), false));
  go(parseHash(), false);
})();
