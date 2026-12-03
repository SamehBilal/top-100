import { CATEGORIES, byId } from './categories.js';
import { icon } from './icons.js';
import { initStages, stageHTML, mountStage, refreshStage } from './stages.js';
import { initMotion } from './motion.js';

/* ------------------------------------------------------------------ *
 * Helpers
 * ------------------------------------------------------------------ */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = s => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9؀-ۿ]+/g, '-').replace(/^-|-$/g, '');
const fmt = n => Number(n).toLocaleString('en');
const norm = s => String(s ?? '')
  .toLowerCase()
  .normalize('NFKD').replace(/[̀-ͯ]/g, '')       // latin accents
  .replace(/[ً-ٰٟـ]/g, '')               // arabic diacritics + tatweel
  .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');

const store = {
  get(k, d) { try { const v = localStorage.getItem('t100:' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('t100:' + k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
};

const state = {
  saved: store.get('saved', {}),      // key -> savedAt timestamp
  ratings: store.get('ratings', {}),  // key -> 1..10
  recent: store.get('recent', []),    // recently viewed item keys, newest first
  view: null,                         // currently rendered view signature
  sheetItem: null,
};

/* Community score including the visitor's own vote (so rating visibly counts). */
function community(it) {
  const m = state.ratings[it.key];
  return m
    ? { rating: (it.rating * it.votes + m) / (it.votes + 1), votes: it.votes + 1 }
    : { rating: it.rating, votes: it.votes };
}

/* "Where to find it" links per category — replaces the old dead map icons and music player. */
const q = s => encodeURIComponent(s);
const firstPart = s => String(s || '').split(' · ')[0];
const lastPart = s => { const p = String(s || '').split(' · '); return p[p.length - 1]; };
const yt = s => `https://www.youtube.com/results?search_query=${q(s)}`;
const maps = s => `https://www.google.com/maps/search/?api=1&query=${q(s)}`;
const google = s => `https://www.google.com/search?q=${q(s)}`;
const LINKS = {
  movies: it => [['Watch trailer', 'play', yt(`${it.name} ${firstPart(it.meta)} film`)], ['IMDb', 'film', `https://www.imdb.com/find/?q=${q(it.name)}`]],
  series: it => [['Watch on YouTube', 'play', yt(`${it.name} مسلسل ${it.nameAr || ''}`)], ['IMDb', 'tv', `https://www.imdb.com/find/?q=${q(it.name)}`]],
  music: it => {
    const s = `${it.nameAr || it.name} ${firstPart(it.meta)}`;
    return [['YouTube', 'play', yt(s)], ['Spotify', 'music', `https://open.spotify.com/search/${q(`${it.name} ${firstPart(it.meta)}`)}`], ['Anghami', 'music', `https://play.anghami.com/search/${q(s)}`]];
  },
  books: it => [['Goodreads', 'book', `https://www.goodreads.com/search?q=${q(`${it.name} ${firstPart(it.meta)}`)}`], ['Google Books', 'search', `https://www.google.com/search?tbm=bks&q=${q(it.name)}`]],
  places: it => [['Open in Maps', 'pin', maps(`${it.name}, ${it.meta.replace(' · ', ', ')}, Egypt`)], ['Photos', 'search', `https://www.google.com/search?tbm=isch&q=${q(`${it.name} Egypt`)}`]],
  restaurants: it => [['Open in Maps', 'pin', maps(`${it.name}, ${lastPart(it.meta)}, Egypt`)], ['Menu & reviews', 'utensils', google(`${it.name} ${lastPart(it.meta)} menu`)]],
  cafes: it => [['Open in Maps', 'pin', maps(`${it.name.replace(/\s+[–-]\s+/, ' ')}, ${lastPart(it.meta)}, Egypt`)], ['Reviews', 'coffee', google(`${it.name} ${lastPart(it.meta)} café`)]],
  drinks: it => [['How it’s made', 'play', yt(`${it.nameAr || it.name} طريقة عمل`)], ['Learn more', 'search', google(`${it.name} Egypt drink`)]],
  mobiles: it => [['Specs', 'phone', `https://www.gsmarena.com/results.php3?sQuickSearch=yes&sName=${q(it.name)}`], ['Video review', 'play', yt(`${it.name} review`)]],
  apps: it => [['Google Play', 'download', `https://play.google.com/store/search?q=${q(it.name)}&c=apps`], ['App Store', 'download', google(`${it.name} app store apps.apple.com`)]],
};

function rememberRecent(key) {
  state.recent = [key, ...state.recent.filter(k => k !== key)].slice(0, 8);
  store.set('recent', state.recent);
}

/* ------------------------------------------------------------------ *
 * Data
 * ------------------------------------------------------------------ */
const cache = {};
function loadCat(id) {
  if (!cache[id]) {
    cache[id] = fetch(`data/${id}.json`)
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(list => list
        .sort((a, b) => a.rank - b.rank)
        .map(x => ({ ...x, cat: id, key: `${id}/${slug(x.name)}` })))
      .catch(err => { delete cache[id]; throw err; });
  }
  return cache[id];
}
const loadAll = () => Promise.all(CATEGORIES.map(c => loadCat(c.id).catch(() => [])));

/* ------------------------------------------------------------------ *
 * Small UI pieces
 * ------------------------------------------------------------------ */
const catStyle = c => `style="--c:${c.color}"`;
const ar = s => s ? `<span class="ar" lang="ar" dir="rtl">${esc(s)}</span>` : '';
const score = it => `<span class="score" title="Community rating">${icon('star', 'ico--fill')}<span data-score>${community(it).rating.toFixed(1)}</span></span>`;
const mine = it => state.ratings[it.key] ? `<span class="mine" title="Your rating">You ${state.ratings[it.key]}</span>` : '';
const heartBtn = it => {
  const on = !!state.saved[it.key];
  return `<button class="heart" type="button" data-save="${esc(it.key)}" aria-pressed="${on}" aria-label="${on ? 'Remove from' : 'Save to'} My list: ${esc(it.name)}">${icon('heart')}</button>`;
};
const itemHref = it => `#/c/${it.cat}/${it.rank}`;
initStages({ esc, icon, fmt, ar, heartBtn, itemHref, community, state });

function row(it, { showCat = false } = {}) {
  const c = byId[it.cat];
  return `<li class="row" ${catStyle(c)}>
    <span class="row__rank">${it.rank}</span>
    <div class="row__main">
      <a class="row__link" href="${itemHref(it)}">${esc(it.name)}</a>
      ${ar(it.nameAr)}
      <div class="row__meta">${showCat ? `<span class="pill" ${catStyle(c)}>${esc(c.name)}</span>` : ''}${esc(it.meta)}</div>
    </div>
    <div class="row__end">${mine(it)}${score(it)}${heartBtn(it)}</div>
  </li>`;
}

function topCard(it, size) {
  const c = byId[it.cat];
  return `<article class="card card--${size}" ${catStyle(c)}>
    <span class="card__rank" aria-label="Rank ${it.rank}">${it.rank}</span>
    ${heartBtn(it)}
    <h3 class="card__name"><a href="${itemHref(it)}">${esc(it.name)}</a></h3>
    ${ar(it.nameAr)}
    <p class="card__meta">${esc(it.meta)}</p>
    ${size !== 'sm' ? `<p class="card__desc">${esc(it.description)}</p>` : ''}
    <div class="card__foot">${score(it)}${mine(it)}<span class="card__votes">${fmt(community(it).votes)} votes</span></div>
  </article>`;
}

function tile(c, extra = '') {
  return `<a class="tile" href="#/c/${c.id}" ${catStyle(c)}>
    <span class="tile__ico">${icon(c.icon)}</span>
    <span class="tile__name">${esc(c.name)}</span>
    <span class="tile__blurb">${esc(c.blurb)}</span>
    <img class="tile__art" src="assets/art/${c.id}.webp" alt="" loading="lazy" decoding="async">
    <span class="tile__more">${extra || 'Top 100'} ${icon('arrowRight')}</span>
  </a>`;
}

function emptyState(title, body, cta = '') {
  return `<div class="empty"><img src="assets/icons/logo.png" alt="" width="88" height="88"><h3>${title}</h3><p>${body}</p>${cta}</div>`;
}

function errorState() {
  return emptyState('Couldn’t load this list', 'Check your connection and try again. Lists you’ve opened before work offline.',
    `<button class="btn btn--primary" type="button" data-action="retry">${icon('refresh')} Try again</button>`);
}

/* ------------------------------------------------------------------ *
 * Views
 * ------------------------------------------------------------------ */
const main = $('#main');

function setTitle(t) { document.title = t ? `${t} · Top 100 Egypt` : 'Top 100 Egypt'; }

async function viewHome() {
  setTitle('');
  main.innerHTML = `
  <section class="intro" id="herostage">
    <div class="intro__text">
      <p class="eyebrow">Egypt · 10 categories · 1,000 picks</p>
      <h1>The best 100 <span class="intro__of">of</span> <em>everything</em> in Egypt.</h1>
      <p class="lead">Movies, songs, places, restaurants, phones and more. Ranked, rated and ready, so every choice gets easier.</p>
      <div class="intro__cta">
        <button class="btn btn--primary btn--lg" type="button" data-action="search">${icon('search')} Search the lists</button>
        <a class="btn btn--lg" href="#/categories">Browse categories</a>
      </div>
      <ul class="tags" aria-label="Highlights"><li>Free</li><li>Offline</li><li>العربية</li><li>No account</li></ul>
    </div>
    <div class="intro__visual" aria-hidden="true">
      <div class="intro__card">
        <span class="spark spark--1"></span><span class="spark spark--2"></span><span class="spark spark--3"></span>
        <div class="mascot">
          <img src="assets/icons/mascot-body.png" alt="" width="256" height="256">
          <i class="pupil pupil--l"></i><i class="pupil pupil--r"></i>
        </div>
        <span class="sticker">Ahlan!<br>I'm Top 100</span>
        ${CATEGORIES.slice(0, 4).map((c, i) => `<span class="orbit orbit--${i}" ${catStyle(c)}>${icon(c.icon)}</span>`).join('')}
      </div>
    </div>
  </section>

  <div class="slab">
  <section class="section">
    <p class="eyebrow">Ten top 100s</p>
    <div class="section__head"><h2>Pick a category</h2><a class="link" href="#/categories">All categories ${icon('chevronRight')}</a></div>
    <div class="tiles">${CATEGORIES.map(c => tile(c)).join('')}</div>
  </section>

  <section class="section statement">
    <p class="eyebrow">Why Top 100</p>
    <p class="big scrub">Too many options, too little time. We rank the <mark>best of Egypt</mark>, from Umm Kulthum to koshary, so you spend less time searching and more time <mark>enjoying</mark>.</p>
  </section>

  <section class="section duo">
    <div class="daily" id="daily"><div class="skeleton daily__skel"></div></div>
    <div class="tot" id="tot"><div class="skeleton daily__skel"></div></div>
  </section>
  </div>

  <div class="slab slab--paper">
  <section class="section">
    <p class="eyebrow">Hall of fame</p>
    <div class="section__head"><h2>The number ones</h2></div>
    <div class="scroller" id="ones">${CATEGORIES.map(() => '<div class="card card--sm skeleton"></div>').join('')}</div>
  </section>

  <section class="section trend" aria-label="Trending this week">
    <p class="eyebrow">This week</p>
    <div class="section__head"><h2>Trending now</h2></div>
    <div class="trend__track" id="trend"></div>
  </section>

  <section class="section numbers" id="numbers" aria-label="Top 100 by the numbers"></section>
  </div>

  <div class="slab">
  <section class="section" id="recent-sec" hidden>
    <p class="eyebrow">Recently viewed</p>
    <div class="section__head"><h2>Pick up where you left off</h2></div>
    <div class="scroller" id="recent-home"></div>
  </section>

  <section class="section steps">
    <p class="eyebrow">How it works</p>
    <div class="section__head"><h2>Browse. Rate. Save.</h2><a class="link" href="#/how">Learn more ${icon('chevronRight')}</a></div>
    <ol class="steps__list">
      <li><span>01</span><h3>Browse</h3><p>Open any of the 10 categories and explore its 100 ranked picks.</p></li>
      <li><span>02</span><h3>Rate</h3><p>Give anything a score from 1 to 10 and see how it compares.</p></li>
      <li><span>03</span><h3>Save</h3><p>Heart your favourites to build your own list, even offline.</p></li>
    </ol>
  </section>
  </div>`;

  const all = await loadAll();
  const ones = $('#ones');
  if (!ones) return; // navigated away
  const firsts = all.map(list => list[0]).filter(Boolean);
  ones.innerHTML = firsts.length
    ? firsts.map(it => `<div class="ones__item"><span class="ones__cat">${icon(byId[it.cat].icon)} ${esc(byId[it.cat].name)}</span>${topCard(it, 'sm')}</div>`).join('')
    : '<p class="muted">Connect to the internet once to load the lists.</p>';
  const flat = all.flat();
  if (!flat.length) { $('#daily').remove(); $('#tot').remove(); return; }
  homeExtras.all = flat;
  renderDaily();
  renderThisOrThat();
  renderTrending();
  renderNumbers();
  renderRecentHome();
}

/* ---------- home extras ---------- */
const homeExtras = { all: [], pair: null, streak: 0, played: 0 };
// Small seeded RNG so "pick of the day" and "trending" are stable for everyone on the same day/week.
const seeded = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const dayNum = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);

function renderDaily() {
  const el = $('#daily'); if (!el) return;
  const rnd = seeded(dayNum() * 7919);
  const pool = homeExtras.all.filter(it => it.rank <= 30);
  const it = pool[Math.floor(rnd() * pool.length)];
  const c = byId[it.cat];
  const comm = community(it);
  el.setAttribute('style', `--c:${c.color}`);
  el.innerHTML = `
    <img class="daily__art" src="assets/art/${c.id}.webp" alt="" loading="lazy">
    <p class="daily__eyebrow">${icon('sparkle')} Pick of the day · ${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
    <span class="daily__cat">${icon(c.icon)} ${esc(c.name)} · #${it.rank}</span>
    <h3 class="daily__name"><a href="${itemHref(it)}">${esc(it.name)}</a></h3>
    ${ar(it.nameAr)}
    <p class="daily__desc">${esc(it.description)}</p>
    <div class="daily__foot">
      <span class="daily__score">${icon('star', 'ico--fill')} ${comm.rating.toFixed(1)} <small>${fmt(comm.votes)} votes</small></span>
      <span class="daily__btns">
        <a class="btn btn--light" href="${itemHref(it)}">Open</a>
        <button class="btn btn--glass" type="button" data-action="surprise">${icon('shuffle')} Surprise me</button>
      </span>
    </div>`;
}

function surprise() {
  const all = homeExtras.all; if (!all.length) return;
  const it = all[Math.floor(Math.random() * all.length)];
  location.hash = itemHref(it);
}

function newPair() {
  const all = homeExtras.all;
  const cats = CATEGORIES.map(c => c.id).filter(id => all.some(x => x.cat === id));
  const cat = cats[Math.floor(Math.random() * cats.length)];
  const pool = all.filter(x => x.cat === cat && x.rank <= 60);
  const a = pool[Math.floor(Math.random() * pool.length)];
  let b; do { b = pool[Math.floor(Math.random() * pool.length)]; } while (b === a && pool.length > 1);
  homeExtras.pair = { a, b, chosen: null };
}

function renderThisOrThat() {
  const el = $('#tot'); if (!el) return;
  if (!homeExtras.pair) newPair();
  const { a, b, chosen } = homeExtras.pair;
  const c = byId[a.cat];
  // Community preference from rank distance (closer ranks = closer split).
  const pa = Math.round(100 / (1 + Math.exp((a.rank - b.rank) / 14)));
  const side = (it, pct, other) => {
    const won = chosen && (it.rank < other.rank);
    return `<button class="tot__opt ${chosen ? (chosen === it ? 'is-chosen' : 'is-other') : ''}" type="button" data-tot="${it === a ? 'a' : 'b'}" ${chosen ? 'disabled' : ''}>
      <span class="tot__rank">#${it.rank}</span>
      <b>${esc(it.name)}</b>
      <small>${esc(it.meta)}</small>
      ${chosen ? `<span class="tot__bar"><i style="width:${pct}%"></i></span><span class="tot__pct">${pct}%${won ? ' · ranked higher' : ''}</span>` : ''}
    </button>`;
  };
  let verdict = '';
  if (chosen) {
    const agree = (chosen === a) === (a.rank < b.rank);
    verdict = `<p class="tot__verdict">${agree ? `${icon('check')} You agree with the Top 100!` : 'Bold pick — the list disagrees.'} <span class="muted">Streak: ${homeExtras.streak} · Played: ${homeExtras.played}</span></p>`;
  }
  el.setAttribute('style', `--c:${c.color}`);
  el.innerHTML = `
    <p class="tot__eyebrow">${icon('swords')} This or that · ${esc(c.name)}</p>
    <h3 class="tot__q">Which one is better?</h3>
    <div class="tot__pair">${side(a, pa, b)}<span class="tot__vs">VS</span>${side(b, 100 - pa, a)}</div>
    ${verdict}
    <div class="tot__foot">${chosen ? `<button class="btn" type="button" data-action="tot-next">${icon('refresh')} Next pair</button>` : `<button class="btn btn--ghost" type="button" data-action="tot-next">Skip</button>`}</div>`;
}

function chooseTot(which) {
  const p = homeExtras.pair; if (!p || p.chosen) return;
  p.chosen = which === 'a' ? p.a : p.b;
  const other = p.chosen === p.a ? p.b : p.a;
  homeExtras.played++;
  homeExtras.streak = p.chosen.rank < other.rank ? homeExtras.streak + 1 : 0;
  renderThisOrThat();
}

function renderTrending() {
  const el = $('#trend'); if (!el) return;
  const rnd = seeded(Math.floor(dayNum() / 7) * 104729);
  const pool = homeExtras.all.filter(it => it.rank <= 40);
  const picks = [];
  while (picks.length < Math.min(18, pool.length)) {
    const it = pool[Math.floor(rnd() * pool.length)];
    if (!picks.includes(it)) picks.push(it);
  }
  const chip = it => `<a class="trend__chip" href="${itemHref(it)}" style="--c:${byId[it.cat].color}"><span class="trend__ico">${icon(byId[it.cat].icon)}</span>${esc(it.name)}<small>#${it.rank}</small></a>`;
  // The list is doubled so the marquee loops seamlessly; the copy is hidden from screen readers.
  el.innerHTML = `<div class="trend__lane">${picks.map(chip).join('')}</div><div class="trend__lane" aria-hidden="true">${picks.map(chip).join('').replaceAll('<a ', '<a tabindex="-1" ')}</div>`;
}

function renderNumbers() {
  const el = $('#numbers'); if (!el) return;
  const all = homeExtras.all;
  const votes = all.reduce((s, it) => s + (it.votes || 0), 0);
  const rated = Object.keys(state.ratings).length;
  const saved = Object.keys(state.saved).length;
  const stats = [
    [all.length, 'picks ranked', 'list'],
    [CATEGORIES.length, 'categories', 'grid'],
    [votes, 'community votes', 'users'],
    [rated + saved, rated + saved ? 'ratings & saves by you' : 'rate your first pick', 'heart'],
  ];
  el.innerHTML = stats.map(([n, label, ico]) => `
    <div class="numbers__item"><span class="numbers__ico">${icon(ico)}</span><b data-count="${n}">0</b><span>${esc(label)}</span></div>`).join('');
  const nums = $$('[data-count]', el);
  const run = () => nums.forEach(b => {
    const target = +b.dataset.count, t0 = performance.now(), dur = 1100;
    const step = now => {
      const p = Math.min(1, (now - t0) / dur), v = Math.round(target * (1 - Math.pow(1 - p, 3)));
      b.textContent = v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : fmt(v);
      if (p < 1 && b.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    nums.forEach(b => { const v = +b.dataset.count; b.textContent = v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : fmt(v); });
  } else {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); run(); } }, { threshold: .4 });
    io.observe(el);
  }
}

function renderRecentHome() {
  const sec = $('#recent-sec'), el = $('#recent-home'); if (!el) return;
  const byKey = new Map(homeExtras.all.map(it => [it.key, it]));
  const items = state.recent.map(k => byKey.get(k)).filter(Boolean).slice(0, 8);
  if (!items.length) return;
  sec.hidden = false;
  el.innerHTML = items.map(it => `<div class="ones__item"><span class="ones__cat">${icon(byId[it.cat].icon)} ${esc(byId[it.cat].name)} · #${it.rank}</span>${topCard(it, 'sm')}</div>`).join('');
}

function viewCategories() {
  setTitle('Categories');
  main.innerHTML = `
  <section class="pagehead">
    <p class="eyebrow">Browse</p>
    <h1>Categories</h1>
    <p class="lead">Ten areas of everyday life, each with its own top 100.</p>
  </section>
  <div class="tiles tiles--big">${CATEGORIES.map(c => {
    const n = Object.keys(state.saved).filter(k => k.startsWith(c.id + '/')).length;
    return tile(c, n ? `${n} saved · Top 100` : 'Top 100');
  }).join('')}</div>`;
}

const catUI = { id: null, q: '', sort: 'rank', tag: '' };

async function viewCategory(id) {
  const c = byId[id];
  if (!c) return viewNotFound();
  setTitle(c.name);
  Object.assign(catUI, { id, q: '', sort: 'rank', tag: '' });

  main.innerHTML = `
  <section class="hero" ${catStyle(c)}>
    <div class="hero__text">
      <a class="crumb" href="#/categories">${icon('arrowLeft')} Categories</a>
      <h1>${icon(c.icon)} ${esc(c.name)}</h1>
      <p>${esc(c.tagline)}</p>
      <div class="hero__stats" id="cat-stats"></div>
    </div>
    <img class="hero__art" src="assets/art/${c.id}.webp" alt="" decoding="async">
  </section>
  <div class="toolbar" id="toolbar" hidden>
    <label class="field">
      ${icon('search')}
      <input id="cat-q" type="search" placeholder="Filter ${esc(c.name.toLowerCase())}…" autocomplete="off" aria-label="Filter ${esc(c.name)}">
    </label>
    <label class="field field--select">
      ${icon('sliders')}
      <select id="cat-sort" aria-label="Sort by">
        <option value="rank">Rank</option>
        <option value="rating">Top rated</option>
        <option value="votes">Most votes</option>
        <option value="az">A–Z</option>
        <option value="mine">Your ratings</option>
        <option value="saved">Saved first</option>
      </select>
    </label>
    <div class="chips" id="cat-tags" role="group" aria-label="Filter by tag"></div>
  </div>
  <div id="listing" class="listing"><div class="podium">${'<div class="card card--lg skeleton"></div>'.repeat(3)}</div></div>`;

  let list;
  try { list = await loadCat(id); } catch { $('#listing').innerHTML = errorState(); return; }
  if (catUI.id !== id || !$('#listing')) return;

  // tags by frequency
  const freq = {};
  list.forEach(it => (it.tags || []).forEach(t => { freq[t] = (freq[t] || 0) + 1; }));
  const tags = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([t]) => t);
  $('#cat-tags').innerHTML = ['All', ...tags].map(t =>
    `<button type="button" class="chip" data-tag="${t === 'All' ? '' : esc(t)}" aria-pressed="${t === 'All'}">${esc(t)}</button>`).join('');
  $('#toolbar').hidden = false;

  updateCatStats(list);
  renderListing(list);

  $('#cat-q').addEventListener('input', e => { catUI.q = e.target.value; renderListing(list); });
  $('#cat-sort').addEventListener('change', e => { catUI.sort = e.target.value; renderListing(list); });
  $('#cat-tags').addEventListener('click', e => {
    const b = e.target.closest('[data-tag]'); if (!b) return;
    catUI.tag = b.dataset.tag;
    $$('#cat-tags .chip').forEach(x => x.setAttribute('aria-pressed', x === b));
    renderListing(list);
  });
}

function updateCatStats(list) {
  const el = $('#cat-stats'); if (!el || !list) return;
  const saved = list.filter(it => state.saved[it.key]).length;
  const rated = list.filter(it => state.ratings[it.key]).length;
  el.innerHTML = `<span><b>100</b> picks</span><span><b>${saved}</b> saved</span><span><b>${rated}</b> rated by you</span>`;
}

function renderListing(list) {
  const el = $('#listing'); if (!el) return;
  const q = norm(catUI.q.trim());
  let items = list.filter(it =>
    (!catUI.tag || (it.tags || []).includes(catUI.tag)) &&
    (!q || norm([it.name, it.nameAr, it.meta, it.description, ...(it.tags || [])].join(' ')).includes(q)));

  const sorters = {
    rank: (a, b) => a.rank - b.rank,
    rating: (a, b) => b.rating - a.rating || a.rank - b.rank,
    votes: (a, b) => b.votes - a.votes,
    az: (a, b) => a.name.localeCompare(b.name),
    mine: (a, b) => (state.ratings[b.key] || 0) - (state.ratings[a.key] || 0) || a.rank - b.rank,
    saved: (a, b) => (state.saved[b.key] ? 1 : 0) - (state.saved[a.key] ? 1 : 0) || a.rank - b.rank,
  };
  items = [...items].sort(sorters[catUI.sort]);

  if (!items.length) {
    el.innerHTML = emptyState('Nothing matches', 'Try a different word or clear the filters.',
      `<button class="btn" type="button" data-action="clear-filters">Clear filters</button>`);
    return;
  }

  const plain = catUI.sort === 'rank' && !q && !catUI.tag;
  if (plain) {
    const c = byId[catUI.id];
    const stage = stageHTML(c, items);
    el.innerHTML = stage
      ? `
      <h2 class="listing__label">The top 10</h2>
      ${stage}
      <h2 class="listing__label">11 – 100</h2>
      <ol class="rows">${items.slice(10).map(it => row(it)).join('')}</ol>`
      : `
      <h2 class="sr-only">Top 3</h2>
      <div class="podium">${items.slice(0, 3).map(it => topCard(it, 'lg')).join('')}</div>
      <h2 class="listing__label">4 – 10</h2>
      <div class="grid10">${items.slice(3, 10).map(it => topCard(it, 'md')).join('')}</div>
      <h2 class="listing__label">11 – 100</h2>
      <ol class="rows">${items.slice(10).map(it => row(it)).join('')}</ol>`;
    if (stage) mountStage(el, c, items);
  } else {
    el.innerHTML = `<p class="listing__count">${items.length} of 100</p><ol class="rows">${items.map(it => row(it)).join('')}</ol>`;
  }
}

async function viewLists() {
  setTitle('My list');
  const keys = Object.keys(state.saved);
  const ratedKeys = Object.keys(state.ratings);
  main.innerHTML = `
  <section class="pagehead">
    <p class="eyebrow">Saved on this device</p>
    <h1>My list</h1>
    <p class="lead">Everything you've hearted or rated. It lives in this browser, no account needed.</p>
    <div class="pagehead__actions" id="list-actions">
      ${keys.length ? `<button class="btn" type="button" data-action="share-list">${icon('share')} Share my list</button>` : ''}
      ${keys.length || ratedKeys.length ? `<button class="btn" type="button" data-action="export-list">${icon('download')} Back up</button>` : ''}
      <button class="btn" type="button" data-action="import-list">${icon('refresh')} Restore backup</button>
      <input type="file" id="import-file" accept="application/json,.json" hidden>
      ${keys.length || ratedKeys.length ? `<button class="btn btn--ghost" type="button" data-action="clear-list">${icon('trash')} Clear all</button>` : ''}
    </div>
  </section>
  <div id="mylist" class="listing"></div>`;

  $('#import-file').addEventListener('change', e => { const f = e.target.files[0]; if (f) importBackup(f); });
  const el = $('#mylist');
  if (!keys.length && !ratedKeys.length) {
    el.innerHTML = emptyState('Your list is empty', 'Tap the heart on anything you love, or give it a rating, and it will show up here.',
      `<a class="btn btn--primary" href="#/categories">Browse categories</a>`);
    return;
  }
  const all = (await loadAll()).flat();
  if (!$('#mylist')) return;
  const find = Object.fromEntries(all.map(it => [it.key, it]));

  const savedItems = keys.map(k => find[k]).filter(Boolean).sort((a, b) => state.saved[b.key] - state.saved[a.key]);
  const ratedItems = ratedKeys.map(k => find[k]).filter(Boolean).sort((a, b) => state.ratings[b.key] - state.ratings[a.key]);

  const groups = CATEGORIES.map(c => ({ c, items: savedItems.filter(it => it.cat === c.id) })).filter(g => g.items.length);
  el.innerHTML = `
    ${groups.length ? `<h2 class="listing__label">${icon('heart')} Saved · ${savedItems.length}</h2>` +
      groups.map(g => `<h3 class="group__title" ${catStyle(g.c)}>${icon(g.c.icon)} ${esc(g.c.name)}</h3><ol class="rows">${g.items.map(it => row(it)).join('')}</ol>`).join('') : ''}
    ${ratedItems.length ? `<h2 class="listing__label">${icon('star')} Rated by you · ${ratedItems.length}</h2><ol class="rows">${ratedItems.map(it => row(it, { showCat: true })).join('')}</ol>` : ''}`;
}

function viewAbout() {
  setTitle('About us');
  const team = ['Sameh R. Bilal', 'Mohamed Faramawy', 'Amr Yasser', 'Sherif Salman', 'Ahmed Nasser', 'Abdallah Khaled', 'Mustafa Hegazi', 'Ahmed El Samahy', 'Mostafa Kamel', 'Mohamed El Tabey'];
  const initials = n => n.split(/\s+/).filter(w => /^[A-Z]/.test(w) && w.length > 2).slice(0, 2).map(w => w[0]).join('');
  main.innerHTML = `
  <section class="pagehead">
    <p class="eyebrow">About us</p>
    <h1>Who are we?</h1>
    <p class="lead">Our mission is to limit the confusion that comes with the variety of options behind every decision, by giving everyone the power to share the pros and cons of their daily choices in categories like restaurants, drinks, places and more.</p>
  </section>
  <section class="section facts">
    <div><b>2017</b><span>Started as a student project in Egypt</span></div>
    <div><b>10</b><span>Categories of everyday life</span></div>
    <div><b>1,000</b><span>Ranked picks to explore</span></div>
  </section>
  <section class="section">
    <div class="section__head"><h2>Our team</h2></div>
    <ul class="team">${team.map((n, i) => `<li><span class="avatar" ${catStyle(CATEGORIES[i % 10])}>${initials(n)}</span>${esc(n)}</li>`).join('')}</ul>
  </section>`;
}

function viewHow() {
  setTitle('How it works');
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  main.innerHTML = `
  <section class="pagehead">
    <p class="eyebrow">How it works</p>
    <h1>One list of 100 for every choice.</h1>
    <p class="lead">The Top 100 rank defines the best 100 items in each of our categories, so you can decide faster and discover more.</p>
  </section>
  <section class="section video">
    <video controls preload="none" playsinline poster="assets/art/movies.webp">
      <source src="assets/video/how-it-works.mp4" type="video/mp4">
      Your browser can't play this video.
    </video>
  </section>
  <section class="section steps">
    <ol class="steps__list steps__list--4">
      <li><span>1</span><h3>Pick a category</h3><p>Movies, series, music, books, places, restaurants, cafés, drinks, mobiles or apps.</p></li>
      <li><span>2</span><h3>Explore the ranking</h3><p>See the top 10 up front, then the full 11 to 100. Filter by tag, search or re-sort.</p></li>
      <li><span>3</span><h3>Rate from 1 to 10</h3><p>Open any pick to give it your score. Your ratings show next to the community score.</p></li>
      <li><span>4</span><h3>Build your list</h3><p>Heart the things you love. Your list is saved on this device and works offline.</p></li>
    </ol>
  </section>
  <section class="section faq">
    <div class="section__head"><h2>Good to know</h2></div>
    <details open><summary>Does it work offline?</summary><p>Yes. Top 100 is a Progressive Web App. Once loaded, every list is stored on your device, so you can browse without a connection.</p></details>
    <details><summary>How do I install it?</summary><p>${ios
      ? 'On iPhone or iPad, tap the Share button in Safari, then “Add to Home Screen”.'
      : 'Use the install button in the top bar (or your browser menu → “Install app” / “Add to Home screen”).'}</p></details>
    <details><summary>Where are my ratings stored?</summary><p>In your browser's local storage. Nothing is sent to a server and no account is needed. Clearing site data removes them.</p></details>
    <details><summary>How are the rankings made?</summary><p>Each list is an editorial ranking based on popularity and acclaim in Egypt. The community score next to each pick reflects that ranking.</p></details>
  </section>`;
}

function viewNotFound() {
  setTitle('Not found');
  main.innerHTML = emptyState('Page not found', 'That page isn’t in our top 100.', `<a class="btn btn--primary" href="#/">Go home</a>`);
}

/* ------------------------------------------------------------------ *
 * Item sheet
 * ------------------------------------------------------------------ */
const sheet = $('#sheet');
const sheetContent = $('#sheet-content');

async function openSheet(catId, rank) {
  let list;
  try { list = await loadCat(catId); } catch { toast('Couldn’t load that item.'); return; }
  const it = list.find(x => x.rank === rank);
  if (!it) { location.replace(`#/c/${catId}`); return; }
  state.sheetItem = it;
  rememberRecent(it.key);
  renderSheet(it, list);
  if (!sheet.open) sheet.showModal();
  sheetContent.focus({ preventScroll: true }); // keyboard users start inside; no ring on the close button
  sheetContent.scrollTop = 0;
}

function renderSheet(it, list) {
  const c = byId[it.cat];
  const mineVal = state.ratings[it.key] || 0;
  const saved = !!state.saved[it.key];
  const prev = list[it.rank - 2], next = list[it.rank];
  sheetContent.innerHTML = `
    <header class="sheet__head" ${catStyle(c)}>
      <img class="sheet__art" src="assets/art/${c.id}.webp" alt="">
      <div class="sheet__top">
        <span class="sheet__badge">${icon(c.icon)} #${it.rank} in ${esc(c.name)}</span>
        <button class="iconbtn iconbtn--onc" type="button" data-action="close-sheet" aria-label="Close">${icon('x')}</button>
      </div>
      <h2 id="sheet-title">${esc(it.name)}</h2>
      ${ar(it.nameAr)}
      <p class="sheet__meta">${esc(it.meta)}</p>
    </header>
    <div class="sheet__body">
      <p class="sheet__desc">${esc(it.description)}</p>
      ${(it.tags || []).length ? `<div class="chips chips--static">${it.tags.map(t => `<span class="chip">${esc(t)}</span>`).join('')}</div>` : ''}
      <div class="scores">
        <div><span class="scores__big" id="comm-val">${community(it).rating.toFixed(1)}</span><span class="scores__label" id="comm-label">Community · ${fmt(community(it).votes)} votes${mineVal ? ' incl. yours' : ''}</span></div>
        <div><span class="scores__big" id="mine-val">${mineVal || '–'}</span><span class="scores__label">Your rating</span></div>
      </div>
      <fieldset class="rate">
        <legend>Rate it</legend>
        <div class="rate__stars" id="rate-stars">
          ${Array.from({ length: 10 }, (_, i) => i + 1).map(v =>
            `<button type="button" data-rate="${v}" aria-label="Rate ${v} out of 10" aria-pressed="${v === mineVal}" class="${v <= mineVal ? 'on' : ''}">${icon('star')}<span>${v}</span></button>`).join('')}
        </div>
      </fieldset>
      <div class="sheet__actions">
        <button class="btn ${saved ? 'btn--on' : 'btn--primary'}" type="button" data-save="${esc(it.key)}" aria-pressed="${saved}">${icon('heart')} <span>${saved ? 'Saved' : 'Save to My list'}</span></button>
        <button class="btn" type="button" data-action="share-item">${icon('share')} Share</button>
      </div>
      <div class="extlinks">
        <p class="extlinks__label">Find it</p>
        <div class="extlinks__row">${(LINKS[it.cat]?.(it) || []).map(([label, ico, href]) =>
          `<a class="btn btn--ghost btn--sm" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${icon(ico)} ${esc(label)}</a>`).join('')}</div>
      </div>
      <nav class="sheet__nav" aria-label="Neighbouring picks">
        ${prev ? `<a class="btn btn--ghost" href="${itemHref(prev)}" data-replace>${icon('chevronLeft')} #${prev.rank}</a>` : '<span></span>'}
        ${next ? `<a class="btn btn--ghost" href="${itemHref(next)}" data-replace>#${next.rank} ${icon('chevronRight')}</a>` : '<span></span>'}
      </nav>
    </div>`;
}

function closeSheet() {
  if (!sheet.open) return;
  sheet.close();
}

sheet.addEventListener('close', () => {
  state.sheetItem = null;
  const r = route();
  if (r.parts[0] === 'c' && r.parts[2]) location.replace(`#/c/${r.parts[1]}`);
});
sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); }); // backdrop

/* ------------------------------------------------------------------ *
 * Search palette
 * ------------------------------------------------------------------ */
const palette = $('#palette');
const pInput = $('#palette-input');
const pResults = $('#palette-results');
let index = null, active = 0;

async function openPalette() {
  if (!palette.open) palette.showModal();
  pInput.value = '';
  pInput.focus();
  renderPalette('');
  if (!index) {
    const all = (await loadAll()).flat();
    index = all.map(it => ({ it, name: norm(it.name), arn: norm(it.nameAr), rest: norm([it.meta, ...(it.tags || [])].join(' ')) }));
    renderPalette(pInput.value);
  }
}

function renderPalette(raw) {
  const q = norm(raw.trim());
  active = 0;
  const resultItem = (it, i) => {
    const c = byId[it.cat];
    return `<li><a href="${itemHref(it)}" role="option" class="${i === 0 ? 'active' : ''}" ${catStyle(c)}>
      <span class="palette__ico">${icon(c.icon)}</span>
      <span class="palette__text"><b>${esc(it.name)}</b> ${ar(it.nameAr)}<small>#${it.rank} in ${esc(c.name)} · ${esc(it.meta)}</small></span>
      ${score(it)}</a></li>`;
  };
  if (!q) {
    const byKey = index ? new Map(index.map(e => [e.it.key, e.it])) : null;
    const recent = byKey ? state.recent.map(k => byKey.get(k)).filter(Boolean) : [];
    pResults.innerHTML = `
      ${recent.length ? `<div class="palette__head"><p class="palette__label">Recently viewed</p><button type="button" class="palette__clear" data-action="clear-recent">Clear</button></div>
        <ul class="palette__list" role="listbox">${recent.map(resultItem).join('')}</ul>` : ''}
      <p class="palette__label">Jump to a category</p>
      <div class="palette__cats">${CATEGORIES.map(c => `<a href="#/c/${c.id}" ${catStyle(c)}>${icon(c.icon)}${esc(c.name)}</a>`).join('')}</div>`;
    return;
  }
  if (!index) { pResults.innerHTML = '<p class="palette__label">Loading lists…</p>'; return; }
  const cats = CATEGORIES.filter(c => norm(c.name).includes(q) || c.id.includes(q) || norm(c.singular).includes(q));
  const hits = [];
  for (const e of index) {
    let s = 0;
    if (e.name.startsWith(q) || e.arn.startsWith(q)) s = 3;
    else if (e.name.includes(q) || e.arn.includes(q)) s = 2;
    else if (e.rest.includes(q)) s = 1;
    if (s) hits.push([s, e.it]);
  }
  hits.sort((a, b) => b[0] - a[0] || a[1].rank - b[1].rank);
  const top = hits.slice(0, 40);
  const catHtml = cats.length
    ? `<p class="palette__label">Categories</p><div class="palette__cats">${cats.map(c => `<a href="#/c/${c.id}" ${catStyle(c)}>${icon(c.icon)}${esc(c.name)}</a>`).join('')}</div>` : '';
  pResults.innerHTML = catHtml + (top.length
    ? `<p class="palette__label">${hits.length} result${hits.length > 1 ? 's' : ''}</p><ul class="palette__list" role="listbox">${top.map(([, it], i) => resultItem(it, i)).join('')}</ul>`
    : (cats.length ? '' : `<p class="palette__label">No matches for “${esc(raw.trim())}”</p>`));
}

pInput.addEventListener('input', () => renderPalette(pInput.value));
pInput.addEventListener('keydown', e => {
  const links = $$('.palette__list a', pResults);
  if (!links.length) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    links[active]?.classList.remove('active');
    active = (active + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
    links[active].classList.add('active');
    links[active].scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Enter') {
    e.preventDefault();
    links[active]?.click();
  }
});
pResults.addEventListener('click', e => { if (e.target.closest('a')) palette.close(); });
palette.addEventListener('click', e => { if (e.target === palette) palette.close(); });

/* ------------------------------------------------------------------ *
 * Saving & rating
 * ------------------------------------------------------------------ */
function toggleSave(key) {
  const on = !state.saved[key];
  if (on) state.saved[key] = Date.now(); else delete state.saved[key];
  store.set('saved', state.saved);
  $$(`[data-save="${CSS.escape(key)}"]`).forEach(b => {
    b.setAttribute('aria-pressed', on);
    if (b.classList.contains('btn')) {
      b.classList.toggle('btn--on', on); b.classList.toggle('btn--primary', !on);
      b.querySelector('span').textContent = on ? 'Saved' : 'Save to My list';
    } else {
      b.setAttribute('aria-label', b.getAttribute('aria-label').replace(/^(Remove from|Save to)/, on ? 'Remove from' : 'Save to'));
    }
  });
  toast(on ? 'Saved to My list' : 'Removed from My list', on ? { label: 'View', href: '#/lists' } : null);
  refreshStats();
  refreshStage(key);
}

function setRating(v) {
  const it = state.sheetItem; if (!it) return;
  const cur = state.ratings[it.key];
  if (cur === v) delete state.ratings[it.key]; else state.ratings[it.key] = v;
  store.set('ratings', state.ratings);
  const val = state.ratings[it.key] || 0;
  $$('#rate-stars button').forEach(b => {
    const n = +b.dataset.rate;
    b.classList.toggle('on', n <= val);
    b.setAttribute('aria-pressed', n === val);
  });
  $('#mine-val').textContent = val || '–';
  const comm = community(it);
  $('#comm-val').textContent = comm.rating.toFixed(1);
  $('#comm-label').textContent = `Community · ${fmt(comm.votes)} votes${val ? ' incl. yours' : ''}`;
  // update visible list rows/cards for this item
  $$(`[data-save="${CSS.escape(it.key)}"]`).forEach(b => {
    const host = b.closest('.row__end, .card'); if (!host) return;
    const holder = host.classList.contains('card') ? host.querySelector('.card__foot') : host;
    holder.querySelector('[data-score]').textContent = comm.rating.toFixed(1);
    const votes = holder.querySelector('.card__votes');
    if (votes) votes.textContent = `${fmt(comm.votes)} votes`;
    holder.querySelector('.mine')?.remove();
    if (val) holder.querySelector('.score').insertAdjacentHTML(host.classList.contains('card') ? 'afterend' : 'beforebegin', mine(it));
  });
  refreshStage(it.key);
  refreshStats();
}

function refreshStats() {
  if (catUI.id && $('#cat-stats')) loadCat(catUI.id).then(updateCatStats).catch(() => {});
}

/* ------------------------------------------------------------------ *
 * Sharing
 * ------------------------------------------------------------------ */
async function share(data) {
  try {
    if (navigator.share) { await navigator.share(data); return; }
    await navigator.clipboard.writeText([data.text, data.url].filter(Boolean).join('\n'));
    toast('Copied to clipboard');
  } catch (err) {
    if (err?.name !== 'AbortError') toast('Sharing isn’t available here');
  }
}

async function shareList() {
  const all = (await loadAll()).flat();
  const find = Object.fromEntries(all.map(it => [it.key, it]));
  const lines = Object.keys(state.saved).map(k => find[k]).filter(Boolean)
    .map(it => `• ${it.name} (#${it.rank} ${byId[it.cat].name})`);
  share({ title: 'My Top 100 list', text: `My Top 100 Egypt list:\n${lines.join('\n')}`, url: location.href.split('#')[0] });
}

/* Backup / restore — replaces the old account login as a way to move your list between devices. */
function exportBackup() {
  const data = { app: 'top100-egypt', version: 1, exportedAt: new Date().toISOString(), saved: state.saved, ratings: state.ratings };
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `top100-my-list-${new Date().toISOString().slice(0, 10)}.json` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('Backup downloaded');
}

async function importBackup(file) {
  try {
    const data = JSON.parse(await file.text());
    if (data?.app !== 'top100-egypt' || typeof data.saved !== 'object' || typeof data.ratings !== 'object') throw new Error('bad file');
    const clean = (obj, ok) => Object.fromEntries(Object.entries(obj || {}).filter(([k, v]) => /^[a-z]+\/[\w؀-ۿ-]+$/.test(k) && ok(v)));
    const saved = clean(data.saved, v => Number.isFinite(v));
    const ratings = clean(data.ratings, v => Number.isInteger(v) && v >= 1 && v <= 10);
    state.saved = { ...state.saved, ...saved };
    state.ratings = { ...state.ratings, ...ratings };
    store.set('saved', state.saved); store.set('ratings', state.ratings);
    state.view = null; render();
    toast(`Restored ${Object.keys(saved).length} saved and ${Object.keys(ratings).length} rated`);
  } catch {
    toast('That file isn’t a Top 100 backup');
  }
}

/* ------------------------------------------------------------------ *
 * Toasts
 * ------------------------------------------------------------------ */
function toast(msg, action = null, ms = 3200) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span>${esc(msg)}</span>${action ? (action.href
    ? `<a href="${action.href}">${esc(action.label)}</a>`
    : `<button type="button">${esc(action.label)}</button>`) : ''}`;
  if (action?.onClick) el.querySelector('button').addEventListener('click', () => { action.onClick(); el.remove(); });
  el.querySelector('a')?.addEventListener('click', () => el.remove());
  const host = $('#toasts');
  while (host.children.length > 2) host.firstChild.remove();
  host.append(el);
  if (ms) setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, ms);
  return el;
}

/* ------------------------------------------------------------------ *
 * Theme
 * ------------------------------------------------------------------ */
const mq = matchMedia('(prefers-color-scheme: dark)');
const isDark = () => (document.documentElement.dataset.theme || (mq.matches ? 'dark' : 'light')) === 'dark';
function paintThemeBtn() {
  const b = $('[data-action="theme"]');
  b.innerHTML = icon(isDark() ? 'sun' : 'moon');
  b.setAttribute('aria-label', isDark() ? 'Switch to light mode' : 'Switch to dark mode');
  $('meta[name="theme-color"]').content = isDark() ? '#151313' : '#e34b2a';
}
function toggleTheme() {
  const next = isDark() ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  store.set('theme', next); try { localStorage.setItem('t100:theme', next); } catch {}
  paintThemeBtn();
}
mq.addEventListener('change', paintThemeBtn);

/* ------------------------------------------------------------------ *
 * Router
 * ------------------------------------------------------------------ */
function route() {
  const h = location.hash.replace(/^#\/?/, '');
  return { parts: h.split('?')[0].split('/').filter(Boolean).map(decodeURIComponent) };
}

async function render() {
  const { parts } = route();
  const [a, b, c] = parts;
  const sig = a === 'c' ? `c/${b}` : (a || 'home');

  if (sig !== state.view) {
    state.view = sig;
    if (palette.open) palette.close();
    if (sheet.open && !(a === 'c' && c)) sheet.close();
    catUI.id = null;
    window.scrollTo({ top: 0 });
    $$('[data-nav]').forEach(l => {
      const on = l.dataset.nav === (a === 'c' ? 'categories' : (a || 'home'));
      l.classList.toggle('on', on);
      if (on) l.setAttribute('aria-current', 'page'); else l.removeAttribute('aria-current');
    });
    switch (a) {
      case undefined: await viewHome(); break;
      case 'categories': viewCategories(); break;
      case 'c': await viewCategory(b); break;
      case 'lists': await viewLists(); break;
      case 'about': viewAbout(); break;
      case 'how': viewHow(); break;
      default: viewNotFound();
    }
  }

  if (a === 'c' && c && byId[b]) openSheet(b, parseInt(c, 10));
  else if (sheet.open) sheet.close();
}

window.addEventListener('hashchange', render);

/* ------------------------------------------------------------------ *
 * Global events
 * ------------------------------------------------------------------ */
document.addEventListener('click', async e => {
  const save = e.target.closest('[data-save]');
  if (save) { e.preventDefault(); toggleSave(save.dataset.save); return; }

  const rate = e.target.closest('[data-rate]');
  if (rate) { setRating(+rate.dataset.rate); return; }

  const rep = e.target.closest('a[data-replace]');
  if (rep) { e.preventDefault(); location.replace(rep.getAttribute('href')); return; }

  const tot = e.target.closest('[data-tot]');
  if (tot) { chooseTot(tot.dataset.tot); return; }

  const act = e.target.closest('[data-action]');
  if (!act) return;
  switch (act.dataset.action) {
    case 'search': openPalette(); break;
    case 'surprise': surprise(); break;
    case 'tot-next': newPair(); renderThisOrThat(); break;
    case 'theme': toggleTheme(); break;
    case 'close-sheet': closeSheet(); break;
    case 'install': promptInstall(); break;
    case 'retry': state.view = null; render(); break;
    case 'clear-filters':
      Object.assign(catUI, { q: '', tag: '', sort: 'rank' });
      $('#cat-q').value = ''; $('#cat-sort').value = 'rank';
      $$('#cat-tags .chip').forEach((x, i) => x.setAttribute('aria-pressed', i === 0));
      renderListing(await loadCat(catUI.id));
      break;
    case 'share-item': {
      const it = state.sheetItem; if (!it) break;
      share({ title: it.name, text: `${it.name} is #${it.rank} in Top 100 ${byId[it.cat].name} Egypt`, url: location.href });
      break;
    }
    case 'share-list': shareList(); break;
    case 'clear-recent': state.recent = []; store.set('recent', []); renderPalette(''); pInput.focus(); break;
    case 'export-list': exportBackup(); break;
    case 'import-list': $('#import-file')?.click(); break;
    case 'clear-list':
      if (confirm('Remove all saved items and your ratings from this device?')) {
        state.saved = {}; state.ratings = {};
        store.set('saved', {}); store.set('ratings', {});
        state.view = null; render();
        toast('My list cleared');
      }
      break;
  }
});

document.addEventListener('keydown', e => {
  const typing = /input|textarea|select/i.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
  if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) {
    e.preventDefault(); openPalette();
  }
  if (sheet.open && !typing && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    const it = state.sheetItem; if (!it) return;
    const n = it.rank + (e.key === 'ArrowRight' ? 1 : -1);
    if (n >= 1 && n <= 100) location.replace(`#/c/${it.cat}/${n}`);
  }
});

/* ------------------------------------------------------------------ *
 * PWA: install, service worker, connectivity
 * ------------------------------------------------------------------ */
let deferredInstall = null;
const installBtn = $('[data-action="install"]');
installBtn.innerHTML = icon('download');
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; installBtn.hidden = false; });
window.addEventListener('appinstalled', () => { installBtn.hidden = true; deferredInstall = null; toast('Top 100 installed'); });
async function promptInstall() {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  await deferredInstall.userChoice;
  deferredInstall = null; installBtn.hidden = true;
}

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('sw.js');
      const offerUpdate = w => toast('A new version is available', { label: 'Reload', onClick: () => w.postMessage('skipWaiting') }, 0);
      if (reg.waiting && navigator.serviceWorker.controller) offerUpdate(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w?.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) offerUpdate(w);
        });
      });
      let reloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded) { reloaded = true; location.reload(); } });
    } catch { /* SW unsupported in this context */ }
  });
}

window.addEventListener('offline', () => toast('You’re offline. Saved lists still work.'));
window.addEventListener('online', () => toast('Back online'));

/* ------------------------------------------------------------------ *
 * Boot
 * ------------------------------------------------------------------ */
$$('[data-ico]').forEach(s => { s.outerHTML = icon(s.dataset.ico); });
$('.searchbtn__ico').outerHTML = icon('search');
$('.palette__ico').outerHTML = icon('search');
$$('[data-year]').forEach(s => { s.textContent = new Date().getFullYear(); });
paintThemeBtn();
initMotion();
render();
