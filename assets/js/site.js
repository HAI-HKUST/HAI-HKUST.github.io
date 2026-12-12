import { translations } from './i18n.js';
import { initTalks, refreshTalks } from './talks.js';
import { hardenExternalLinks, isEmbedded } from './util.js';

let pageController;
function listen(target, event, handler, options = {}) {
  target.addEventListener(event, handler, { ...options, signal: pageController.signal });
}

function getPage() {
  const path = location.pathname.split('/').pop() || 'index.html';
  const page = path.replace('.html', '') || 'index';
  return page === 'talk' ? 'talks' : page;
}

function navLink(file, key, page) {
  const active = (file === 'index.html' && (page === 'index' || page === '')) || page === file.replace('.html', '');
  return `<a href="${file}" class="${active ? 'active' : ''}" ${active ? 'aria-current="page"' : ''} data-i18n="${key}"></a>`;
}

function injectLayout() {
  if (isEmbedded()) {
    document.body.classList.add('talk-embed');
    return;
  }
  const page = getPage();
  if (!document.querySelector('.scroll-progress')) document.body.insertAdjacentHTML('afterbegin', '<div class="scroll-progress" aria-hidden="true"><span></span></div>');
  if (!document.querySelector('.back-to-top')) document.body.insertAdjacentHTML('beforeend', '<button class="back-to-top" type="button" aria-label="Back to top">↑</button>');
  const header = document.querySelector('[data-site-header]');
  const footer = document.querySelector('[data-site-footer]');
  const githubIcon = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.65 7.65 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8"/></svg>';
  const themeIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><g data-theme-icon="system"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/></g><g data-theme-icon="light"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/></g><g data-theme-icon="dark"><path d="M20.5 14A8.5 8.5 0 0 1 10 3.5 8.5 8.5 0 1 0 20.5 14Z"/></g></svg>';
  if (header) header.innerHTML = `
    <header class="site-header">
      <div class="nav-wrap">
        <a class="brand" href="index.html" aria-label="HKUST Frontier AI Community">
          <img class="brand-mark" src="assets/images/brand/hai-hkust.png" width="56" height="56" alt="">
          <span class="brand-name"><span data-i18n="brand"></span><small data-i18n="brandSub"></small></span>
        </a>
        <nav class="nav-links" id="navLinks" aria-label="Main navigation">
          ${navLink('index.html', 'navHome', page)}
          ${navLink('talks.html', 'navTalks', page)}
          ${navLink('events.html', 'navEvents', page)}
          ${navLink('handbook.html', 'navHandbook', page)}
          ${navLink('collaboration.html', 'navCollab', page)}
          ${navLink('team.html', 'navTeam', page)}
          ${navLink('links.html', 'navLinks', page)}
          <a class="nav-github-mobile" href="https://github.com/HAI-HKUST" target="_blank" rel="noopener noreferrer">${githubIcon}<span data-i18n="footerGitHub"></span></a>
        </nav>
        <div class="nav-actions">
          <a class="nav-github" href="https://github.com/HAI-HKUST" target="_blank" rel="noopener noreferrer" aria-label="HAI-HKUST GitHub">${githubIcon}</a>
          <button class="theme-toggle" id="themeToggle" type="button" data-mode="system" aria-label="System theme">${themeIcon}</button>
          <button class="lang-toggle" id="langToggle" type="button" aria-label="Switch language"><span lang="en">EN</span><span aria-hidden="true">/</span><span lang="zh-Hant">繁</span><span aria-hidden="true">/</span><span lang="zh-CN">简</span></button>
          <button class="menu-toggle" id="menuToggle" type="button" aria-label="Open navigation" aria-expanded="false" aria-controls="navLinks"><span></span></button>
        </div>
      </div>
    </header>`;
  if (footer) footer.innerHTML = `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div class="footer-brand">
            <a class="brand" href="index.html"><img class="brand-mark" src="assets/images/brand/hai-hkust.png" width="52" height="52" alt=""><span class="brand-name"><span data-i18n="brand"></span><small data-i18n="brandSub"></small></span></a>
            <p data-i18n="footerIntro"></p>
          </div>
          <div class="footer-nav">
            <div class="footer-title" data-i18n="footerExplore"></div>
            <div class="footer-links">
              <a href="talks.html" data-i18n="navTalks"></a>
              <a href="events.html" data-i18n="navEvents"></a>
              <a href="handbook.html" data-i18n="navHandbook"></a>
              <a href="collaboration.html" data-i18n="navCollab"></a>
              <a href="team.html" data-i18n="navTeam"></a>
              <a href="links.html" data-i18n="navLinks"></a>
            </div>
          </div>
        </div>
        <div class="footer-bottom">
          <span data-i18n="copyright"></span>
          <a class="footer-github" href="https://github.com/HAI-HKUST" target="_blank" rel="noopener noreferrer">${githubIcon}<span data-i18n="footerGitHub"></span></a>
        </div>
      </div>
    </footer>`;
}

const LOCALES = {
  en: { name: 'English', html: 'en', og: 'en_US' },
  'zh-Hant': { name: '繁體中文', html: 'zh-Hant', og: 'zh_HK' },
  zh: { name: '简体中文', html: 'zh-CN', og: 'zh_CN' }
};
const LOCALE_ORDER = ['en', 'zh-Hant', 'zh'];

function normalizeLang(value) {
  if (!value) return null;
  const key = String(value).trim().toLowerCase();
  if (key === 'en') return 'en';
  if (key === 'zh-hant' || key === 'zh-hk' || key === 'zh-tw' || key === 'hant') return 'zh-Hant';
  if (key === 'zh' || key === 'zh-cn' || key === 'zh-hans' || key === 'hans') return 'zh';
  return null;
}

function nextLanguage(current) {
  const index = LOCALE_ORDER.indexOf(current);
  return LOCALE_ORDER[(index + 1) % LOCALE_ORDER.length];
}

const languageStorageKey = 'hkustgz-frontier-ai-lang-v2';
function savedLanguage() {
  try { return normalizeLang(localStorage.getItem(languageStorageKey)); } catch { return null; }
}
function rememberLanguage(lang) {
  try { localStorage.setItem(languageStorageKey, lang); } catch {}
}

function setLanguage(requested) {
  const lang = normalizeLang(requested) || 'en';
  const locale = LOCALES[lang];
  const dict = translations[lang] || translations.en;
  document.documentElement.lang = locale.html;
  document.querySelector('meta[property="og:locale"]')?.setAttribute('content', locale.og);
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (dict[key] !== undefined) el.textContent = dict[key];
    if ((key === 'brand' || key === 'brandSub') && el.closest('.site-header, .footer-brand')) {
      const isZh = dict[key] === translations.zh.brand;
      const isHant = dict[key] === translations['zh-Hant'].brand;
      const parts = isZh
        ? ['香港科技大学', '前沿人工智能社区']
        : isHant
          ? ['香港科技大學', '前沿人工智能社區']
          : ['HKUST Frontier AI Community'];
      el.replaceChildren(...parts.map((part) => {
        const line = document.createElement('span');
        line.className = 'brand-line';
        line.textContent = part;
        return line;
      }));
      if (isZh || isHant) {
        const line = el.lastChild;
        const accent = document.createElement('span');
        accent.className = 'brand-accent';
        accent.textContent = '前沿人工智能';
        line.replaceChildren(accent, document.createTextNode(isHant ? '社區' : '社区'));
      }
    }
  });
  const toggle = document.getElementById('langToggle');
  if (toggle) {
    const next = LOCALES[nextLanguage(lang)];
    const label = lang === 'zh'
      ? `当前语言为${locale.name}，切换到${next.name}`
      : lang === 'zh-Hant'
        ? `目前語言為${locale.name}，切換至${next.name}`
        : `Current language: ${locale.name}. Switch to ${next.name}`;
    toggle.setAttribute('aria-label', label);
  }
  rememberLanguage(lang);
  syncFeiyueLinks(lang);
  refreshTalks();
  dispatchEvent(new Event('hai:language'));
}

function syncFeiyueLinks(lang) {
  const feiyueLang = lang === 'zh' ? 'zh-CN' : lang === 'zh-Hant' ? 'zh' : 'en';
  document.querySelectorAll('a[data-feiyue-link]').forEach((link) => {
    try {
      const url = new URL(link.href);
      url.searchParams.set('lang', feiyueLang);
      link.href = url.toString();
    } catch {}
  });
}

const themeStorageKey = 'hai-hkust-theme';
const THEME_MODES = ['system', 'light', 'dark'];

function initTheme() {
  const button = document.getElementById('themeToggle');
  if (!button) return;
  const root = document.documentElement;
  const sync = () => {
    const mode = root.dataset.theme === 'light' || root.dataset.theme === 'dark' ? root.dataset.theme : 'system';
    const next = THEME_MODES[(THEME_MODES.indexOf(mode) + 1) % THEME_MODES.length];
    const lang = normalizeLang(root.lang) || 'en';
    const dict = translations[lang] || translations.en;
    const names = {
      system: dict.themeSystem || 'System theme',
      light: dict.themeLight || 'Light mode',
      dark: dict.themeDark || 'Dark mode'
    };
    button.dataset.mode = mode;
    const label = lang === 'zh'
      ? `当前${names[mode]}，切换到${names[next]}`
      : lang === 'zh-Hant'
        ? `目前${names[mode]}，切換至${names[next]}`
        : `Current: ${names[mode]}. Switch to ${names[next]}`;
    button.setAttribute('aria-label', label);
    button.title = label;
  };
  button.addEventListener('click', () => {
    const mode = root.dataset.theme === 'light' || root.dataset.theme === 'dark' ? root.dataset.theme : 'system';
    const next = THEME_MODES[(THEME_MODES.indexOf(mode) + 1) % THEME_MODES.length];
    if (next === 'system') delete root.dataset.theme;
    else root.dataset.theme = next;
    try { localStorage.setItem(themeStorageKey, next); } catch {}
    sync();
  });
  window.addEventListener('storage', (event) => {
    if (event.key !== themeStorageKey) return;
    if (event.newValue === 'light' || event.newValue === 'dark') root.dataset.theme = event.newValue;
    else delete root.dataset.theme;
    sync();
  });
  window.addEventListener('pageshow', sync);
  window.addEventListener('hai:language', sync);
  sync();
}

function initReveal() {
  const nodes = [...document.querySelectorAll('main .reveal')];
  if (!nodes.length) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    nodes.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  document.documentElement.classList.add('js-reveal');
  const vh = window.innerHeight || 900;
  const pending = [];
  nodes.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.top < vh * 0.96) el.classList.add('is-visible');
    else pending.push(el);
  });
  if (!pending.length) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      io.unobserve(entry.target);
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
  pending.forEach((el) => io.observe(el));
  pageController.signal.addEventListener('abort', () => io.disconnect(), { once: true });
}

function initCounters() {
  const counters = document.querySelectorAll('[data-counter]');
  if (!counters.length) return;
  const animate = (el) => {
    if (el.dataset.counted) return;
    el.dataset.counted = 'true';
    const target = Number(el.dataset.counter || 0);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.textContent = String(target);
      return;
    }
    const start = performance.now();
    const duration = 700;
    const tick = (now) => {
      if (!el.isConnected) return;
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && animate(e.target)), { threshold: 0.4 });
  counters.forEach((c) => io.observe(c));
  pageController.signal.addEventListener('abort', () => io.disconnect(), { once: true });
}

function initScrollUI() {
  const header = document.querySelector('.site-header');
  const progress = document.querySelector('.scroll-progress span');
  const topBtn = document.querySelector('.back-to-top');
  const footerBottom = document.querySelector('.footer-bottom');
  const onScroll = () => {
    const y = window.scrollY;
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    if (progress) progress.style.width = `${Math.min(100, (y / max) * 100)}%`;
    header?.classList.toggle('scrolled', y > 18);
    topBtn?.classList.toggle('visible', y > 560);
    if (topBtn && footerBottom) {
      const footerOffset = innerHeight - footerBottom.getBoundingClientRect().top - topBtn.offsetHeight / 2;
      const atBottom = y >= max - 1;
      topBtn.style.bottom = `${Math.max(atBottom ? 16 : 36, footerOffset)}px`;
    }
  };
  listen(window, 'scroll', onScroll, { passive: true });
  listen(window, 'resize', onScroll);
  onScroll();
  if (topBtn) {
    listen(topBtn, 'click', () => {
      scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    });
  }
}

function initAccordion() {
  document.querySelectorAll('.accordion-item button').forEach((btn) => {
    const panel = btn.closest('.accordion-item').querySelector('.accordion-panel');
    if (!panel.querySelector('.accordion-content')) {
      const content = document.createElement('div');
      content.className = 'accordion-content';
      content.append(...panel.childNodes);
      panel.append(content);
    }
    panel.inert = true;
    panel.setAttribute('aria-hidden', 'true');
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', () => {
      const item = btn.closest('.accordion-item');
      const open = item?.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      panel.setAttribute('aria-hidden', open ? 'false' : 'true');
      panel.inert = !open;
    });
  });
}

function initMenu() {
  const menu = document.getElementById('menuToggle');
  const nav = document.getElementById('navLinks');
  if (!menu || !nav) return;
  const mobile = matchMedia('(max-width: 1050px)');
  const setMenu = (open, restoreFocus = false) => {
    open = Boolean(open && mobile.matches);
    document.body.classList.toggle('menu-open', open);
    nav.inert = mobile.matches && !open;
    menu.setAttribute('aria-expanded', String(open));
    const htmlLang = document.documentElement.lang;
    const label = htmlLang === 'zh-CN'
      ? (open ? '关闭导航' : '打开导航')
      : htmlLang === 'zh-Hant'
        ? (open ? '關閉導航' : '打開導航')
        : (open ? 'Close navigation' : 'Open navigation');
    menu.setAttribute('aria-label', label);
    if (restoreFocus) menu.focus();
  };
  const reset = () => {
    document.body.classList.add('nav-reset');
    setMenu(false);
    requestAnimationFrame(() => document.body.classList.remove('nav-reset'));
  };
  menu.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  document.addEventListener('click', (event) => {
    if (document.body.classList.contains('menu-open') && !nav.contains(event.target) && !menu.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && document.body.classList.contains('menu-open')) setMenu(false, true);
  });
  nav.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (link && link.origin === location.origin) reset();
  });
  mobile.addEventListener('change', reset);
  addEventListener('pagehide', reset);
  addEventListener('pageshow', reset);
  addEventListener('hai:route', reset);
  addEventListener('hai:language', () => setMenu(document.body.classList.contains('menu-open')));
  setMenu(false);
}

function initNetworkCanvas() {
  const canvas = document.getElementById('networkCanvas');
  if (!canvas || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let nodes = [];
  let rafId = 0;
  let visible = true;
  const mouse = { x: -9999, y: -9999 };

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    if (!width || !height) return;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.max(24, Math.min(58, Math.round((width * height) / 22000)));
    nodes = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.2,
      vy: (Math.random() - 0.5) * 0.2,
      r: i % 8 === 0 ? 1.8 : Math.random() * 1.2 + 0.65,
      gold: i % 8 === 0
    }));
  }

  function frame() {
    if (!canvas.isConnected || pageController.signal.aborted || !visible) {
      rafId = 0;
      return;
    }
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      n.x += n.vx;
      n.y += n.vy;
      if (n.x < 0 || n.x > width) n.vx *= -1;
      if (n.y < 0 || n.y > height) n.vy *= -1;
    }
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 130) {
          ctx.strokeStyle = `rgba(147, 197, 253, ${(1 - d / 130) * 0.14})`;
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      const md = Math.hypot(a.x - mouse.x, a.y - mouse.y);
      if (md < 165) {
        ctx.strokeStyle = `rgba(223, 178, 66, ${(1 - md / 165) * 0.28})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.stroke();
      }
      ctx.fillStyle = a.gold ? 'rgba(235, 208, 126, 0.72)' : 'rgba(199, 219, 247, 0.48)';
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
      ctx.fill();
    }
    rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (!rafId && visible && canvas.isConnected && !pageController.signal.aborted) {
      rafId = requestAnimationFrame(frame);
    }
  }

  const hero = canvas.closest('.hero') || canvas;
  listen(hero, 'pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
  }, { passive: true });
  listen(hero, 'pointerleave', () => {
    mouse.x = -9999;
    mouse.y = -9999;
  });
  listen(window, 'resize', resize);

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) start();
    }, { threshold: 0.01 });
    io.observe(canvas);
    pageController.signal.addEventListener('abort', () => io.disconnect(), { once: true });
  }
  pageController.signal.addEventListener('abort', () => {
    if (rafId) cancelAnimationFrame(rafId);
  }, { once: true });

  resize();
  start();
}

function initOrbitTilt() {
  if (matchMedia('(pointer: coarse)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const stage = document.querySelector('[data-orbit]');
  const board = stage?.querySelector('.orbit-board');
  if (!stage || !board) return;
  listen(stage, 'pointermove', (e) => {
    const r = stage.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    board.classList.add('is-tilting');
    board.style.transform = `perspective(1000px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 7).toFixed(2)}deg)`;
  }, { passive: true });
  listen(stage, 'pointerleave', () => {
    board.classList.remove('is-tilting');
    board.style.transform = '';
  });
}

function initPage(lang = normalizeLang(document.documentElement.lang) || 'en') {
  pageController?.abort();
  pageController = new AbortController();
  setLanguage(lang);
  initReveal();
  initCounters();
  initScrollUI();
  initAccordion();
  initNetworkCanvas();
  initOrbitTilt();
  hardenExternalLinks();
  initTalks(pageController.signal);
}

// Complete static documents remain the fallback; only the shared shell persists.
function initNavigation() {
  if (isEmbedded()) return;
  const base = new URL('./', location.href);
  const pages = new Set([...document.querySelectorAll('#navLinks a')]
    .filter((link) => link.origin === location.origin).map((link) => link.pathname));
  const route = (url) => (url.pathname === base.pathname ? new URL('index.html', base).pathname : url.pathname);
  let controller;
  let activePath = location.pathname + location.search;
  const navigate = async (url, pop = false, scroll = 0) => {
    controller?.abort();
    const request = new AbortController();
    controller = request;
    try {
      const response = await fetch(url, { signal: request.signal });
      if (!response.ok) throw new Error('Unable to load page');
      const next = new DOMParser().parseFromString(await response.text(), 'text/html');
      const main = next.querySelector('main');
      if (!main || !next.querySelector('[data-site-header]')) throw new Error('Invalid site page');
      if (!pop) {
        history.replaceState({ ...history.state, haiScroll: scrollY }, '', location.href);
        history.pushState({ haiScroll: 0 }, '', url);
      }
      // Dispose dialogs and observers while their original document is connected.
      pageController.abort();
      document.querySelector('main').replaceWith(main);
      activePath = url.pathname + url.search;
      document.body.className = next.body.className;
      if (next.body.dataset.page) document.body.dataset.page = next.body.dataset.page;
      else delete document.body.dataset.page;
      document.title = next.title;
      const metadata = 'meta[name="description"], meta[property^="og:"], meta[name^="twitter:"], link[rel="canonical"], script[type="application/ld+json"]';
      document.head.querySelectorAll(metadata).forEach((node) => node.remove());
      document.head.append(...next.head.querySelectorAll(metadata));
      document.querySelectorAll('#navLinks a').forEach((link) => {
        const active = route(new URL(link.href)) === route(url);
        link.classList.toggle('active', active);
        if (active) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
      initPage();
      dispatchEvent(new Event('hai:route'));
      scrollTo({ top: scroll, behavior: 'instant' });
      main.tabIndex = -1;
      main.focus({ preventScroll: true });
    } catch (error) {
      if (error.name !== 'AbortError') location.assign(url);
    }
  };
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin || !pages.has(route(url)) || url.search || url.hash) return;
    event.preventDefault();
    if (route(url) === route(new URL(location.href)) && !location.search) {
      controller?.abort();
      if (location.hash) history.replaceState(history.state, '', url);
      scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    } else void navigate(url);
  });
  addEventListener('popstate', (event) => {
    const url = new URL(location.href);
    if (url.pathname + url.search === activePath) return;
    if (pages.has(route(url)) && !url.search) void navigate(url, true, event.state?.haiScroll || 0);
    else location.reload();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  injectLayout();
  const requestedLang = normalizeLang(new URLSearchParams(location.search).get('lang'));
  let lang = requestedLang || savedLanguage() || 'en';
  document.getElementById('langToggle')?.addEventListener('click', () => {
    lang = nextLanguage(lang);
    setLanguage(lang);
  });
  window.addEventListener('storage', (event) => {
    if (event.key !== languageStorageKey) return;
    const synced = normalizeLang(event.newValue);
    if (synced && synced !== lang) {
      lang = synced;
      setLanguage(lang);
    }
  });
  initPage(lang);
  initTheme();
  initMenu();
  initNavigation();
});
