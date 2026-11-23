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
  if (!document.querySelector('.cursor-glow')) document.body.insertAdjacentHTML('afterbegin', '<div class="cursor-glow" aria-hidden="true"></div>');
  if (!document.querySelector('.back-to-top')) document.body.insertAdjacentHTML('beforeend', '<button class="back-to-top" aria-label="Back to top">↑</button>');
  const header = document.querySelector('[data-site-header]');
  const footer = document.querySelector('[data-site-footer]');
  const githubIcon = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.65 7.65 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8"/></svg>';
  if (header) header.innerHTML = `
    <header class="site-header">
      <div class="nav-wrap">
        <a class="brand" href="index.html" aria-label="HKUST Frontier AI Community">
          <img class="brand-mark" src="assets/images/brand/hai-hkust.png" width="66" height="66" alt="">
          <span class="brand-name"><span data-i18n="brand"></span><small data-i18n="brandSub"></small></span>
        </a>
        <nav class="nav-links" id="navLinks" aria-label="Main navigation">
          ${navLink('index.html','navHome',page)}
          ${navLink('talks.html','navTalks',page)}
          ${navLink('events.html','navEvents',page)}
          ${navLink('handbook.html','navHandbook',page)}
          ${navLink('collaboration.html','navCollab',page)}
          ${navLink('team.html','navTeam',page)}
          ${navLink('links.html','navLinks',page)}
          <a class="nav-github-mobile" href="https://github.com/HAI-HKUST" target="_blank" rel="noopener noreferrer">${githubIcon}<span data-i18n="footerGitHub"></span></a>
        </nav>
        <div class="nav-actions">
          <a class="nav-github" href="https://github.com/HAI-HKUST" target="_blank" rel="noopener noreferrer" aria-label="HAI-HKUST GitHub">${githubIcon}</a>
          <button class="lang-toggle" id="langToggle" aria-label="Switch language">EN</button>
          <button class="menu-toggle" id="menuToggle" aria-label="Open navigation" aria-expanded="false" aria-controls="navLinks"><span></span></button>
        </div>
      </div>
    </header>`;
  if (footer) footer.innerHTML = `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div class="footer-brand">
            <a class="brand" href="index.html"><img class="brand-mark" src="assets/images/brand/hai-hkust.png" width="66" height="66" alt=""><span class="brand-name"><span data-i18n="brand"></span><small data-i18n="brandSub"></small></span></a>
            <p data-i18n="footerIntro"></p>
          </div>
          <div><div class="footer-title" data-i18n="footerExplore"></div><div class="footer-links"><a href="talks.html" data-i18n="navTalks"></a><a href="handbook.html" data-i18n="navHandbook"></a><a href="collaboration.html" data-i18n="navCollab"></a><a href="links.html" data-i18n="navLinks"></a></div></div>
        </div>
        <div class="footer-bottom"><span data-i18n="copyright"></span><a class="footer-github" href="https://github.com/HAI-HKUST" target="_blank" rel="noopener noreferrer">${githubIcon}<span data-i18n="footerGitHub"></span></a></div>
      </div>
    </footer>`;
}

const languageStorageKey = 'hkustgz-frontier-ai-lang-v2';
function savedLanguage() {
  try { return localStorage.getItem(languageStorageKey); } catch { return null; }
}
function rememberLanguage(lang) {
  try { localStorage.setItem(languageStorageKey, lang); } catch {}
}

function setLanguage(lang) {
  const dict = translations[lang] || translations.zh;
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (dict[key] !== undefined) el.textContent = dict[key];
    if ((key === 'brand' || key === 'brandSub') && el.closest('.site-header, .footer-brand')) {
      const parts = dict[key] === translations.zh.brand
        ? ['香港科技大学', '前沿人工智能社区'] : ['HKUST Frontier AI Community'];
      el.replaceChildren(...parts.map((part) => {
        const line = document.createElement('span');
        line.className = 'brand-line';
        line.textContent = part;
        return line;
      }));
      if (dict[key] === translations.zh.brand) {
        const line = el.lastChild;
        const accent = document.createElement('span');
        accent.className = 'brand-accent';
        accent.textContent = '前沿人工智能';
        line.replaceChildren(accent, document.createTextNode('社区'));
      }
    }
  });
  const toggle = document.getElementById('langToggle');
  if (toggle) toggle.textContent = lang === 'zh' ? 'EN' : '中文';
  rememberLanguage(lang);
  refreshTalks();
  dispatchEvent(new Event('hai:language'));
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
    const duration = 1100;
    const tick = (now) => {
      if (!el.isConnected) return;
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased)).padStart(target >= 10 ? 2 : 1, '0');
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && animate(e.target)), { threshold: .5 });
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
    if (progress) progress.style.width = `${Math.min(100, y / max * 100)}%`;
    header?.classList.toggle('scrolled', y > 18);
    topBtn?.classList.toggle('visible', y > 650);
    if (topBtn && footerBottom) {
      const footerOffset = innerHeight - footerBottom.getBoundingClientRect().top - topBtn.offsetHeight / 2;
      const atBottom = y >= max - 1;
      topBtn.style.bottom = `${Math.max(atBottom ? 16 : 52, footerOffset)}px`;
    }
  };
  listen(window, 'scroll', onScroll, { passive: true });
  listen(window, 'resize', onScroll);
  onScroll();
  if (topBtn) listen(topBtn, 'click', () => scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }));
}

function initAccordion() {
  document.querySelectorAll('.accordion-item button').forEach((btn) => {
    const panel = btn.closest('.accordion-item').querySelector('.accordion-panel');
    const content = document.createElement('div');
    content.className = 'accordion-content';
    content.append(...panel.childNodes);
    panel.append(content);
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

function initCardEffects() {
  if (matchMedia('(pointer: coarse)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('[data-tilt]').forEach((card) => {
    const max = Number(card.dataset.tiltMax || 6);
    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5;
      const y = (e.clientY - r.top) / r.height - .5;
      card.style.transform = `perspective(900px) rotateX(${-y * max}deg) rotateY(${x * max}deg) translateY(-3px)`;
      card.style.setProperty('--mx', `${(x + .5) * 100}%`);
      card.style.setProperty('--my', `${(y + .5) * 100}%`);
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
  });
  document.querySelectorAll('.magnetic').forEach((el) => {
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .12}px,${(e.clientY - r.top - r.height / 2) * .12}px)`;
    });
    el.addEventListener('mouseleave', () => { el.style.transform = ''; });
  });
  const glow = document.querySelector('.cursor-glow');
  listen(window, 'pointermove', (e) => {
    if (glow) {
      glow.style.left = e.clientX + 'px';
      glow.style.top = e.clientY + 'px';
    }
  }, { passive: true });
}

function initParallax() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(pointer: coarse)').matches) return;
  const items = document.querySelectorAll('[data-parallax]');
  listen(window, 'mousemove', (e) => {
    const x = e.clientX - innerWidth / 2;
    const y = e.clientY - innerHeight / 2;
    items.forEach((el) => {
      const amount = Number(el.dataset.parallax || .02);
      el.style.transform = `translate3d(${x * amount}px,${y * amount}px,0)`;
    });
  }, { passive: true });
}

function initNetworkCanvas() {
  const canvas = document.getElementById('networkCanvas');
  if (!canvas || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d');
  let width = 0, height = 0, dpr = 1, nodes = [], mouse = { x: -9999, y: -9999 };
  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.max(28, Math.min(72, Math.round(width * height / 18000)));
    nodes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - .5) * .22,
      vy: (Math.random() - .5) * .22,
      r: Math.random() * 1.6 + .6
    }));
  }
  function frame() {
    if (!canvas.isConnected) return;
    ctx.clearRect(0, 0, width, height);
    nodes.forEach((n) => {
      n.x += n.vx;
      n.y += n.vy;
      if (n.x < 0 || n.x > width) n.vx *= -1;
      if (n.y < 0 || n.y > height) n.vy *= -1;
    });
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d = Math.hypot(dx, dy);
        if (d < 125) {
          ctx.strokeStyle = `rgba(96,165,250,${(1 - d / 125) * .16})`;
          ctx.lineWidth = .7;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      const md = Math.hypot(a.x - mouse.x, a.y - mouse.y);
      if (md < 150) {
        ctx.strokeStyle = `rgba(244,200,75,${(1 - md / 150) * .25})`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.stroke();
      }
      ctx.fillStyle = i % 9 === 0 ? 'rgba(244,200,75,.75)' : 'rgba(147,197,253,.55)';
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
  });
  canvas.addEventListener('pointerleave', () => { mouse = { x: -9999, y: -9999 }; });
  listen(window, 'resize', resize);
  resize();
  frame();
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
    const chinese = document.documentElement.lang === 'zh-CN';
    menu.setAttribute('aria-label', chinese ? (open ? '????' : '????') : (open ? 'Close navigation' : 'Open navigation'));
    if (restoreFocus) menu.focus();
  };
  const reset = () => {
    document.body.classList.add('nav-reset');
    setMenu(false);
    requestAnimationFrame(() => document.body.classList.remove('nav-reset'));
  };
  menu.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  document.addEventListener('click', event => {
    if (document.body.classList.contains('menu-open') && !nav.contains(event.target) && !menu.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && document.body.classList.contains('menu-open')) setMenu(false, true);
  });
  nav.addEventListener('click', event => {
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

function initPage(lang = document.documentElement.lang === 'zh-CN' ? 'zh' : 'en') {
  pageController?.abort();
  pageController = new AbortController();
  setLanguage(lang);
  initCounters();
  initScrollUI();
  initAccordion();
  initCardEffects();
  initParallax();
  initNetworkCanvas();
  hardenExternalLinks();
  initTalks(pageController.signal);
}

// Complete static documents remain the fallback; only the shared shell persists.
function initNavigation() {
  if (isEmbedded()) return;
  const base = new URL('./', location.href);
  const pages = new Set([...document.querySelectorAll('#navLinks a')]
    .filter(link => link.origin === location.origin).map(link => link.pathname));
  const route = url => url.pathname === base.pathname ? new URL('index.html', base).pathname : url.pathname;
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
      document.title = next.title;
      const metadata = 'meta[name="description"], meta[property^="og:"], meta[name^="twitter:"], link[rel="canonical"], script[type="application/ld+json"]';
      document.head.querySelectorAll(metadata).forEach(node => node.remove());
      document.head.append(...next.head.querySelectorAll(metadata));
      document.querySelectorAll('#navLinks a').forEach(link => {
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
  document.addEventListener('click', event => {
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
  addEventListener('popstate', event => {
    const url = new URL(location.href);
    if (url.pathname + url.search === activePath) return;
    if (pages.has(route(url)) && !url.search) void navigate(url, true, event.state?.haiScroll || 0);
    else location.reload();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  injectLayout();
  const requestedLang = new URLSearchParams(location.search).get('lang');
  let lang = (requestedLang === 'zh' || requestedLang === 'en')
    ? requestedLang : savedLanguage() || 'en';
  document.getElementById('langToggle')?.addEventListener('click', () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    setLanguage(lang);
  });
  initPage(lang);
  initMenu();
  initNavigation();
});
