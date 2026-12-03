import { CATEGORIES, byId } from './categories.js';
import { icon } from './icons.js';
import { initStages, stageHTML, mountStage, refreshStage } from './stages.js';
import { initMotion } from './motion.js';
import { t, tag, isAr, setLang, applyLang, locale, CAT_AR } from './i18n.js';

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
        .map(x => ({ ...x, cat: id, key: `${id}/${slug(x.name)}` }))
        .map(x => (knownItems.set(x.key, x), x)))
      .catch(err => { delete cache[id]; throw err; });
  }
  return cache[id];
}
const loadAll = () => Promise.all(CATEGORIES.map(c => loadCat(c.id).catch(() => [])));

/* ------------------------------------------------------------------ *
 * Small UI pieces
 * ------------------------------------------------------------------ */
const catStyle = c => `style="--c:${c.color}"`;
// Language-aware names: in Arabic the Arabic name leads and the English one follows.
const cn = c => (isAr() ? CAT_AR[c.id].name : c.name);
const cTag = c => (isAr() ? CAT_AR[c.id].tagline : c.tagline);
const cBlurb = c => (isAr() ? CAT_AR[c.id].blurb : c.blurb);
const nm = it => (isAr() ? (it.nameAr || it.name) : it.name);
const en = () => (isAr() ? ' lang="en" dir="ltr"' : '');
const ar = s => s ? `<span class="ar" lang="ar" dir="rtl">${esc(s)}</span>` : '';
const subName = it => (isAr() ? (it.nameAr ? `<span class="ar" lang="en" dir="ltr">${esc(it.name)}</span>` : '') : ar(it.nameAr));
const score = it => `<span class="score" title="${t('Community rating')}">${icon('star', 'ico--fill')}<span data-score>${community(it).rating.toFixed(1)}</span></span>`;
const mine = it => state.ratings[it.key] ? `<span class="mine" title="${t('Your rating')}">${t('You {n}', { n: state.ratings[it.key] })}</span>` : '';
const heartBtn = it => {
  const on = !!state.saved[it.key];
  return `<button class="heart" type="button" data-save="${esc(it.key)}" aria-pressed="${on}" aria-label="${esc(t(on ? 'Remove from My list: {name}' : 'Save to My list: {name}', { name: nm(it) }))}">${icon('heart')}</button>`;
};
const itemHref = it => `#/c/${it.cat}/${it.rank}`;
/* Item thumbnail: the Wikipedia/Wikimedia image when we have one, over an initials tile
   (also the fallback if the image fails to load). Logos and phones are shown whole. */
const hueOf = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) % 360; };
const initialsOf = s => String(s).replace(/\(.*?\)/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const CONTAIN = new Set(['apps', 'mobiles']);
const thumb = (it, cls = '') => `<span class="thumb ${cls}${CONTAIN.has(it.cat) ? ' thumb--contain' : ''}" style="--h:${hueOf(it.name)}" aria-hidden="true"><span class="thumb__txt">${esc(initialsOf(it.name))}</span>${it.img ? `<img src="${esc(it.img)}" alt="" loading="lazy" decoding="async" crossorigin="anonymous" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span>`;
initStages({ esc, icon, fmt, ar, subName, heartBtn, itemHref, community, state, thumb, t, nm, cn, en, isAr, tag });

function row(it, { showCat = false } = {}) {
  const c = byId[it.cat];
  return `<li class="row" ${catStyle(c)}>
    <span class="row__rank">${it.rank}</span>
    ${thumb(it, 'thumb--row')}
    <div class="row__main">
      <a class="row__link" href="${itemHref(it)}">${esc(nm(it))}</a>
      ${subName(it)}
      <div class="row__meta">${showCat ? `<span class="pill" ${catStyle(c)}>${esc(cn(c))}</span>` : ''}<span${en()}>${esc(it.meta)}</span></div>
    </div>
    <div class="row__end">${mine(it)}${score(it)}${heartBtn(it)}</div>
  </li>`;
}

function topCard(it, size) {
  const c = byId[it.cat];
  return `<article class="card card--${size}" ${catStyle(c)}>
    <div class="card__lead"><span class="card__rank" aria-label="${t('Rank {n}', { n: it.rank })}">${it.rank}</span>${thumb(it, 'thumb--card')}</div>
    ${heartBtn(it)}
    <h3 class="card__name"><a href="${itemHref(it)}">${esc(nm(it))}</a></h3>
    ${subName(it)}
    <p class="card__meta"><span${en()}>${esc(it.meta)}</span></p>
    ${size !== 'sm' ? `<p class="card__desc"${en()}>${esc(it.description)}</p>` : ''}
    <div class="card__foot">${score(it)}${mine(it)}<span class="card__votes">${fmt(community(it).votes)} ${t('votes')}</span></div>
  </article>`;
}

function tile(c, extra = '') {
  return `<a class="tile" href="#/c/${c.id}" ${catStyle(c)}>
    <span class="tile__ico">${icon(c.icon)}</span>
    <span class="tile__name">${esc(cn(c))}</span>
    <span class="tile__blurb">${esc(cBlurb(c))}</span>
    <img class="tile__art" src="assets/art/${c.id}.webp" alt="" loading="lazy" decoding="async">
    <span class="tile__more">${extra || t('Top 100')} ${icon('arrowRight')}</span>
  </a>`;
}

function emptyState(title, body, cta = '') {
  return `<div class="empty"><img src="assets/icons/logo.png" alt="" width="88" height="88"><h3>${title}</h3><p>${body}</p>${cta}</div>`;
}

function errorState() {
  return emptyState(t('Couldn’t load this list'), t('Check your connection and try again. Lists you’ve opened before work offline.'),
    `<button class="btn btn--primary" type="button" data-action="retry">${icon('refresh')} ${t('Try again')}</button>`);
}

/* ------------------------------------------------------------------ *
 * Views
 * ------------------------------------------------------------------ */
const main = $('#main');

/* Title + description + share tags for the current view (used by the browser, share sheets and bookmarks). */
const DEFAULT_DESC = () => t('Movies, songs, places, restaurants, phones and more. Ranked, rated and ready, so every choice gets easier.');
function setMeta(name, value, attr = 'name') {
  let m = document.head.querySelector(`meta[${attr}="${name}"]`);
  if (!m) { m = document.createElement('meta'); m.setAttribute(attr, name); document.head.append(m); }
  m.setAttribute('content', value);
}
function setTitle(x, desc, image) {
  document.title = x ? `${x} · ${t('Top 100 Egypt')}` : `${t('Top 100 Egypt')} · ${t('The best 100 of everything in Egypt')}`;
  const d = desc || DEFAULT_DESC();
  setMeta('description', d);
  setMeta('og:title', document.title, 'property');
  setMeta('og:description', d, 'property');
  setMeta('og:url', location.href, 'property');
  setMeta('og:locale', isAr() ? 'ar_EG' : 'en_US', 'property');
  setMeta('twitter:title', document.title);
  setMeta('twitter:description', d);
  const img = image || new URL('assets/social/og-image.jpg', location.href).href;
  setMeta('og:image', img, 'property');
  setMeta('twitter:image', img);
}

async function viewHome() {
  setTitle('');
  main.innerHTML = `
  <section class="intro" id="herostage">
    <div class="intro__text">
      <p class="eyebrow">${t('Egypt · 10 categories · 1,000 picks')}</p>
      <h1>${t('The best 100 <span class="intro__of">of</span> <em>everything</em> in Egypt.')}</h1>
      <p class="lead">${t('Movies, songs, places, restaurants, phones and more. Ranked, rated and ready, so every choice gets easier.')}</p>
      <div class="intro__cta">
        <button class="btn btn--primary btn--lg" type="button" data-action="search">${icon('search')} ${t('Search the lists')}</button>
        <a class="btn btn--lg" href="#/categories">${t('Browse categories')}</a>
      </div>
      <ul class="tags" aria-label="${t('Highlights')}"><li>${t('Free')}</li><li>${t('Offline')}</li><li>${isAr() ? 'English' : 'العربية'}</li><li>${t('No account')}</li></ul>
    </div>
    <div class="intro__visual" aria-hidden="true">
      <div class="intro__card">
        <span class="spark spark--1"></span><span class="spark spark--2"></span><span class="spark spark--3"></span>
        <div class="mascot">
          <img src="assets/icons/mascot-body.png" alt="" width="256" height="256">
          <i class="pupil pupil--l"></i><i class="pupil pupil--r"></i>
        </div>
        <span class="sticker">${t("Ahlan!<br>I'm Top 100")}</span>
        ${CATEGORIES.slice(0, 4).map((c, i) => `<span class="orbit orbit--${i}" ${catStyle(c)}>${icon(c.icon)}</span>`).join('')}
      </div>
    </div>
  </section>

  <div class="slab">
  <section class="section">
    <p class="eyebrow">${t('Ten top 100s')}</p>
    <div class="section__head"><h2>${t('Pick a category')}</h2><a class="link" href="#/categories">${t('All categories')} ${icon('chevronRight')}</a></div>
    <div class="tiles">${CATEGORIES.map(c => tile(c)).join('')}</div>
  </section>

  <section class="section statement">
    <p class="eyebrow">${t('Why Top 100')}</p>
    <p class="big scrub">${t('Too many options, too little time. We rank the <mark>best of Egypt</mark>, from Umm Kulthum to koshary, so you spend less time searching and more time <mark>enjoying</mark>.')}</p>
  </section>

  <section class="section duo">
    <div class="daily" id="daily"><div class="skeleton daily__skel"></div></div>
    <div class="tot" id="tot"><div class="skeleton daily__skel"></div></div>
  </section>
  </div>

  <div class="slab slab--paper">
  <section class="section">
    <p class="eyebrow">${t('Hall of fame')}</p>
    <div class="section__head"><h2>${t('The number ones')}</h2></div>
    <div class="scroller" id="ones">${CATEGORIES.map(() => '<div class="card card--sm skeleton"></div>').join('')}</div>
  </section>

  <section class="section trend" aria-label="${t('Trending this week')}">
    <p class="eyebrow">${t('This week')}</p>
    <div class="section__head"><h2>${t('Trending now')}</h2></div>
    <div class="trend__track" id="trend"></div>
  </section>

  <section class="section numbers" id="numbers" aria-label="${t('Top 100 by the numbers')}"></section>
  </div>

  <div class="slab">
  <section class="section" id="recent-sec" hidden>
    <p class="eyebrow">${t('Recently viewed')}</p>
    <div class="section__head"><h2>${t('Pick up where you left off')}</h2></div>
    <div class="scroller" id="recent-home"></div>
  </section>

  <section class="section steps">
    <p class="eyebrow">${t('How it works')}</p>
    <div class="section__head"><h2>${t('Browse. Rate. Save.')}</h2><a class="link" href="#/how">${t('Learn more')} ${icon('chevronRight')}</a></div>
    <ol class="steps__list">
      <li><span>01</span><h3>${t('Browse')}</h3><p>${t('Open any of the 10 categories and explore its 100 ranked picks.')}</p></li>
      <li><span>02</span><h3>${t('Rate')}</h3><p>${t('Give anything a score from 1 to 10 and see how it compares.')}</p></li>
      <li><span>03</span><h3>${t('Save')}</h3><p>${t('Heart your favourites to build your own list, even offline.')}</p></li>
    </ol>
  </section>
  </div>`;

  const all = await loadAll();
  const ones = $('#ones');
  if (!ones) return; // navigated away
  const firsts = all.map(list => list[0]).filter(Boolean);
  ones.innerHTML = firsts.length
    ? firsts.map(it => `<div class="ones__item"><span class="ones__cat">${icon(byId[it.cat].icon)} ${esc(cn(byId[it.cat]))}</span>${topCard(it, 'sm')}</div>`).join('')
    : `<p class="muted">${t('Connect to the internet once to load the lists.')}</p>`;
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
    ${it.img ? thumb(it, 'thumb--daily') : `<img class="daily__art" src="assets/art/${c.id}.webp" alt="" loading="lazy">`}
    <p class="daily__eyebrow">${icon('sparkle')} ${t('Pick of the day')} · ${new Date().toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long', numberingSystem: 'latn' })}</p>
    <span class="daily__cat">${icon(c.icon)} ${esc(cn(c))} · #${it.rank}</span>
    <h3 class="daily__name"><a href="${itemHref(it)}">${esc(nm(it))}</a></h3>
    ${subName(it)}
    <p class="daily__desc"${en()}>${esc(it.description)}</p>
    <div class="daily__foot">
      <span class="daily__score">${icon('star', 'ico--fill')} ${comm.rating.toFixed(1)} <small>${fmt(comm.votes)} ${t('votes')}</small></span>
      <span class="daily__btns">
        <a class="btn btn--light" href="${itemHref(it)}">${t('Open')}</a>
        <button class="btn btn--glass" type="button" data-action="surprise">${icon('shuffle')} ${t('Surprise me')}</button>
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
      <b>${esc(nm(it))}</b>
      <small><span${en()}>${esc(it.meta)}</span></small>
      ${chosen ? `<span class="tot__bar"><i style="width:${pct}%"></i></span><span class="tot__pct">${pct}%${won ? ' · ' + t('ranked higher') : ''}</span>` : ''}
    </button>`;
  };
  let verdict = '';
  if (chosen) {
    const agree = (chosen === a) === (a.rank < b.rank);
    verdict = `<p class="tot__verdict">${agree ? `${icon('check')} ${t('You agree with the Top 100!')}` : t('Bold pick — the list disagrees.')} <span class="muted">${t('Streak: {s} · Played: {p}', { s: homeExtras.streak, p: homeExtras.played })}</span></p>`;
  }
  el.setAttribute('style', `--c:${c.color}`);
  el.innerHTML = `
    <p class="tot__eyebrow">${icon('swords')} ${t('This or that')} · ${esc(cn(c))}</p>
    <h3 class="tot__q">${t('Which one is better?')}</h3>
    <div class="tot__pair">${side(a, pa, b)}<span class="tot__vs">${t('VS')}</span>${side(b, 100 - pa, a)}</div>
    ${verdict}
    <div class="tot__foot">${chosen ? `<button class="btn" type="button" data-action="tot-next">${icon('refresh')} ${t('Next pair')}</button>` : `<button class="btn btn--ghost" type="button" data-action="tot-next">${t('Skip')}</button>`}</div>`;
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
  const chip = it => `<a class="trend__chip" href="${itemHref(it)}" style="--c:${byId[it.cat].color}"><span class="trend__ico">${icon(byId[it.cat].icon)}</span>${esc(nm(it))}<small>#${it.rank}</small></a>`;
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
    [all.length, t('picks ranked'), 'list'],
    [CATEGORIES.length, t('categories'), 'grid'],
    [votes, t('community votes'), 'users'],
    [rated + saved, t(rated + saved ? 'ratings & saves by you' : 'rate your first pick'), 'heart'],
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
  el.innerHTML = items.map(it => `<div class="ones__item"><span class="ones__cat">${icon(byId[it.cat].icon)} ${esc(cn(byId[it.cat]))} · #${it.rank}</span>${topCard(it, 'sm')}</div>`).join('');
}

const catUI = { id: null, q: '', sort: 'rank', tag: '' };

async function viewCategory(id) {
  const c = byId[id];
  if (!c) return viewNotFound();
  setTitle(cn(c), cTag(c) + ' · ' + cBlurb(c));
  Object.assign(catUI, { id, q: '', sort: 'rank', tag: '' });

  main.innerHTML = `
  <section class="hero" ${catStyle(c)}>
    <div class="hero__text">
      <a class="crumb" href="#/categories">${icon('arrowLeft')} ${t('Categories')}</a>
      <h1>${icon(c.icon)} ${esc(cn(c))}</h1>
      <p>${esc(cTag(c))}</p>
      <div class="hero__stats" id="cat-stats"></div>
    </div>
    <img class="hero__art" src="assets/art/${c.id}.webp" alt="" decoding="async">
  </section>
  <div class="toolbar" id="toolbar" hidden>
    <label class="field">
      ${icon('search')}
      <input id="cat-q" type="search" placeholder="${esc(t('Filter {cat}…', { cat: isAr() ? cn(c) : c.name.toLowerCase() }))}" autocomplete="off" aria-label="${esc(t('Filter {cat}', { cat: cn(c) }))}">
    </label>
    <label class="field field--select">
      ${icon('sliders')}
      <select id="cat-sort" aria-label="${t('Sort by')}">
        <option value="rank">${t('Rank')}</option>
        <option value="rating">${t('Top rated')}</option>
        <option value="votes">${t('Most votes')}</option>
        <option value="az">${t('A–Z')}</option>
        <option value="mine">${t('Your ratings')}</option>
        <option value="saved">${t('Saved first')}</option>
      </select>
    </label>
    <div class="chips" id="cat-tags" role="group" aria-label="${t('Filter by tag')}"></div>
  </div>
  <div id="listing" class="listing"><div class="podium">${'<div class="card card--lg skeleton"></div>'.repeat(3)}</div></div>`;

  let list;
  try { list = await loadCat(id); } catch { $('#listing').innerHTML = errorState(); return; }
  if (catUI.id !== id || !$('#listing')) return;

  // tags by frequency
  const freq = {};
  list.forEach(it => (it.tags || []).forEach(t => { freq[t] = (freq[t] || 0) + 1; }));
  const tags = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([t]) => t);
  $('#cat-tags').innerHTML = ['All', ...tags].map(g =>
    `<button type="button" class="chip" data-tag="${g === 'All' ? '' : esc(g)}" aria-pressed="${g === 'All'}">${esc(g === 'All' ? t('All') : tag(g))}</button>`).join('');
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
  el.innerHTML = `<span>${t('<b>100</b> picks')}</span><span>${t('<b>{n}</b> saved', { n: saved })}</span><span>${t('<b>{n}</b> rated by you', { n: rated })}</span>`;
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
    az: (a, b) => nm(a).localeCompare(nm(b), locale()),
    mine: (a, b) => (state.ratings[b.key] || 0) - (state.ratings[a.key] || 0) || a.rank - b.rank,
    saved: (a, b) => (state.saved[b.key] ? 1 : 0) - (state.saved[a.key] ? 1 : 0) || a.rank - b.rank,
  };
  items = [...items].sort(sorters[catUI.sort]);

  if (!items.length) {
    el.innerHTML = emptyState(t('Nothing matches'), t('Try a different word or clear the filters.'),
      `<button class="btn" type="button" data-action="clear-filters">${t('Clear filters')}</button>`);
    return;
  }

  const plain = catUI.sort === 'rank' && !q && !catUI.tag;
  if (plain) {
    const c = byId[catUI.id];
    const stage = stageHTML(c, items);
    el.innerHTML = stage
      ? `
      <h2 class="listing__label">${t('The top 10')}</h2>
      ${stage}
      <h2 class="listing__label">11 – 100</h2>
      <ol class="rows">${items.slice(10).map(it => row(it)).join('')}</ol>`
      : `
      <h2 class="sr-only">${t('Top 3')}</h2>
      <div class="podium">${items.slice(0, 3).map(it => topCard(it, 'lg')).join('')}</div>
      <h2 class="listing__label">4 – 10</h2>
      <div class="grid10">${items.slice(3, 10).map(it => topCard(it, 'md')).join('')}</div>
      <h2 class="listing__label">11 – 100</h2>
      <ol class="rows">${items.slice(10).map(it => row(it)).join('')}</ol>`;
    if (stage) mountStage(el, c, items);
  } else {
    el.innerHTML = `<p class="listing__count">${t('{n} of 100', { n: items.length })}</p><ol class="rows">${items.map(it => row(it)).join('')}</ol>`;
  }
}

/* ---------- shared bits for the content pages ---------- */
const avgOf = arr => (arr.length ? arr.reduce((s, x) => s + x, 0) / arr.length : 0);
const shortN = n => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'K' : fmt(n));
const topTagOf = list => {
  const f = {};
  list.forEach(it => (it.tags || []).forEach(g => { f[g] = (f[g] || 0) + 1; }));
  return Object.entries(f).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
};
const STAGE_NAMES = {
  movies: 'A cinema screen with a film strip', series: 'A retro TV with a channel remote', music: 'A turntable and a crate of records',
  books: 'A bookshelf of spines', places: 'Boarding passes to every destination', restaurants: 'A printed restaurant menu',
  cafes: 'A café chalkboard', drinks: 'A fridge of bottles and cups', mobiles: 'A phone display table', apps: 'A phone home screen',
};
const scrollerOf = items => items.map(it => `<div class="ones__item"><span class="ones__cat">${icon(byId[it.cat].icon)} ${esc(cn(byId[it.cat]))} · #${it.rank}</span>${topCard(it, 'sm')}</div>`).join('');

function viewCategories() {
  setTitle(t('Categories'));
  main.innerHTML = `
  <section class="pagehead">
    <p class="eyebrow">${t('Browse')}</p>
    <h1>${t('Categories')}</h1>
    <p class="lead">${t('Ten areas of everyday life, each with its own top 100.')}</p>
  </section>
  <div class="tiles tiles--big">${CATEGORIES.map(c => {
    const n = Object.keys(state.saved).filter(k => k.startsWith(c.id + '/')).length;
    return tile(c, n ? t('{n} saved · Top 100', { n }) : t('Top 100'));
  }).join('')}</div>

  <section class="section">
    <p class="eyebrow">${t('At a glance')}</p>
    <div class="section__head"><h2>${t('Every category, side by side')}</h2></div>
    <div class="glance" id="glance">${'<div class="skeleton glance__skel"></div>'.repeat(4)}</div>
  </section>

  <section class="section">
    <p class="eyebrow">${t('Across all 10')}</p>
    <div class="section__head"><h2>${t('Highest rated everywhere')}</h2></div>
    <ol class="rows" id="leaders"></ol>
  </section>

  <section class="section">
    <p class="eyebrow">${t('Browse by theme')}</p>
    <div class="section__head"><h2>${t('Picks that share a vibe')}</h2></div>
    <div class="themes" id="themes"></div>
  </section>`;

  loadAll().then(lists => {
    if (!$('#glance')) return;
    $('#glance').innerHTML = CATEGORIES.map((c, i) => {
      const list = lists[i];
      if (!list.length) return '';
      const one = list[0];
      const avg = avgOf(list.map(x => community(x).rating));
      const votes = list.reduce((s, x) => s + (x.votes || 0), 0);
      return `<a class="glance__row" href="#/c/${c.id}" ${catStyle(c)}>
        <span class="glance__cat"><span class="glance__ico">${icon(c.icon)}</span>${esc(cn(c))}</span>
        <span class="glance__one">${thumb(one, 'thumb--pal')}<span><small>${t('Number one')}</small><b>${esc(nm(one))}</b></span></span>
        <span class="glance__stat"><small>${t('Average score')}</small><b>${avg.toFixed(1)}</b></span>
        <span class="glance__stat"><small>${t('Votes')}</small><b>${shortN(votes)}</b></span>
        <span class="glance__stat glance__tag"><small>${t('Top theme')}</small><b>${esc(tag(topTagOf(list)))}</b></span>
        <span class="glance__go">${icon('chevronRight')}</span>
      </a>`;
    }).join('');
    const flat = lists.flat();
    const leaders = [...flat].sort((a, b) => community(b).rating - community(a).rating || b.votes - a.votes).slice(0, 10);
    $('#leaders').innerHTML = leaders.map(it => row(it, { showCat: true })).join('');
    const counts = {};
    flat.forEach(it => (it.tags || []).forEach(g => { counts[g] = (counts[g] || 0) + 1; }));
    $('#themes').innerHTML = Object.entries(counts).filter(([, n]) => n >= 6).sort((a, b) => b[1] - a[1]).slice(0, 28)
      .map(([g, n]) => `<a class="theme" href="#/tag/${encodeURIComponent(g)}"><b>${esc(tag(g))}</b><small>${n}</small></a>`).join('');
  }).catch(() => {});
}

async function viewTag(g) {
  setTitle(tag(g));
  main.innerHTML = `
  <section class="pagehead">
    <a class="link" href="#/categories">${icon('arrowLeft')} ${t('Categories')}</a>
    <p class="eyebrow" style="display:block;margin-top:18px">${t('Theme')}</p>
    <h1>${esc(tag(g))}</h1>
    <p class="lead" id="tag-lead"></p>
  </section>
  <div id="tag-list" class="listing"></div>`;
  let lists;
  try { lists = await loadAll(); } catch { $('#tag-list').innerHTML = errorState(); return; }
  if (!$('#tag-list')) return;
  const groups = CATEGORIES.map((c, i) => ({ c, items: lists[i].filter(it => (it.tags || []).includes(g)) })).filter(x => x.items.length);
  const n = groups.reduce((s, x) => s + x.items.length, 0);
  $('#tag-lead').textContent = t('{n} picks tagged “{tag}” across {c} categories.', { n, tag: tag(g), c: groups.length });
  $('#tag-list').innerHTML = n
    ? groups.map(x => `<h3 class="group__title" ${catStyle(x.c)}>${icon(x.c.icon)} ${esc(cn(x.c))} <small class="muted">${x.items.length}</small></h3><ol class="rows">${x.items.map(it => row(it)).join('')}</ol>`).join('')
    : emptyState(t('Nothing matches'), t('Try a different word or clear the filters.'), `<a class="btn btn--primary" href="#/categories">${t('Browse categories')}</a>`);
}

async function viewLists() {
  setTitle(t('My list'));
  const keys = Object.keys(state.saved);
  const ratedKeys = Object.keys(state.ratings);
  const any = keys.length || ratedKeys.length;
  main.innerHTML = `
  <section class="pagehead">
    <p class="eyebrow">${t('Saved on this device')}</p>
    <h1>${t('My list')}</h1>
    <p class="lead">${t("Everything you've hearted or rated. It lives in this browser, no account needed.")}</p>
    <div class="pagehead__actions" id="list-actions">
      ${keys.length ? `<button class="btn" type="button" data-action="share-list">${icon('share')} ${t('Share my list')}</button>` : ''}
      ${any ? `<button class="btn" type="button" data-action="export-list">${icon('download')} ${t('Back up')}</button>` : ''}
      <button class="btn" type="button" data-action="import-list">${icon('refresh')} ${t('Restore backup')}</button>
      <input type="file" id="import-file" accept="application/json,.json" hidden>
      ${any ? `<button class="btn btn--ghost" type="button" data-action="clear-list">${icon('trash')} ${t('Clear all')}</button>` : ''}
    </div>
  </section>
  <div id="mylist" class="listing"></div>`;

  $('#import-file').addEventListener('change', e => { const f = e.target.files[0]; if (f) importBackup(f); });
  let all;
  try { all = (await loadAll()).flat(); } catch { all = []; }
  const el = $('#mylist');
  if (!el) return;
  const find = Object.fromEntries(all.map(it => [it.key, it]));
  const recent = state.recent.map(k => find[k]).filter(Boolean);

  if (!any) {
    const ones = CATEGORIES.map(c => all.find(it => it.cat === c.id && it.rank === 1)).filter(Boolean);
    el.innerHTML = emptyState(t('Your list is empty'), t('Tap the heart on anything you love, or give it a rating, and it will show up here.'),
      `<a class="btn btn--primary" href="#/categories">${t('Browse categories')}</a>`) +
      (ones.length ? `<section class="section"><p class="eyebrow">${t('A good place to start')}</p><div class="section__head"><h2>${t('Start with the number ones')}</h2></div><div class="scroller">${scrollerOf(ones)}</div></section>` : '') +
      (recent.length ? `<section class="section"><p class="eyebrow">${t('Recently viewed')}</p><div class="section__head"><h2>${t('You looked at these')}</h2></div><div class="scroller">${scrollerOf(recent)}</div></section>` : '');
    return;
  }

  const savedItems = keys.map(k => find[k]).filter(Boolean).sort((a, b) => state.saved[b.key] - state.saved[a.key]);
  const ratedItems = ratedKeys.map(k => find[k]).filter(Boolean).sort((a, b) => state.ratings[b.key] - state.ratings[a.key]);
  const mine = [...new Set([...savedItems, ...ratedItems])];

  // stats
  const myAvg = avgOf(ratedItems.map(it => state.ratings[it.key]));
  const catCount = {};
  mine.forEach(it => { catCount[it.cat] = (catCount[it.cat] || 0) + 1; });
  const favCat = byId[Object.entries(catCount).sort((a, b) => b[1] - a[1])[0]?.[0]];
  const stats = [
    [savedItems.length, t('saved picks'), 'heart'],
    [ratedItems.length, t('ratings given'), 'star'],
    [ratedItems.length ? myAvg.toFixed(1) : '–', t('your average score'), 'sliders'],
    [favCat ? cn(favCat) : '–', t('favourite category'), favCat ? favCat.icon : 'grid'],
  ];

  // taste: where you differ most from the community
  const taste = ratedItems.map(it => ({ it, d: state.ratings[it.key] - it.rating })).filter(x => Math.abs(x.d) >= 1)
    .sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 6);

  // suggestions: same categories and tags as what you like, highly ranked, not yet saved or rated
  const catW = {}, tagW = {};
  mine.forEach(it => {
    const w = (state.saved[it.key] ? 2 : 0) + Math.max(0, (state.ratings[it.key] || 0) - 6) / 2;
    catW[it.cat] = (catW[it.cat] || 0) + 1 + w;
    (it.tags || []).forEach(g => { tagW[g] = (tagW[g] || 0) + 1 + w; });
  });
  const suggestions = all.filter(it => !state.saved[it.key] && !state.ratings[it.key] && it.rank <= 40)
    .map(it => ({ it, s: (catW[it.cat] || 0) * 1.5 + (it.tags || []).reduce((s, g) => s + (tagW[g] || 0), 0) + (40 - it.rank) / 20 }))
    .filter(x => x.s > 2).sort((a, b) => b.s - a.s).slice(0, 10).map(x => x.it);

  const groups = CATEGORIES.map(c => ({ c, items: savedItems.filter(it => it.cat === c.id) })).filter(g => g.items.length);
  el.innerHTML = `
    <section class="numbers mystats">${stats.map(([n, label, ico]) => `<div class="numbers__item"><span class="numbers__ico">${icon(ico)}</span><b>${esc(String(n))}</b><span>${esc(label)}</span></div>`).join('')}</section>

    ${groups.length ? `<h2 class="listing__label">${icon('heart')} ${t('Saved · {n}', { n: savedItems.length })}</h2>` +
      groups.map(g => `<h3 class="group__title" ${catStyle(g.c)}>${icon(g.c.icon)} ${esc(cn(g.c))}</h3><ol class="rows">${g.items.map(it => row(it)).join('')}</ol>`).join('') : ''}
    ${ratedItems.length ? `<h2 class="listing__label">${icon('star')} ${t('Rated by you · {n}', { n: ratedItems.length })}</h2><ol class="rows">${ratedItems.map(it => row(it, { showCat: true })).join('')}</ol>` : ''}

    ${taste.length ? `<section class="section">
      <p class="eyebrow">${t('Your taste')}</p>
      <div class="section__head"><h2>${t('You vs the community')}</h2></div>
      <ul class="taste">${taste.map(({ it, d }) => `<li class="taste__item" ${catStyle(byId[it.cat])}>
        ${thumb(it, 'thumb--row')}
        <a class="taste__name" href="${itemHref(it)}">${esc(nm(it))}<small>${esc(cn(byId[it.cat]))} · #${it.rank}</small></a>
        <span class="taste__nums"><span><small>${t('You')}</small><b>${state.ratings[it.key]}</b></span><span><small>${t('Community')}</small><b>${it.rating.toFixed(1)}</b></span></span>
        <span class="taste__verdict ${d > 0 ? 'is-up' : 'is-down'}">${t(d > 0 ? 'Bigger fan than most' : 'Tougher than most')}</span>
      </li>`).join('')}</ul>
    </section>` : ''}

    ${suggestions.length ? `<section class="section">
      <p class="eyebrow">${t('Picked for you')}</p>
      <div class="section__head"><h2>${t('Because of what you like')}</h2></div>
      <div class="scroller">${scrollerOf(suggestions)}</div>
    </section>` : ''}

    ${recent.length ? `<section class="section">
      <p class="eyebrow">${t('Recently viewed')}</p>
      <div class="section__head"><h2>${t('You looked at these')}</h2></div>
      <div class="scroller">${scrollerOf(recent)}</div>
    </section>` : ''}`;
}

function viewAbout() {
  setTitle(t('About us'));
  const team = ['Sameh R. Bilal', 'Mohamed Faramawy', 'Amr Yasser', 'Sherif Salman', 'Ahmed Nasser', 'Abdallah Khaled', 'Mustafa Hegazi', 'Ahmed El Samahy', 'Mostafa Kamel', 'Mohamed El Tabey'];
  const initials = n => n.split(/\s+/).filter(w => /^[A-Z]/.test(w) && w.length > 2).slice(0, 2).map(w => w[0]).join('');
  const story = [
    ['2017', 'Top 100 is born', 'A group of students in Egypt set out to end the “where should we go?” debate with one ranked list for every everyday choice.'],
    ['2017', 'The first website', 'Built with Laravel and a database: ten categories, a rating system, an admin panel and the orange mascot you still see today.'],
    ['Today', 'Rebuilt for every phone', 'A fast web app you can install, that works offline and needs no account. Your ratings and list stay on your device.'],
    ['Today', 'Arabic, English and pictures', 'Every page now speaks both languages, and the picks come with posters, photos and logos.'],
  ];
  const values = [
    ['sparkle', 'Less scrolling, more deciding', 'One clear top 100 per category beats a thousand reviews. Start at the top and you are already in good hands.'],
    ['pin', 'Made for Egypt', 'From Umm Kulthum to koshary, the lists are about what people here actually watch, eat, read, visit and use.'],
    ['heart', 'Yours, privately', 'No sign-up, no ads, no tracking. What you save and rate never leaves your device unless you share it.'],
  ];
  main.innerHTML = `
  <section class="pagehead">
    <p class="eyebrow">${t('About us')}</p>
    <h1>${t('Who are we?')}</h1>
    <p class="lead">${t('Our mission is to limit the confusion that comes with the variety of options behind every decision, by giving everyone the power to share the pros and cons of their daily choices in categories like restaurants, drinks, places and more.')}</p>
  </section>
  <section class="section facts">
    <div><b>2017</b><span>${t('Started as a student project in Egypt')}</span></div>
    <div><b>10</b><span>${t('Categories of everyday life')}</span></div>
    <div><b>1,000</b><span>${t('Ranked picks to explore')}</span></div>
    <div><b>0</b><span>${t('Accounts, ads or trackers')}</span></div>
  </section>

  <section class="section">
    <p class="eyebrow">${t('Our story')}</p>
    <div class="section__head"><h2>${t('From a student project to your pocket')}</h2></div>
    <ol class="timeline">${story.map(([y, h, p]) => `<li><span class="timeline__year">${t(y)}</span><h3>${t(h)}</h3><p>${t(p)}</p></li>`).join('')}</ol>
  </section>

  <section class="section">
    <p class="eyebrow">${t('What we believe')}</p>
    <div class="section__head"><h2>${t('Three promises')}</h2></div>
    <div class="pillars">${values.map(([ico, h, p]) => `<div class="pillar"><span class="pillar__ico">${icon(ico)}</span><h3>${t(h)}</h3><p>${t(p)}</p></div>`).join('')}</div>
  </section>

  <section class="section">
    <p class="eyebrow">${t('How we rank')}</p>
    <div class="section__head"><h2>${t('What puts a pick in the top 100')}</h2></div>
    <ul class="checks">
      <li>${icon('check')}<span>${t('<b>Popularity in Egypt.</b> How widely something is watched, played, read, visited or used here.')}</span></li>
      <li>${icon('check')}<span>${t('<b>Acclaim.</b> Awards, critics and the reputation it has earned over the years.')}</span></li>
      <li>${icon('check')}<span>${t('<b>Staying power.</b> Classics that people still talk about rank alongside today’s favourites.')}</span></li>
      <li>${icon('check')}<span>${t('<b>Your vote.</b> Ratings you give are blended into the score you see, so the list reflects you too.')}</span></li>
    </ul>
  </section>

  <section class="section">
    <div class="section__head"><h2>${t('Our team')}</h2></div>
    <ul class="team">${team.map((n, i) => `<li><span class="avatar" ${catStyle(CATEGORIES[i % 10])}>${initials(n)}</span>${esc(n)}</li>`).join('')}</ul>
  </section>

  <section class="section">
    <p class="eyebrow">${t('Credits')}</p>
    <div class="section__head"><h2>${t('Thanks to')}</h2></div>
    <ul class="credits">
      <li><b>${t('Pictures')}</b><span>${t('Posters, photos and logos come from Wikipedia and Wikimedia Commons. Each pick links to its source.')}</span></li>
      <li><b>${t('Fonts')}</b><span>${t('Archivo, JetBrains Mono and Cairo, from Google Fonts.')}</span></li>
      <li><b>${t('Artwork')}</b><span>${t('The mascot and category illustrations were drawn for the original Top 100.')}</span></li>
      <li><b>${t('Made with')}</b><span>${t('Plain HTML, CSS and JavaScript. No frameworks, no servers.')}</span></li>
    </ul>
  </section>`;
}

function viewHow() {
  setTitle(t('How it works'));
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const mac = /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);
  const features = [
    ['search', 'Search everything', 'Find any of the 1,000 picks by name in English or Arabic. Press / from anywhere.'],
    ['wifiOff', 'Works offline', 'Lists you have opened are saved on your device, so they work on the metro too.'],
    ['download', 'Install it', 'Add Top 100 to your home screen and it opens like a regular app.'],
    ['info', 'Arabic & English', 'Switch languages from the top bar. The whole layout flips for Arabic.'],
    ['heart', 'Your list', 'Heart picks to save them. Back up your list to a file and restore it on another device.'],
    ['share', 'Share', 'Send any pick or your whole list to friends in one tap.'],
    ['moon', 'Light & dark', 'Follows your device, or pick one with the sun/moon button.'],
    ['shuffle', 'Surprise me', 'Can’t decide? Let the home page pick something random for you.'],
  ];
  main.innerHTML = `
  <section class="pagehead">
    <p class="eyebrow">${t('How it works')}</p>
    <h1>${t('One list of 100 for every choice.')}</h1>
    <p class="lead">${t('The Top 100 rank defines the best 100 items in each of our categories, so you can decide faster and discover more.')}</p>
  </section>
  <section class="section video">
    <video controls preload="none" playsinline poster="assets/art/movies.webp">
      <source src="assets/video/how-it-works.mp4" type="video/mp4">
      ${t("Your browser can't play this video.")}
    </video>
  </section>
  <section class="section steps">
    <ol class="steps__list steps__list--4">
      <li><span>1</span><h3>${t('Pick a category')}</h3><p>${t('Movies, series, music, books, places, restaurants, cafés, drinks, mobiles or apps.')}</p></li>
      <li><span>2</span><h3>${t('Explore the ranking')}</h3><p>${t('See the top 10 up front, then the full 11 to 100. Filter by tag, search or re-sort.')}</p></li>
      <li><span>3</span><h3>${t('Rate from 1 to 10')}</h3><p>${t('Open any pick to give it your score. Your ratings show next to the community score.')}</p></li>
      <li><span>4</span><h3>${t('Build your list')}</h3><p>${t('Heart the things you love. Your list is saved on this device and works offline.')}</p></li>
    </ol>
  </section>

  <section class="section">
    <p class="eyebrow">${t('The score')}</p>
    <div class="section__head"><h2>${t('How the score is worked out')}</h2></div>
    <div class="formula">
      <div class="formula__eq"><span>${t('Score')}</span><b>=</b><span class="formula__frac"><span>${t('score × votes + your vote')}</span><span>${t('votes + 1')}</span></span></div>
      <p>${t('Every pick starts with a community score and a vote count. When you rate it, your vote joins the others, so the score you see moves a little toward yours. One vote among thousands nudges it; it never takes over.')}</p>
      <p class="formula__eg">${t('Example: 9.0 from 1,000 votes, and you give it 10 → (9.0 × 1,000 + 10) ÷ 1,001 = 9.0 → it rounds the same, but it counts.')}</p>
    </div>
  </section>

  <section class="section">
    <p class="eyebrow">${t('The top 10')}</p>
    <div class="section__head"><h2>${t('Ten lists, ten stages')}</h2></div>
    <p class="lead" style="margin-bottom:22px">${t('Each category shows its top 10 in its own way. Click or hover any item to see it in the spotlight.')}</p>
    <div class="stagecards">${CATEGORIES.map(c => `<a class="stagecard" href="#/c/${c.id}" ${catStyle(c)}><span class="stagecard__ico">${icon(c.icon)}</span><b>${esc(cn(c))}</b><span>${t(STAGE_NAMES[c.id])}</span></a>`).join('')}</div>
  </section>

  <section class="section">
    <p class="eyebrow">${t('Features')}</p>
    <div class="section__head"><h2>${t('Everything it can do')}</h2></div>
    <div class="features">${features.map(([ico, h, p]) => `<div class="feature"><span class="feature__ico">${icon(ico)}</span><h3>${t(h)}</h3><p>${t(p)}</p></div>`).join('')}</div>
  </section>

  <section class="section">
    <p class="eyebrow">${t('Keyboard')}</p>
    <div class="section__head"><h2>${t('Shortcuts')}</h2></div>
    <ul class="shortcuts">
      <li><span><kbd>/</kbd></span>${t('Open search')}</li>
      <li><span><kbd>${mac ? '⌘' : 'Ctrl'}</kbd><kbd>K</kbd></span>${t('Open search')}</li>
      <li><span><kbd>↑</kbd><kbd>↓</kbd><kbd>Enter</kbd></span>${t('Move through search results and open one')}</li>
      <li><span><kbd>←</kbd><kbd>→</kbd></span>${t('Previous / next pick when a pick is open')}</li>
      <li><span><kbd>Esc</kbd></span>${t('Close search or the open pick')}</li>
    </ul>
  </section>

  <section class="section faq">
    <div class="section__head"><h2>${t('Good to know')}</h2></div>
    <details open><summary>${t('Does it work offline?')}</summary><p>${t('Yes. Top 100 is a Progressive Web App. Once loaded, every list is stored on your device, so you can browse without a connection.')}</p></details>
    <details><summary>${t('How do I install it?')}</summary><p>${t(ios
      ? 'On iPhone or iPad, tap the Share button in Safari, then “Add to Home Screen”.'
      : 'Use the install button in the top bar (or your browser menu → “Install app” / “Add to Home screen”).')}</p></details>
    <details><summary>${t('Where are my ratings stored?')}</summary><p>${t("In your browser's local storage. Nothing is sent to a server and no account is needed. Clearing site data removes them.")}</p></details>
    <details><summary>${t('How are the rankings made?')}</summary><p>${t('Each list is an editorial ranking based on popularity and acclaim in Egypt. The community score next to each pick reflects that ranking.')}</p></details>
    <details><summary>${t('Do you track me?')}</summary><p>${t('No. There are no ads, no analytics and no accounts. Pictures load from Wikimedia and fonts from Google Fonts; nothing else leaves your device.')}</p></details>
    <details><summary>${t('Can I move my list to another phone?')}</summary><p>${t('Yes. On My list, tap “Back up” to download a small file, then “Restore backup” on the other device.')}</p></details>
  </section>`;
}

function viewNotFound() {
  setTitle(t('Not found'));
  main.innerHTML = emptyState(t('Page not found'), t('That page isn’t in our top 100.'), `<a class="btn btn--primary" href="#/">${t('Go home')}</a>`);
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
  setTitle(nm(it), `#${it.rank} ${t('in')} ${cn(byId[it.cat])} · ${it.description || ''}`, it.img);
  const c = byId[it.cat];
  const mineVal = state.ratings[it.key] || 0;
  const saved = !!state.saved[it.key];
  const prev = list[it.rank - 2], next = list[it.rank];
  sheetContent.innerHTML = `
    <header class="sheet__head" ${catStyle(c)}>
      <img class="sheet__art" src="assets/art/${c.id}.webp" alt="">
      <div class="sheet__top">
        <span class="sheet__badge">${icon(c.icon)} ${esc(t('#{rank} in {cat}', { rank: it.rank, cat: cn(c) }))}</span>
        <button class="iconbtn iconbtn--onc" type="button" data-action="close-sheet" aria-label="${t('Close')}">${icon('x')}</button>
      </div>
      <div class="sheet__id">
        ${thumb(it, 'thumb--sheet')}
        <div>
          <h2 id="sheet-title">${esc(nm(it))}</h2>
          ${subName(it)}
          <p class="sheet__meta"><span${en()}>${esc(it.meta)}</span></p>
        </div>
      </div>
    </header>
    <div class="sheet__body">
      <p class="sheet__desc"${en()}>${esc(it.description)}</p>
      ${it.imgPage ? `<p class="credit">${t('Image:')} <a href="${esc(it.imgPage)}" target="_blank" rel="noopener noreferrer">Wikipedia</a></p>` : ''}
      ${(it.tags || []).length ? `<div class="chips chips--static">${it.tags.map(g => `<span class="chip">${esc(tag(g))}</span>`).join('')}</div>` : ''}
      <div class="scores">
        <div><span class="scores__big" id="comm-val">${community(it).rating.toFixed(1)}</span><span class="scores__label" id="comm-label">${t(mineVal ? 'Community · {n} votes incl. yours' : 'Community · {n} votes', { n: fmt(community(it).votes) })}</span></div>
        <div><span class="scores__big" id="mine-val">${mineVal || '–'}</span><span class="scores__label">${t('Your rating')}</span></div>
      </div>
      <fieldset class="rate">
        <legend>${t('Rate it')}</legend>
        <div class="rate__stars" id="rate-stars">
          ${Array.from({ length: 10 }, (_, i) => i + 1).map(v =>
            `<button type="button" data-rate="${v}" aria-label="${t('Rate {v} out of 10', { v })}" aria-pressed="${v === mineVal}" class="${v <= mineVal ? 'on' : ''}">${icon('star')}<span>${v}</span></button>`).join('')}
        </div>
      </fieldset>
      <div class="sheet__actions">
        <button class="btn ${saved ? 'btn--on' : 'btn--primary'}" type="button" data-save="${esc(it.key)}" aria-pressed="${saved}">${icon('heart')} <span>${t(saved ? 'Saved' : 'Save to My list')}</span></button>
        <button class="btn" type="button" data-action="share-item">${icon('share')} ${t('Share')}</button>
      </div>
      <div class="extlinks">
        <p class="extlinks__label">${t('Find it')}</p>
        <div class="extlinks__row">${(LINKS[it.cat]?.(it) || []).map(([label, ico, href]) =>
          `<a class="btn btn--ghost btn--sm" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${icon(ico)} ${esc(t(label))}</a>`).join('')}</div>
      </div>
      <nav class="sheet__nav" aria-label="${t('Neighbouring picks')}">
        ${prev ? `<a class="btn btn--ghost" href="${itemHref(prev)}" data-replace>${icon('chevronLeft')} #${prev.rank}</a>` : '<span></span>'}
        ${next ? `<a class="btn btn--ghost" href="${itemHref(next)}" data-replace>#${next.rank} ${icon('chevronRight')}</a>` : '<span></span>'}
      </nav>
    </div>`;
}

function closeSheet() {
  if (!sheet.open) return;
  sheet.close();
}

// Some browsers fire only `toggle` (not `close`) when a dialog closes, so handle both; running twice is harmless.
function onSheetClosed() {
  if (sheet.open) return;
  state.sheetItem = null;
  const r = route();
  if (r.parts[0] === 'c' && byId[r.parts[1]]) { const c = byId[r.parts[1]]; setTitle(cn(c), cTag(c) + ' · ' + cBlurb(c)); }
  if (r.parts[0] === 'c' && r.parts[2]) location.replace(`#/c/${r.parts[1]}`);
}
sheet.addEventListener('close', onSheetClosed);
sheet.addEventListener('toggle', e => { if (e.newState === 'closed') onSheetClosed(); });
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
      ${thumb(it, 'thumb--pal')}
      <span class="palette__text"><b>${esc(nm(it))}</b> ${subName(it)}<small>${esc(t('#{rank} in {cat}', { rank: it.rank, cat: cn(c) }))} · <span${en()}>${esc(it.meta)}</span></small></span>
      ${score(it)}</a></li>`;
  };
  if (!q) {
    const byKey = index ? new Map(index.map(e => [e.it.key, e.it])) : null;
    const recent = byKey ? state.recent.map(k => byKey.get(k)).filter(Boolean) : [];
    pResults.innerHTML = `
      ${recent.length ? `<div class="palette__head"><p class="palette__label">${t('Recently viewed')}</p><button type="button" class="palette__clear" data-action="clear-recent">${t('Clear')}</button></div>
        <ul class="palette__list" role="listbox">${recent.map(resultItem).join('')}</ul>` : ''}
      <p class="palette__label">Jump to a category</p>
      <div class="palette__cats">${CATEGORIES.map(c => `<a href="#/c/${c.id}" ${catStyle(c)}>${icon(c.icon)}${esc(cn(c))}</a>`).join('')}</div>`;
    return;
  }
  if (!index) { pResults.innerHTML = `<p class="palette__label">${t('Loading lists…')}</p>`; return; }
  const cats = CATEGORIES.filter(c => norm(c.name).includes(q) || c.id.includes(q) || norm(c.singular).includes(q) || norm(CAT_AR[c.id].name).includes(q) || norm(CAT_AR[c.id].singular).includes(q));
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
    ? `<p class="palette__label">${t('Categories')}</p><div class="palette__cats">${cats.map(c => `<a href="#/c/${c.id}" ${catStyle(c)}>${icon(c.icon)}${esc(cn(c))}</a>`).join('')}</div>` : '';
  pResults.innerHTML = catHtml + (top.length
    ? `<p class="palette__label">${hits.length > 1 ? t('{n} results', { n: hits.length }) : t('1 result')}</p><ul class="palette__list" role="listbox">${top.map(([, it], i) => resultItem(it, i)).join('')}</ul>`
    : (cats.length ? '' : `<p class="palette__label">${esc(t('No matches for “{q}”', { q: raw.trim() }))}</p>`));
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
const itemByKey = key => knownItems.get(key);
const knownItems = new Map();
function toggleSave(key) {
  const on = !state.saved[key];
  if (on) state.saved[key] = Date.now(); else delete state.saved[key];
  store.set('saved', state.saved);
  $$(`[data-save="${CSS.escape(key)}"]`).forEach(b => {
    b.setAttribute('aria-pressed', on);
    if (b.classList.contains('btn')) {
      b.classList.toggle('btn--on', on); b.classList.toggle('btn--primary', !on);
      b.querySelector('span').textContent = t(on ? 'Saved' : 'Save to My list');
    } else {
      const it = itemByKey(key);
      if (it) b.setAttribute('aria-label', t(on ? 'Remove from My list: {name}' : 'Save to My list: {name}', { name: nm(it) }));
    }
  });
  toast(t(on ? 'Saved to My list' : 'Removed from My list'), on ? { label: t('View'), href: '#/lists' } : null);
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
  $('#comm-label').textContent = t(val ? 'Community · {n} votes incl. yours' : 'Community · {n} votes', { n: fmt(comm.votes) });
  // update visible list rows/cards for this item
  $$(`[data-save="${CSS.escape(it.key)}"]`).forEach(b => {
    const host = b.closest('.row__end, .card'); if (!host) return;
    const holder = host.classList.contains('card') ? host.querySelector('.card__foot') : host;
    holder.querySelector('[data-score]').textContent = comm.rating.toFixed(1);
    const votes = holder.querySelector('.card__votes');
    if (votes) votes.textContent = `${fmt(comm.votes)} ${t('votes')}`;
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
    toast(t('Copied to clipboard'));
  } catch (err) {
    if (err?.name !== 'AbortError') toast(t('Sharing isn’t available here'));
  }
}

async function shareList() {
  const all = (await loadAll()).flat();
  const find = Object.fromEntries(all.map(it => [it.key, it]));
  const lines = Object.keys(state.saved).map(k => find[k]).filter(Boolean)
    .map(it => `• ${nm(it)} (#${it.rank} ${cn(byId[it.cat])})`);
  share({ title: t('My Top 100 list'), text: `${t('My Top 100 Egypt list:')}\n${lines.join('\n')}`, url: location.href.split('#')[0] });
}

/* Backup / restore — replaces the old account login as a way to move your list between devices. */
function exportBackup() {
  const data = { app: 'top100-egypt', version: 1, exportedAt: new Date().toISOString(), saved: state.saved, ratings: state.ratings };
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `top100-my-list-${new Date().toISOString().slice(0, 10)}.json` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(t('Backup downloaded'));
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
    toast(t('Restored {s} saved and {r} rated', { s: Object.keys(saved).length, r: Object.keys(ratings).length }));
  } catch {
    toast(t('That file isn’t a Top 100 backup'));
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
  b.setAttribute('aria-label', t(isDark() ? 'Switch to light mode' : 'Switch to dark mode'));
  // With a theme picked by hand, both tags follow it; otherwise each keeps matching its own media query.
  const forced = document.documentElement.dataset.theme;
  $$('meta[name="theme-color"]').forEach(m => {
    const mediaDark = /dark/.test(m.media || '');
    m.content = (forced ? isDark() : mediaDark) ? '#0F0F0F' : '#F5F1E9';
  });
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
  const sig = a === 'c' || a === 'tag' ? `${a}/${b}` : (a || 'home');

  if (sig !== state.view) {
    state.view = sig;
    if (palette.open) palette.close();
    if (sheet.open && !(a === 'c' && c)) sheet.close();
    catUI.id = null;
    window.scrollTo({ top: 0 });
    $$('[data-nav]').forEach(l => {
      const on = l.dataset.nav === (a === 'c' || a === 'tag' ? 'categories' : (a || 'home'));
      l.classList.toggle('on', on);
      if (on) l.setAttribute('aria-current', 'page'); else l.removeAttribute('aria-current');
    });
    switch (a) {
      case undefined: await viewHome(); break;
      case 'categories': viewCategories(); break;
      case 'c': await viewCategory(b); break;
      case 'lists': await viewLists(); break;
      case 'tag': await viewTag(b); break;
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
    case 'lang': setLang(isAr() ? 'en' : 'ar'); paintShell(); paintThemeBtn(); state.view = null; render(); break;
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
      share({ title: nm(it), text: t('{name} is #{rank} in Top 100 {cat} Egypt', { name: nm(it), rank: it.rank, cat: cn(byId[it.cat]) }), url: location.href });
      break;
    }
    case 'share-list': shareList(); break;
    case 'clear-recent': state.recent = []; store.set('recent', []); renderPalette(''); pInput.focus(); break;
    case 'export-list': exportBackup(); break;
    case 'import-list': $('#import-file')?.click(); break;
    case 'clear-list':
      if (confirm(t('Remove all saved items and your ratings from this device?'))) {
        state.saved = {}; state.ratings = {};
        store.set('saved', {}); store.set('ratings', {});
        state.view = null; render();
        toast(t('My list cleared'));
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
    const n = it.rank + ((e.key === 'ArrowRight') !== isAr() ? 1 : -1);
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
window.addEventListener('appinstalled', () => { installBtn.hidden = true; deferredInstall = null; toast(t('Top 100 installed')); });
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
      const offerUpdate = w => toast(t('A new version is available'), { label: t('Reload'), onClick: () => w.postMessage('skipWaiting') }, 0);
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

window.addEventListener('offline', () => toast(t('You’re offline. Saved lists still work.')));
window.addEventListener('online', () => toast(t('Back online')));

/* ------------------------------------------------------------------ *
 * Boot
 * ------------------------------------------------------------------ */
$$('[data-ico]').forEach(s => { s.outerHTML = icon(s.dataset.ico); });
$('.searchbtn__ico').outerHTML = icon('search');
$('.palette__ico').outerHTML = icon('search');
$$('[data-year]').forEach(s => { s.textContent = new Date().getFullYear(); });
/* Static shell text (nav, footer, search box) follows the language too. */
function paintShell() {
  applyLang();
  $$('[data-i18n]').forEach(el => { el.dataset.i18nEn ??= el.innerHTML; el.innerHTML = t(el.dataset.i18nEn); });
  $$('[data-i18n-attr]').forEach(el => el.dataset.i18nAttr.split(',').forEach(a => {
    const k = 'i18nEn' + a.replace(/(^|-)(.)/g, (m, d, ch) => ch.toUpperCase());
    el.dataset[k] ??= el.getAttribute(a);
    el.setAttribute(a, t(el.dataset[k]));
  }));
  const lb = $('[data-action="lang"]');
  if (lb) { lb.textContent = isAr() ? 'EN' : 'ع'; lb.setAttribute('lang', isAr() ? 'en' : 'ar'); lb.setAttribute('aria-label', isAr() ? 'Switch to English' : 'التبديل إلى العربية'); }
}
paintShell();
paintThemeBtn();
initMotion();
render();
