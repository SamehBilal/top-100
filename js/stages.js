// Themed "top 10" stages — every category gets its own showcase, inspired by
// the original site's artwork: a cinema for movies, a TV and remote for series,
// a turntable for music, a bookshelf, boarding passes, a restaurant menu, a café
// chalkboard, a drinks fridge, a phone display and an app home screen.
//
// Each stage = a visual with 10 pickable items + a spotlight panel that shows
// the picked item. Picking (click, keyboard, or hover with a mouse) updates the
// spotlight; the spotlight links to the full item sheet.

let H = null;       // helpers from app.js
let cur = null;     // { root, cat, items, pick }

export function initStages(helpers) { H = helpers; }

/* ---------- small utils ---------- */
const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const hue = s => hash(s) % 360;
const first = s => String(s || '').split(' · ')[0];
const last = s => { const p = String(s || '').split(' · '); return p[p.length - 1]; };
const initials = s => String(s).replace(/\(.*?\)/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const pickAttrs = (it, extra = '') => `type="button" data-pick="${it.rank}" aria-label="#${it.rank} ${H.esc(H.nm(it))}" ${extra}`;

// Brand colours where we know them; everything else gets a stable colour from its name.
const BRAND = {
  whatsapp: '#25d366', facebook: '#1877f2', youtube: '#ff0033', tiktok: '#111111', instagram: 'linear-gradient(45deg,#f9ce34,#ee2a7b,#6228d7)',
  instapay: '#5b2a86', 'vodafone cash': '#e60000', messenger: 'linear-gradient(45deg,#0099ff,#a033ff,#ff5280)', 'google maps': 'linear-gradient(135deg,#34a853,#4285f4 60%,#fbbc04)',
  talabat: '#ff5a00', uber: '#000000', careem: '#4caf50', netflix: '#e50914', 'shahid': '#0bbd76', 'watch it': '#e53935', anghami: '#a14eff', spotify: '#1db954',
  fawry: '#fbb03b', 'we pay': '#5c2d91', telegram: '#29a9eb', snapchat: '#fffc00', x: '#111111', twitter: '#1d9bf0', 'google chrome': 'linear-gradient(135deg,#ea4335,#fbbc04,#34a853)',
};
const brandBg = name => BRAND[name.toLowerCase()] || `hsl(${hue(name)} 62% 46%)`;

const PHONE = { samsung: 205, apple: 0, xiaomi: 22, oppo: 150, realme: 48, honor: 200, infinix: 270, vivo: 220, tecno: 260, google: 120, huawei: 350, nokia: 210, motorola: 230 };

const DRINK = [
  [/koshary|tea|shai/i, '#8a3b12'], [/coffee|espresso|nescaf/i, '#3b2416'], [/sugarcane|asab/i, '#c9d67a'], [/hibiscus|karkadeh/i, '#a3122b'],
  [/mango/i, '#f2a516'], [/milk|laban|sahlab/i, '#efe2c6'], [/pepsi|cola|coke/i, '#1b1210'], [/tamr|tamarind/i, '#5a2a14'], [/sobia/i, '#f4efe3'],
  [/orange/i, '#f39c12'], [/lemon|mint/i, '#b9e06a'], [/strawberr/i, '#d7263d'], [/guava/i, '#f3b0a5'], [/water/i, '#bfe6ff'], [/sprite|7up|soda/i, '#d9f7c4'],
];
const drinkColor = it => (DRINK.find(([re]) => re.test(it.name)) || [0, `hsl(${hue(it.name)} 65% 50%)`])[1];
const isHot = it => /hot/i.test(it.meta) && !/cold/i.test(it.meta);

/* ---------- spotlight ---------- */
function spotlight(it, c) {
  const comm = H.community(it);
  const mine = H.state.ratings[it.key];
  const label = H.t(it.rank === 1 ? 'Number one' : it.rank <= 3 ? 'On the podium' : 'In the top 10');
  return `
    ${H.thumb(it, 'thumb--spot')}
    <div class="spot__top"><span class="spot__rank">#${it.rank}</span><span class="spot__label">${label}</span>${H.heartBtn(it)}</div>
    <h3 class="spot__name"><a href="${H.itemHref(it)}">${H.esc(H.nm(it))}</a></h3>
    ${H.subName(it)}
    <p class="spot__meta"${H.en()}>${H.esc(it.meta)}</p>
    <p class="spot__desc"${H.en()}>${H.esc(it.description)}</p>
    <div class="spot__score">
      <span class="spot__big">${H.icon('star', 'ico--fill')}<b data-spot-score>${comm.rating.toFixed(1)}</b></span>
      <span class="spot__votes">${H.fmt(comm.votes)} ${H.t('votes')}${mine ? ` · <b>${H.t('you gave {n}', { n: mine })}</b>` : ''}</span>
    </div>
    <div class="spot__actions">
      <a class="btn btn--primary" href="${H.itemHref(it)}">${H.esc(H.t('Details & rate'))}</a>
      <span class="spot__nav">
        <button class="iconbtn" type="button" data-step="-1" aria-label="${H.t('Previous')}" ${it.rank === 1 ? 'disabled' : ''}>${H.icon('chevronLeft')}</button>
        <button class="iconbtn" type="button" data-step="1" aria-label="${H.t('Next')}" ${it.rank === 10 ? 'disabled' : ''}>${H.icon('chevronRight')}</button>
      </span>
    </div>`;
}

/* ---------- visuals ---------- */
const V = {
  movies: items => `
    <div class="cin">
      <div class="cin__marquee"><span>${H.t('Now showing')}</span></div>
      <div class="cin__screen">
        <span class="cin__poster" data-bind-thumb="thumb--fill"></span>
        <span class="cin__rank">#<b data-bind="rank"></b></span>
        <b class="cin__title" data-bind="name"></b>
        <small data-bind="meta"></small>
      </div>
      <div class="cin__strip">${items.map(it => `
        <button class="cin__frame" ${pickAttrs(it)} style="--h:${hue(it.name)}">
          ${H.thumb(it, 'thumb--fill')}
          <span class="cin__num">${it.rank}</span><span class="cin__name">${H.esc(H.nm(it))}</span>
        </button>`).join('')}
      </div>
      <div class="cin__seats" aria-hidden="true"></div>
    </div>`,

  series: items => `
    <div class="tv">
      <div class="tv__set">
        <div class="tv__screen">
          <span class="tv__poster" data-bind-thumb="thumb--fill"></span>
          <span class="tv__ch">${H.t('CH')} <b data-bind="rank"></b></span>
          <b class="tv__title" data-bind="name"></b>
          <small data-bind="meta"></small>
          <span class="tv__ar" data-bind="ar" dir="auto"></span>
        </div>
        <div class="tv__panel" aria-hidden="true"><i></i><i></i><span></span></div>
      </div>
      <div class="tv__remote">
        <span class="tv__brand">TOP 100</span>
        <div class="tv__keys">${items.map(it => `<button class="tv__key" ${pickAttrs(it)}>${it.rank}</button>`).join('')}</div>
        <div class="tv__rocker">
          <button type="button" data-step="-1" aria-label="${H.t('Previous channel')}">${H.t('CH')} −</button>
          <button type="button" data-step="1" aria-label="${H.t('Next channel')}">${H.t('CH')} +</button>
        </div>
      </div>
    </div>`,

  music: items => `
    <div class="dj">
      <div class="dj__deck">
        <div class="dj__platter"><div class="dj__record"><span class="dj__label"><span class="dj__photo" data-bind-thumb="thumb--fill"></span><b data-bind="rank"></b></span></div></div>
        <div class="dj__arm" aria-hidden="true"></div>
        <div class="dj__now"><small>${H.t('Now playing')}</small><b data-bind="name"></b><span data-bind="artist"></span></div>
      </div>
      <div class="dj__crate">${items.map(it => `
        <button class="sleeve" ${pickAttrs(it)} style="--h:${hue(it.name)};--h2:${hue(first(it.meta))}">
          ${H.thumb(it, 'thumb--fill')}
          <span class="sleeve__rank">${it.rank}</span>
          <span class="sleeve__title">${H.esc(H.nm(it))}</span>
          <span class="sleeve__artist">${H.esc(first(it.meta))}</span>
        </button>`).join('')}
      </div>
    </div>`,

  books: items => `
    <div class="shelf">
      <div class="shelf__row">${items.map(it => `
        <button class="spine" ${pickAttrs(it)} style="--h:${hue(it.name)};--tall:${78 + hash(it.name) % 22}%">
          <span class="spine__title">${H.esc(H.nm(it))}</span>
          <span class="spine__author">${H.esc(first(it.meta))}</span>
          <span class="spine__rank">${it.rank}</span>
        </button>`).join('')}
      </div>
      <div class="shelf__board" aria-hidden="true"></div>
    </div>`,

  places: items => `
    <div class="passes">${items.map(it => {
      const code = last(it.meta).replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'EGY';
      return `
      <button class="pass ${it.rank === 1 ? 'pass--big' : ''}" ${pickAttrs(it)}>
        ${H.thumb(it, 'thumb--pass')}
        <span class="pass__main">
          <span class="pass__route"><span>CAI</span>${H.icon('arrowRight')}<b>${code}</b></span>
          <span class="pass__name">${H.esc(H.nm(it))}</span>
          <span class="pass__city">${H.esc(it.meta.replace(' · ', ', '))}</span>
        </span>
        <span class="pass__stub"><small>${H.t('Gate')}</small><b>${it.rank}</b><span class="pass__code" aria-hidden="true"></span></span>
      </button>`;
    }).join('')}
    </div>`,

  restaurants: items => `
    <div class="menu">
      <header class="menu__head"><small>${H.t('Top 100 · Egypt')}</small><h3>${H.t('The Menu')}</h3><span>${H.t('Chef’s top ten')}</span></header>
      <div class="menu__list">${items.map(it => `
        <button class="menu__item" ${pickAttrs(it)}>
          <span class="menu__line"><b>${it.rank}. ${H.esc(H.nm(it))}</b><i aria-hidden="true"></i><span class="menu__price">${H.community(it).rating.toFixed(1)}</span></span>
          <small${H.en()}>${H.esc(it.meta)}</small>
        </button>`).join('')}
      </div>
    </div>`,

  cafes: items => `
    <div class="chalk">
      <div class="chalk__board">
        <h3 class="chalk__title">${H.t('Today’s top 10')} <span aria-hidden="true">☕</span></h3>
        <ol class="chalk__list">${items.map(it => `
          <li><button class="chalk__item" ${pickAttrs(it)}>
            <span class="chalk__n">${it.rank}</span>
            <span class="chalk__name">${H.esc(H.nm(it))}</span>
            <span class="chalk__where">${H.esc(last(it.meta))}</span>
          </button></li>`).join('')}
        </ol>
      </div>
    </div>`,

  drinks: items => `
    <div class="fridge">
      <div class="fridge__door">
        ${[items.slice(0, 5), items.slice(5, 10)].map(row => `
          <div class="fridge__shelf">${row.map(it => `
            <button class="drink ${isHot(it) ? 'drink--cup' : 'drink--bottle'}" ${pickAttrs(it)} style="--liq:${drinkColor(it)}">
              <span class="drink__body"><span class="drink__liquid"></span><span class="drink__tag">${it.rank}</span></span>
              <span class="drink__name">${H.esc(H.nm(it).replace(/\s*\(.*\)/, ''))}</span>
            </button>`).join('')}
          </div>`).join('')}
      </div>
      <div class="fridge__handle" aria-hidden="true"></div>
    </div>`,

  mobiles: items => `
    <div class="lineup">${items.map(it => {
      const brand = first(it.meta);
      const h = PHONE[brand.toLowerCase()] ?? hue(brand);
      return `
      <button class="handset ${it.rank === 1 ? 'handset--hero' : ''}" ${pickAttrs(it)} style="--h:${h}">
        <span class="handset__screen">${it.img ? H.thumb(it, 'thumb--phone') : ''}<span class="handset__rank">${it.rank}</span><span class="handset__brand">${H.esc(brand)}</span></span>
        <span class="handset__name">${H.esc(H.nm(it))}</span>
      </button>`;
    }).join('')}
    </div>`,

  apps: items => `
    <div class="homescreen">
      <div class="homescreen__phone">
        <div class="homescreen__status"><b>9:41</b><span>Top 100</span></div>
        <div class="homescreen__grid">${items.map(it => `
          <button class="appicon" ${pickAttrs(it)}>
            <span class="appicon__tile${it.img ? ' appicon__tile--img' : ''}" style="background:${it.img ? '#fff' : brandBg(it.name)}">${it.img ? `<img src="${H.esc(it.img)}" alt="" loading="lazy" crossorigin="anonymous" referrerpolicy="no-referrer" onerror="this.parentNode.style.background='${brandBg(it.name)}';this.replaceWith(document.createTextNode('${H.esc(initials(it.name))}'))">` : H.esc(initials(it.name))}<span class="appicon__badge">${it.rank}</span></span>
            <span class="appicon__name">${H.esc(H.nm(it))}</span>
          </button>`).join('')}
        </div>
        <div class="homescreen__dock" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      </div>
    </div>`,
};

/* ---------- mount + interaction ---------- */
export function stageHTML(c, items) {
  const make = V[c.id];
  if (!make || items.length < 10) return '';
  return `
  <section class="stage stage--${c.id}" style="--c:${c.color}" aria-label="${H.esc(H.t('Top 10 {cat}', { cat: H.cn(c) }))}">
    <div class="stage__visual">${make(items.slice(0, 10))}</div>
    <aside class="stage__spot spot" aria-live="polite"></aside>
  </section>`;
}

export function mountStage(root, c, items) {
  const el = root.querySelector('.stage');
  if (!el) { cur = null; return; }
  cur = { root: el, cat: c, items: items.slice(0, 10), pick: 1 };
  select(1, false);

  el.addEventListener('click', e => {
    const step = e.target.closest('[data-step]');
    if (step) { select(Math.min(10, Math.max(1, cur.pick + +step.dataset.step)), true); return; }
    const p = e.target.closest('[data-pick]');
    if (p) select(+p.dataset.pick, false);
  });
  el.addEventListener('focusin', e => {
    const p = e.target.closest('[data-pick]');
    if (p && +p.dataset.pick !== cur.pick) select(+p.dataset.pick, false);
  });
  el.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    const p = e.target.closest('[data-pick]');
    if (p && +p.dataset.pick !== cur.pick) select(+p.dataset.pick, false);
  });
}

function select(rank, focusPick) {
  if (!cur || !cur.root.isConnected) return;
  const it = cur.items[rank - 1]; if (!it) return;
  cur.pick = rank;
  const el = cur.root;
  el.querySelectorAll('[data-pick]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.pick === rank));
  const bind = {
    rank: it.rank, name: H.nm(it), meta: it.meta, ar: H.isAr() ? it.name : (it.nameAr || ''), artist: first(it.meta),
  };
  el.querySelectorAll('[data-bind]').forEach(b => { b.textContent = bind[b.dataset.bind] ?? ''; });
  el.querySelectorAll('[data-bind-thumb]').forEach(b => { b.innerHTML = it.img ? H.thumb(it, b.dataset.bindThumb) : ''; });
  el.style.setProperty('--ph', hue(it.name));
  el.style.setProperty('--liq-pick', drinkColor(it));
  // Restart the "switching" animation on screens.
  el.classList.remove('stage--switch'); void el.offsetWidth; el.classList.add('stage--switch');
  el.querySelector('.stage__spot').innerHTML = spotlight(it, cur.cat);
  if (focusPick) el.querySelector(`[data-pick="${rank}"]`)?.focus({ preventScroll: true });
}

/* Re-render the spotlight after a rating/save elsewhere (e.g. in the item sheet). */
export function refreshStage(key) {
  if (!cur || !cur.root.isConnected) return;
  const it = cur.items[cur.pick - 1];
  if (it && (!key || it.key === key)) select(cur.pick, false);
  if (cur.cat.id === 'restaurants') {
    cur.items.forEach(x => {
      const p = cur.root.querySelector(`[data-pick="${x.rank}"] .menu__price`);
      if (p) p.textContent = H.community(x).rating.toFixed(1);
    });
  }
}
