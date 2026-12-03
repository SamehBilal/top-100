// Motion layer: scroll reveals, scroll-scrubbed words, the hero "stage" that
// hands over to the content as you scroll, and the mascot's eyes that follow
// the cursor (and blink). Everything is skipped for prefers-reduced-motion.

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp01 = v => Math.min(1, Math.max(0, v));

/* ---------- reveal on scroll ---------- */
const REVEAL = [
  '.section__head', '.pagehead', '.hero__text', '.tile', '.card:not(.skeleton)', '.stage',
  '.daily', '.tot', '.numbers__item', '.steps__list li', '.slab .eyebrow', '.statement',
  '.rows .row:nth-child(-n+12)', '.empty', '.faq details', '.team li', '.facts > div', '.video',
  '.toolbar', '.listing__label',
].join(',');

const io = !reduce && 'IntersectionObserver' in window
  ? new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -4% 0px' })
  : null;

function reveal(root = document) {
  const els = [...root.querySelectorAll(REVEAL)].filter(el => !el.classList.contains('reveal') && !el.closest('.stage__spot, .palette, dialog'));
  els.forEach(el => {
    el.classList.add('reveal');
    // stagger siblings
    const sibs = el.parentElement ? [...el.parentElement.children] : [el];
    el.style.transitionDelay = `${(sibs.indexOf(el) % 6) * 60}ms`;
    if (io) io.observe(el); else el.classList.add('in');
  });
}

/* ---------- scrubbed words ---------- */
let scrubs = [];
function splitWords(el) {
  const words = [];
  const walk = node => [...node.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(t => {
        if (!t) return;
        if (/^\s+$/.test(t)) { frag.append(' '); return; }
        const s = document.createElement('span'); s.className = 'w'; s.textContent = t;
        frag.append(s); words.push(s);
      });
      n.replaceWith(frag);
    } else if (n.nodeType === 1) walk(n);
  });
  walk(el);
  return words;
}
function collectScrubs() {
  document.querySelectorAll('.scrub:not([data-split])').forEach(el => {
    el.dataset.split = '1';
    scrubs.push({ el, words: splitWords(el) });
  });
  scrubs = scrubs.filter(s => s.el.isConnected);
}
function paintScrubs() {
  scrubs.forEach(({ el, words }) => {
    const r = el.getBoundingClientRect();
    const p = clamp01((innerHeight * 0.9 - r.top) / (innerHeight * 0.55));
    const n = words.length;
    words.forEach((w, i) => w.style.setProperty('--o', (0.16 + 0.84 * clamp01(p * (n + 1) - i)).toFixed(2)));
  });
}

/* ---------- hero stage ---------- */
const desk = matchMedia('(min-width: 900px)');
function paintHero() {
  const stage = document.getElementById('herostage');
  if (!stage) return;
  if (!desk.matches) { stage.style.setProperty('--scroll', 0); stage.style.setProperty('--q', 0); stage.style.setProperty('--rx', '0px'); return; }
  const p = clamp01(scrollY / (innerHeight * 0.55));
  const q = clamp01(scrollY / (innerHeight * 0.75));
  const e = q * q * (3 - 2 * q);
  const visual = stage.querySelector('.intro__visual');
  const r = visual.getBoundingClientRect();
  stage.style.setProperty('--scroll', p.toFixed(3));
  stage.style.setProperty('--q', e.toFixed(3));
  stage.style.setProperty('--rx', ((innerWidth / 2 - (r.left + r.width / 2)) * e).toFixed(1) + 'px');
}

let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { ticking = false; paintScrubs(); paintHero(); });
}

/* ---------- mascot eyes ---------- */
let eyesLoop = 0;
function wakeEyes() {
  const box = document.querySelector('.mascot');
  if (!box || box.dataset.awake) return;
  box.dataset.awake = '1';
  const pupils = [...box.querySelectorAll('.pupil')];
  let tx = 0, ty = 0, cx = 0, cy = 0, lastMove = 0, nextIdle = 0;
  let nextBlink = performance.now() + 2200, blinkEnd = 0;
  const look = (x, y) => {
    const r = box.getBoundingClientRect();
    const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height * 0.36);
    const d = Math.hypot(dx, dy) || 1, m = Math.min(1, d / 360);
    tx = (dx / d) * m; ty = (dy / d) * m;
  };
  const onMove = e => { lastMove = performance.now(); look(e.clientX, e.clientY); };
  addEventListener('pointermove', onMove, { passive: true });
  cancelAnimationFrame(eyesLoop);
  const tick = t => {
    if (!box.isConnected) { removeEventListener('pointermove', onMove); return; }
    if (t - lastMove > 3500 && t > nextIdle) {         // nobody around: glance about
      tx = Math.random() * 2 - 1; ty = (Math.random() * 2 - 1) * .6;
      nextIdle = t + 1400 + Math.random() * 2200;
    }
    cx += (tx - cx) * 0.14; cy += (ty - cy) * 0.14;
    if (t > nextBlink) { blinkEnd = t + 150; nextBlink = t + 2600 + Math.random() * 3400; }
    const reach = box.offsetWidth * 0.032;
    pupils.forEach(p => {
      p.style.transform = `translate(calc(-50% + ${(cx * reach).toFixed(2)}px), calc(-50% + ${(cy * reach).toFixed(2)}px)) scaleY(${t < blinkEnd ? 0.12 : 1})`;
    });
    eyesLoop = requestAnimationFrame(tick);
  };
  eyesLoop = requestAnimationFrame(tick);
}


/* ---------- horizontal scrollers: arrows + scrollbar only while scrolling ---------- */
const ARROW_L = '<svg class="ico ico-chevronLeft" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>';
const ARROW_R = '<svg class="ico ico-chevronRight" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
function enhanceScrollers() {
  document.querySelectorAll('.scroller:not([data-arrows])').forEach(sc => {
    sc.dataset.arrows = '1';
    const wrap = document.createElement('div');
    wrap.className = 'scroller-wrap';
    sc.replaceWith(wrap);
    wrap.append(sc);
    const rtl = () => getComputedStyle(sc).direction === 'rtl';
    const mk = (dir, svg, label) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `scroller__arrow scroller__arrow--${dir}`;
      b.setAttribute('aria-label', label);
      b.innerHTML = svg;
      b.addEventListener('click', () => {
        const step = Math.max(240, sc.clientWidth * 0.85) * (dir === 'next' ? 1 : -1) * (rtl() ? -1 : 1);
        sc.scrollBy({ left: step, behavior: reduce ? 'auto' : 'smooth' });
      });
      wrap.append(b);
      return b;
    };
    const ar = document.documentElement.lang === 'ar';
    const prev = mk('prev', ARROW_L, ar ? 'السابق' : 'Scroll back');
    const next = mk('next', ARROW_R, ar ? 'التالي' : 'Scroll forward');
    let hideTimer;
    const update = () => {
      const max = sc.scrollWidth - sc.clientWidth;
      const pos = Math.abs(sc.scrollLeft);           // negative in RTL
      prev.classList.toggle('is-off', pos <= 4);
      next.classList.toggle('is-off', pos >= max - 4);
    };
    sc.addEventListener('scroll', () => {
      update();
      sc.classList.add('is-scrolling');
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => sc.classList.remove('is-scrolling'), 900);
    }, { passive: true });
    new ResizeObserver(update).observe(sc);
    new MutationObserver(update).observe(sc, { childList: true });
    update();
  });
}

/* ---------- wiring ---------- */
export function initMotion() {
  document.documentElement.classList.add('motion');
  if (reduce) document.documentElement.classList.add('reduce');
  const refresh = () => { reveal(); enhanceScrollers(); if (!reduce) { collectScrubs(); paintScrubs(); paintHero(); wakeEyes(); } };
  let pending = false;
  new MutationObserver(() => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; refresh(); });
  }).observe(document.getElementById('main'), { childList: true, subtree: true });
  if (!reduce) {
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
  }
  refresh();
}
