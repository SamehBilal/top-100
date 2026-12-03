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
  [/with milk|bel laban|chai latte|latte/i, '#c99b6d'],
  [/koshary|tea|shai/i, '#8a3b12'], [/coffee|espresso|nescaf/i, '#3b2416'], [/sugarcane|asab/i, '#c9d67a'], [/hibiscus|karkadeh/i, '#a3122b'],
  [/mango/i, '#f2a516'], [/milk|laban|sahlab/i, '#efe2c6'], [/pepsi|cola|coke/i, '#1b1210'], [/tamr|tamarind/i, '#5a2a14'], [/sobia/i, '#f4efe3'],
  [/orange/i, '#f39c12'], [/lemon|mint/i, '#b9e06a'], [/strawberr/i, '#d7263d'], [/guava/i, '#f3b0a5'], [/water/i, '#bfe6ff'], [/sprite|7up|soda/i, '#d9f7c4'],
];
const drinkColor = it => (DRINK.find(([re]) => re.test(it.name)) || [0, `hsl(${hue(it.name)} 65% 50%)`])[1];
const isHot = it => /hot/i.test(it.meta) && !/cold/i.test(it.meta);
/* ---------- drinks: hand-drawn icon per kind of drink ---------- */
const CAN = [[/pepsi/i, '#0b4fa3'], [/coca|cola zero|^coke/i, '#d71920'], [/7 ?up/i, '#1e9e45'], [/sprite/i, '#0f9d58'], [/fanta/i, '#ff8a00'],
  [/mirinda/i, '#ff6a00'], [/schweppes/i, '#e2c000'], [/mountain dew/i, '#7fb800'], [/big cola/i, '#c8102e'], [/red bull/i, '#1d3c8f'],
  [/sting/i, '#e8b100'], [/monster/i, '#1a1a1a'], [/v7|birell|fayrouz/i, '#b88a2b']];
const canColor = it => (CAN.find(([re]) => re.test(it.name)) || [0, `hsl(${hue(it.name)} 70% 42%)`])[1];
function drinkKind(it) {
  const n = it.name;
  if (/red bull|sting|energy|monster/i.test(n)) return 'tallCan';
  if (/pepsi|cola|coke|7 ?up|sprite|fanta|mirinda|schweppes|mountain dew|soda|v7/i.test(n)) return 'can';
  if (/water|aquafina|dasani|baraka|siwa|nestl|hayat/i.test(n)) return 'water';
  if (/birell|beer|malt|fayrouz/i.test(n)) return 'bottle';
  if (/iced|cold brew|frapp/i.test(n)) return 'iced';
  if (/milkshake|smoothie/i.test(n)) return 'shake';
  if (/mojito|mocktail|lemonade/i.test(n)) return 'cocktail';
  if (/turkish coffee|espresso/i.test(n)) return 'demitasse';
  if (/hot chocolate|sahlab|cappuccino|latte|mocha|americano|flat white|nescaf|coffee|chai/i.test(n)) return 'mug';
  if (/tea|shai/i.test(n) && !/iced/i.test(n)) return 'teaGlass';
  if (/milk|laban|rayeb|ayran|yogh?urt/i.test(n)) return 'milk';
  return 'juice';
}
const steam = '<path class="steam" d="M24 8c-3 4 3 6 0 10M32 6c-3 4 3 6 0 10M40 8c-3 4 3 6 0 10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".55"/>';
function drinkIcon(it) {
  const k = drinkKind(it), liq = drinkColor(it), c = canColor(it);
  const glass = 'fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.85)" stroke-width="2"';
  const body = {
    teaGlass: `${steam}<ellipse cx="32" cy="80" rx="20" ry="5" fill="#e9e2d6"/><path d="M22 30h20l-3 22c3 4 4 9 3 14-2 8-17 8-20 0-1-5 0-10 3-14z" fill="${liq}"/><path d="M20 24h24l-3 28c3 4 4 9 3 14-2 9-21 9-24 0-1-5 0-10 3-14z" ${glass}/><path d="M24 28h4" stroke="#fff" stroke-width="2" opacity=".6"/>`,
    demitasse: `${steam}<ellipse cx="32" cy="76" rx="22" ry="6" fill="#e9e2d6"/><path d="M16 46h32v10a16 16 0 0 1-32 0z" fill="#fbf7f0" stroke="#d9cfbf" stroke-width="2"/><ellipse cx="32" cy="46" rx="16" ry="4" fill="${liq}"/><path d="M48 50h4a5 5 0 0 1 0 10h-5" fill="none" stroke="#d9cfbf" stroke-width="3"/>`,
    mug: `${steam}<rect x="14" y="34" width="32" height="40" rx="7" fill="#f4efe6" stroke="#d6ccbb" stroke-width="2"/><ellipse cx="30" cy="35" rx="15" ry="4" fill="${liq}"/><path d="M26 34c2-2 6-2 8 0" stroke="#fff" stroke-width="1.5" fill="none" opacity=".8"/><path d="M46 42h4a8 8 0 0 1 0 16h-4" fill="none" stroke="#d6ccbb" stroke-width="4"/>`,
    iced: `<path d="M38 4l-6 26" stroke="#2e8b57" stroke-width="3" stroke-linecap="round"/><path d="M16 26h32l-1 4H17z" fill="rgba(255,255,255,.9)"/><path d="M14 26c0-8 36-8 36 0" fill="rgba(255,255,255,.6)" stroke="rgba(255,255,255,.9)" stroke-width="2"/><path d="M18 32h28l-4 50H22z" fill="${liq}"/><path d="M17 30h30l-4 54H21z" ${glass}/><rect x="24" y="40" width="7" height="7" rx="1.5" fill="rgba(255,255,255,.55)"/><rect x="33" y="48" width="7" height="7" rx="1.5" fill="rgba(255,255,255,.45)"/>`,
    shake: `<path d="M40 2l-5 26" stroke="#e85a8a" stroke-width="3" stroke-linecap="round"/><circle cx="33" cy="20" r="4" fill="#d1243b"/><path d="M16 30c0-7 6-8 8-6 2-5 10-5 12 0 3-2 9-1 9 6z" fill="#fff"/><path d="M18 32h28l-3 46H21z" fill="${liq}"/><path d="M17 30h30l-3 50H20z" ${glass}/>`,
    water: `<rect x="25" y="4" width="14" height="8" rx="2" fill="#2b6cb0"/><path d="M24 12h16v6c6 4 8 8 8 14v46c0 4-3 6-6 6H22c-3 0-6-2-6-6V32c0-6 2-10 8-14z" fill="rgba(190,230,255,.5)" stroke="rgba(255,255,255,.9)" stroke-width="2"/><rect x="16" y="46" width="32" height="16" fill="#2b6cb0"/><path d="M16 38h32M16 70h32" stroke="rgba(255,255,255,.7)" stroke-width="1.5"/>`,
    can: `<rect x="16" y="14" width="32" height="68" rx="6" fill="${c}"/><ellipse cx="32" cy="15" rx="16" ry="4" fill="#d9dde2"/><ellipse cx="32" cy="15" rx="7" ry="1.8" fill="#9aa1a9"/><path d="M16 40c8 6 24-6 32 2v10c-8-6-24 6-32 0z" fill="#fff" opacity=".9"/><rect x="19" y="20" width="4" height="56" rx="2" fill="#fff" opacity=".25"/>`,
    tallCan: `<rect x="20" y="6" width="24" height="78" rx="5" fill="${c}"/><ellipse cx="32" cy="7" rx="12" ry="3" fill="#d9dde2"/><path d="M20 34l24 10v8L20 42z" fill="#fff" opacity=".85"/><circle cx="32" cy="64" r="6" fill="#fff" opacity=".85"/><rect x="23" y="12" width="3" height="66" rx="1.5" fill="#fff" opacity=".25"/>`,
    bottle: `<rect x="27" y="4" width="10" height="6" rx="1.5" fill="#c9a227"/><path d="M27 10h10v14c7 4 9 9 9 16v40c0 3-2 5-5 5H23c-3 0-5-2-5-5V40c0-7 2-12 9-16z" fill="${liq}" stroke="rgba(255,255,255,.6)" stroke-width="1.5"/><rect x="18" y="48" width="28" height="18" fill="#f5ead1"/><path d="M22 18v60" stroke="#fff" stroke-width="2" opacity=".3"/>`,
    milk: `<path d="M18 20h28v60H18z" fill="#fbfbfb" stroke="#d7dbe0" stroke-width="2"/><path d="M18 20l6-12h16l6 12" fill="#eef1f4" stroke="#d7dbe0" stroke-width="2"/><rect x="18" y="44" width="28" height="18" fill="${liq === '#efe2c6' ? '#3f8fd6' : liq}"/><path d="M24 30h16" stroke="#cfd5db" stroke-width="2"/>`,
    cocktail: `<path d="M42 2l-6 30" stroke="#f1f1f1" stroke-width="3" stroke-linecap="round"/><circle cx="46" cy="30" r="8" fill="#9ccc3a" stroke="#e8f5c8" stroke-width="2"/><path d="M18 30h28l-3 50H21z" fill="${liq}" opacity=".85"/><path d="M17 28h30l-3 54H20z" ${glass}/><circle cx="26" cy="44" r="3" fill="#2f8f3a"/><circle cx="34" cy="56" r="3" fill="#2f8f3a"/><rect x="28" y="38" width="7" height="7" rx="1.5" fill="rgba(255,255,255,.55)"/>`,
    juice: `<path d="M40 2l-6 30" stroke="#ffd23f" stroke-width="3" stroke-linecap="round"/><path d="M44 26a8 8 0 0 1 8 8h-8z" fill="${liq}" stroke="#fff" stroke-width="1.5"/><path d="M18 32h28l-3 48H21z" fill="${liq}"/><path d="M17 28h30l-3 54H20z" ${glass}/><rect x="23" y="40" width="7" height="7" rx="1.5" fill="rgba(255,255,255,.5)"/><rect x="32" y="48" width="7" height="7" rx="1.5" fill="rgba(255,255,255,.4)"/>`,
  }[k];
  return `<svg class="drink2__svg drink2__svg--${k}" viewBox="0 0 64 90" aria-hidden="true">${body}</svg>`;
}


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
      <div class="reel">
        <button class="reel__arrow reel__arrow--prev" type="button" data-reel="-1" aria-label="${H.t('Previous')}">${H.icon('chevronLeft')}</button>
        <ol class="reel__track">${items.map(it => `
          <li class="reel__item"><button class="reel__card" ${pickAttrs(it)}>
            ${H.thumb(it, 'thumb--fill')}
            <span class="reel__title">${H.esc(H.nm(it))}</span>
          </button></li>`).join('')}
        </ol>
        <button class="reel__arrow reel__arrow--next" type="button" data-reel="1" aria-label="${H.t('Next')}">${H.icon('chevronRight')}</button>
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
          <span class="tv__osd" aria-live="polite"></span>
          <span class="tv__static" aria-hidden="true"></span>
        </div>
        <div class="tv__panel" aria-hidden="true"><i></i><i></i><span></span></div>
      </div>
      <div class="remote" role="group" aria-label="${H.t('Remote control')}">
        <div class="remote__row remote__row--between">
          <button class="rbtn rbtn--sm rbtn--raised rbtn--power" type="button" data-remote="power" aria-label="${H.t('Power')}">${H.icon('power')}</button>
          <span class="remote__brand">TOP 100</span>
          <button class="rbtn rbtn--sm rbtn--raised" type="button" data-remote="av" aria-label="${H.t('Input')}">AV</button>
        </div>
        <div class="remote__row remote__row--center">
          <button class="rbtn rbtn--raised" type="button" data-action="search" aria-label="${H.t('Search')}">${H.icon('mic')}</button>
        </div>
        <div class="remote__row remote__row--between">
          <button class="rbtn" type="button" data-remote="back" aria-label="${H.t('Last channel')}">${H.icon('undo')}</button>
          <button class="rbtn" type="button" data-remote="home" aria-label="${H.t('Channel 1')}">${H.icon('home')}</button>
          <button class="rbtn" type="button" data-remote="menu" aria-label="${H.t('Details & rate')}">${H.icon('menu')}</button>
        </div>
        <div class="remote__row remote__row--between remote__row--pad">
          <div class="rocker">
            <div class="rocker__in">
              <button class="rbtn rbtn--xs" type="button" data-remote="vol+" aria-label="${H.t('Volume up')}">${H.icon('plus')}</button>
              <span>${H.t('Vol')}</span>
              <button class="rbtn rbtn--xs" type="button" data-remote="vol-" aria-label="${H.t('Volume down')}">${H.icon('minus')}</button>
            </div>
          </div>
          <div class="dpad">
            <button class="rbtn rbtn--xs dpad__up" type="button" data-step="-1" aria-label="${H.t('Previous channel')}">${H.icon('chevronUp')}</button>
            <button class="rbtn rbtn--xs dpad__right" type="button" data-remote="next" aria-label="${H.t('Next channel')}">${H.icon('chevronRight')}</button>
            <button class="rbtn rbtn--xs dpad__down" type="button" data-step="1" aria-label="${H.t('Next channel')}">${H.icon('chevronDown')}</button>
            <button class="rbtn rbtn--xs dpad__left" type="button" data-remote="prev" aria-label="${H.t('Previous channel')}">${H.icon('chevronLeft')}</button>
            <button class="dpad__ok" type="button" data-remote="menu" aria-label="${H.t('Details & rate')}">OK</button>
          </div>
          <div class="rocker">
            <div class="rocker__in">
              <button class="rbtn rbtn--xs" type="button" data-step="-1" aria-label="${H.t('Previous channel')}">${H.icon('chevronUp')}</button>
              <span>${H.t('CH')}</span>
              <button class="rbtn rbtn--xs" type="button" data-step="1" aria-label="${H.t('Next channel')}">${H.icon('chevronDown')}</button>
            </div>
          </div>
        </div>
        <div class="remote__keys">${items.map(it => `<button class="rbtn rbtn--key" ${pickAttrs(it)}>${it.rank}</button>`).join('')}</div>
        <div class="remote__row remote__row--between">
          <button class="rbtn" type="button" data-remote="prev" aria-label="${H.t('Previous channel')}">${H.icon('rewind')}</button>
          <button class="rbtn rbtn--play" type="button" data-remote="surf" aria-pressed="false" aria-label="${H.t('Channel surf')}">${H.icon('playSolid')}${H.icon('pause')}</button>
          <button class="rbtn" type="button" data-remote="next" aria-label="${H.t('Next channel')}">${H.icon('forward')}</button>
        </div>
        <div class="remote__row remote__row--between">
          <button class="rbtn" type="button" data-remote="mute" aria-label="${H.t('Mute')}">${H.icon('volumeX')}</button>
          <button class="rbtn" type="button" data-remote="info" aria-label="${H.t('Info')}">${H.icon('info')}</button>
          <button class="rbtn" type="button" data-remote="share" aria-label="${H.t('Share')}">${H.icon('share')}</button>
        </div>
        <div class="remote__bar">
          <button class="rbtn rbtn--ghost" type="button" data-remote="save" aria-label="${H.t('Save to My list')}">${H.icon('heart')}</button>
          <button class="rbtn rbtn--ghost" type="button" data-remote="menu" aria-label="${H.t('Rate it')}">${H.icon('star')}</button>
          <button class="rbtn remote__mode" type="button" data-remote="mode" aria-label="${H.t('Remote light/dark')}">${H.icon('moon')}${H.icon('sun')}</button>
          <button class="rbtn rbtn--ghost" type="button" data-action="search" aria-label="${H.t('Search')}">${H.icon('search')}</button>
          <button class="rbtn rbtn--ghost" type="button" data-remote="home" aria-label="${H.t('Channel 1')}">${H.icon('home')}</button>
        </div>
      </div>
    </div>`,

  music: items => `
    <div class="discs">
      <div class="discs__room" aria-hidden="true">${items.map(it => `<i style="--h:${hue(first(it.meta))}${it.img ? `;--img:url('${H.esc(it.img)}')` : ''}"></i>`).join('')}</div>
      <div class="discs__top"><span class="discs__brand"><i aria-hidden="true"></i>${H.t('Disc shelf')}</span><span class="discs__count"><b data-bind="rank"></b> / 10</span></div>
      <div class="discs__shelf" tabindex="0" aria-label="${H.t('Album shelf. Left and right arrows browse; Enter opens the album, Escape closes it.')}">
        <button class="reel__arrow reel__arrow--prev" type="button" data-reel="-1" aria-label="${H.t('Previous')}">${H.icon('chevronLeft')}</button>
        <ol class="discs__cases">${items.map(it => `
          <li class="disc-case" style="--h:${hue(first(it.meta))};--h2:${hue(it.name)}">
            <button class="disc-case__pick" ${pickAttrs(it)}></button>
            <div class="disc-case__box" aria-hidden="true">
              <div class="disc-case__cover">
                <div class="disc-case__out">
                  ${it.img ? `<img src="${H.esc(it.img)}" alt="" loading="lazy" crossorigin="anonymous" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}
                  <i class="disc-case__hinge"></i>
                  <p class="disc-case__art"><b>${H.esc(H.nm(it))}</b><span>${H.esc(first(it.meta))}</span></p>
                </div>
                <div class="disc-case__in">
                  <p class="disc-case__notes">${H.esc(H.nm(it))}</p>
                  <ol>
                    <li><span>${H.t('Artist')}</span>${H.esc(first(it.meta))}</li>
                    <li><span>${H.t('Year')}</span>${H.esc(String(it.meta).split(' · ')[1] || '')}</li>
                    <li><span>${H.t('Score')}</span>${H.community(it).rating.toFixed(1)}</li>
                    <li><span>#</span>${it.rank} / 100</li>
                  </ol>
                </div>
              </div>
              <div class="disc-case__spine"><b>${H.esc(H.nm(it))}</b><span>${it.rank}</span></div>
              <div class="disc-case__edge"></div>
              <div class="disc-case__lid"></div>
              <div class="disc-case__base"></div>
              <div class="disc-case__tray"><div class="disc-case__disc">${it.img ? `<img src="${H.esc(it.img)}" alt="" loading="eager" crossorigin="anonymous" referrerpolicy="no-referrer">` : ''}<i></i></div></div>
            </div>
          </li>`).join('')}
        </ol>
        <button class="reel__arrow reel__arrow--next" type="button" data-reel="1" aria-label="${H.t('Next')}">${H.icon('chevronRight')}</button>
        <div class="discs__floor" aria-hidden="true"></div>
      </div>
      <div class="discs__title"><b data-bind="name"></b><span data-bind="artist"></span></div>
      <div class="discs__keys"><span><kbd>←</kbd><kbd>→</kbd> ${H.t('Browse')}</span><span><kbd>Enter</kbd> ${H.t('Open')}</span></div>
    </div>`,

  books: items => `
    <div class="library">
      <div class="library__ghost" aria-hidden="true"><span data-bind="name"></span></div>
      <div class="library__row">
        <button class="reel__arrow reel__arrow--prev" type="button" data-step="-1" aria-label="${H.t('Previous')}">${H.icon('chevronLeft')}</button>
        <ol class="library__books">${items.map(it => `
          <li class="book" style="--h:${hue(it.name)};--h2:${hue(first(it.meta))}">
            <button class="book__hit" ${pickAttrs(it)}></button>
            <div class="book__spine" aria-hidden="true"><b>${H.esc(H.nm(it))}</b><i></i><i></i></div>
            <div class="book__front" aria-hidden="true">
              <div class="book__back"></div>
              <div class="book__pages"><i></i><i></i><i></i></div>
              <div class="book__cover">
                ${it.img ? `<img src="${H.esc(it.img)}" alt="" loading="lazy" crossorigin="anonymous" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}
                <span class="book__band"><b>${H.esc(H.nm(it))}</b><small>${H.esc(first(it.meta))}</small></span>
                <span class="book__effect"></span><span class="book__light"></span>
              </div>
            </div>
          </li>`).join('')}
        </ol>
        <button class="reel__arrow reel__arrow--next" type="button" data-step="1" aria-label="${H.t('Next')}">${H.icon('chevronRight')}</button>
      </div>
      <div class="library__shelf" aria-hidden="true"></div>
      <div class="library__desc">
        <h3 data-bind="name"></h3>
        <p class="library__author" data-bind="artist"></p>
        <p class="library__lines" data-bind="desc" ${H.en()}></p>
      </div>
    </div>`,

  places: items => `
    <div class="tickets">
      <button class="reel__arrow reel__arrow--prev" type="button" data-step="-1" aria-label="${H.t('Previous')}">${H.icon('chevronLeft')}</button>
      <ol class="tickets__track">${items.map(it => {
        const gov = last(it.meta);
        const code = gov.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'EGY';
        const serial = String(hash(it.name)).padStart(10, '0').slice(0, 10) + String(it.rank).padStart(2, '0');
        const bars = [...String(hash(it.name + 'x').toString(2).padStart(32, '0') + hash(it.meta).toString(2).padStart(32, '0'))].map(b => `<i class="${b === '1' ? 'on' : ''}"></i>`).join('');
        return `
        <li class="ticket-wrap">
          <button class="ticket" ${pickAttrs(it)}>
            <span class="ticket__holes" aria-hidden="true"></span>
            <span class="ticket__title"><small>${H.t('Top 100 Egypt presents')}</small><b>${H.esc(H.nm(it))}</b></span>
            <span class="ticket__poster">${H.thumb(it, 'thumb--fill')}</span>
            <span class="ticket__info">
              <span><small>${H.t('Gate')}</small><b class="big">${it.rank}</b></span>
              <span><small>${H.t('To')}</small><b class="big">${code}</b></span>
              <span><small>${H.t('Score')}</small><b class="big">${H.community(it).rating.toFixed(1)}</b></span>
              <span class="wide"><small>${H.t('Destination')}</small><b ${H.en()}>${H.esc(it.meta.replace(' · ', ', '))}</b></span>
            </span>
            <span class="ticket__tear" aria-hidden="true"></span>
            <span class="ticket__serial" aria-hidden="true"><span class="ticket__bars">${bars}</span><span class="ticket__nums">${serial}</span></span>
          </button>
        </li>`;
      }).join('')}
      </ol>
      <button class="reel__arrow reel__arrow--next" type="button" data-step="1" aria-label="${H.t('Next')}">${H.icon('chevronRight')}</button>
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
    <div class="fridge2">
      <div class="fridge2__body">
        <div class="fridge2__inside">
          <span class="fridge2__light" aria-hidden="true"></span>
          ${[items.slice(0, 4), items.slice(4, 7), items.slice(7, 10)].map(row => `
          <div class="fridge2__shelf">${row.map(it => `
            <button class="drink2" ${pickAttrs(it)} style="--liq:${drinkColor(it)}">
              <span class="drink2__icon">${drinkIcon(it)}</span>
              <span class="drink2__tag">${it.rank}</span>
              <span class="drink2__name">${H.esc(H.nm(it).replace(/\s*\(.*\)/, ''))}</span>
            </button>`).join('')}
          </div>`).join('')}
        </div>
        <div class="fridge2__door" aria-hidden="true">
          <span class="fridge2__magnet fridge2__magnet--a">TOP</span>
          <span class="fridge2__magnet fridge2__magnet--b">10</span>
          <span class="fridge2__note">${H.t('Cold & hot picks')}</span>
        </div>
        <button class="fridge2__handle" type="button" data-fridge aria-label="${H.t('Open or close the fridge')}"></button>
      </div>
      <div class="fridge2__feet" aria-hidden="true"><i></i><i></i></div>
    </div>`,

  mobiles: items => `
    <div class="xm">
      <div class="xm__glow" aria-hidden="true"></div>
      <div class="xm__copy">
        <span class="xm__pill"><i aria-hidden="true"></i>${H.t('Top 10 phones')} · #<b data-bind="rank"></b></span>
        <h3 class="xm__title" data-bind="name"></h3>
        <p class="xm__meta" data-bind="meta" ${H.en()}></p>
        <div class="xm__dots">${items.map(it => `<button class="xm__dot" ${pickAttrs(it)}>${it.rank}</button>`).join('')}</div>
      </div>
      <div class="xm__phones">
        <button class="xm__phone xm__phone--l" type="button" data-step="-1" aria-label="${H.t('Previous')}"></button>
        <div class="xm__phone xm__phone--c"></div>
        <button class="xm__phone xm__phone--r" type="button" data-step="1" aria-label="${H.t('Next')}"></button>
      </div>
    </div>`,

  apps: items => `
    <div class="desk">
      <div class="desk__menubar" aria-hidden="true"><b>●</b><span>Top 100</span><span>${H.t('Apps')}</span><span class="desk__clock">9:41</span></div>
      <div class="desk__window">
        <div class="desk__chrome" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="desk__app">
          <span class="desk__icon" data-bind-app></span>
          <div>
            <small>#<b data-bind="rank"></b> · ${H.t('App Store')}</small>
            <h3 data-bind="name"></h3>
            <p data-bind="meta" ${H.en()}></p>
          </div>
        </div>
      </div>
      <div class="dock" role="toolbar" aria-label="${H.t('Top 10 apps')}">${items.map(it => `
        <button class="dock__item" ${pickAttrs(it)}>
          <span class="dock__tile" style="background:${it.img ? '#fff' : brandBg(it.name)}">${it.img ? `<img src="${H.esc(it.img)}" alt="" loading="lazy" crossorigin="anonymous" referrerpolicy="no-referrer" onerror="this.parentNode.style.background='${brandBg(it.name)}';this.replaceWith(document.createTextNode('${H.esc(initials(it.name))}'))">` : H.esc(initials(it.name))}</span>
          <span class="dock__tip">${H.esc(H.nm(it))}</span>
          <span class="dock__rank">${it.rank}</span>
        </button>`).join('')}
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
    if (step) { select(Math.min(10, Math.max(1, cur.pick + +step.dataset.step)), true, true); return; }
    const p = e.target.closest('[data-pick]');
    if (p) select(+p.dataset.pick, false);
  });
  el.addEventListener('focusin', e => {
    const p = e.target.closest('[data-pick]');
    if (p && +p.dataset.pick !== cur.pick) select(+p.dataset.pick, false);
  });
  el.addEventListener('pointerover', e => {
    // Hover-to-preview suits the open layouts; the shelf and the remote only change on a press.
    if (e.pointerType !== 'mouse' || el.matches('.stage--music, .stage--series, .stage--mobiles')) return;
    const p = e.target.closest('[data-pick]');
    if (p && +p.dataset.pick !== cur.pick) select(+p.dataset.pick, false);
  });
  const reel = el.querySelector('.reel');
  if (reel) setupReel(el, reel);
  const discs = el.querySelector('.discs');
  if (discs) setupShelf(el, discs);
  const remote = el.querySelector('.remote');
  if (remote) setupRemote(el, remote);
  const fridge = el.querySelector('.fridge2');
  if (fridge) setupFridge(el, fridge);
  const dock = el.querySelector('.dock');
  if (dock) setupDock(el, dock);
}

/* ---------- movies reel: Netflix-style top 10 that plays itself ---------- */
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function centerReel(rank) {
  const track = cur?.root.querySelector('.reel__track, .tickets__track, .library__books');
  const item = track?.querySelector(`[data-pick="${rank}"]`)?.closest('li');
  if (!item) return;
  const tr = track.getBoundingClientRect(), ir = item.getBoundingClientRect();
  track.scrollBy({ left: (ir.left + ir.width / 2) - (tr.left + tr.width / 2), behavior: reduceMotion() ? 'auto' : 'smooth' });
}
function setupReel(el, reel) {
  const track = reel.querySelector('.reel__track');
  let pausedUntil = 0, hover = false, visible = false;
  const hold = ms => { pausedUntil = Math.max(pausedUntil, performance.now() + ms); };
  const go = d => select(((cur.pick - 1 + d + 10) % 10) + 1, false, true);
  reel.addEventListener('click', e => {
    const a = e.target.closest('[data-reel]');
    if (a) { hold(9000); go(+a.dataset.reel); }
  });
  el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; });
  el.addEventListener('pointerleave', () => { hover = false; hold(2500); });
  el.addEventListener('pointerdown', () => hold(9000));
  el.addEventListener('focusin', () => hold(9000));
  track.addEventListener('wheel', () => hold(6000), { passive: true });
  track.addEventListener('touchstart', () => hold(9000), { passive: true });
  const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0.4 });
  io.observe(reel);
  if (reduceMotion()) return;
  const timer = setInterval(() => {
    if (!el.isConnected) { clearInterval(timer); io.disconnect(); return; }
    if (hover || !visible || document.hidden || performance.now() < pausedUntil) return;
    go(1);
  }, 3800);
}

function select(rank, focusPick, center = false) {
  if (!cur || !cur.root.isConnected) return;
  const it = cur.items[rank - 1]; if (!it) return;
  if (rank !== cur.pick) shelfOpen = false;
  cur.pick = rank;
  const el = cur.root;
  el.querySelectorAll('[data-pick]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.pick === rank));
  const bind = {
    rank: it.rank, name: H.nm(it), meta: it.meta, desc: it.description || '', ar: H.isAr() ? it.name : (it.nameAr || ''), artist: first(it.meta),
  };
  el.querySelectorAll('[data-bind]').forEach(b => { b.textContent = bind[b.dataset.bind] ?? ''; });
  el.querySelectorAll('[data-bind-thumb]').forEach(b => { b.innerHTML = it.img ? H.thumb(it, b.dataset.bindThumb) : ''; });
  el.style.setProperty('--ph', hue(it.name));
  el.style.setProperty('--liq-pick', drinkColor(it));
  // Restart the "switching" animation on screens.
  el.classList.remove('stage--switch'); void el.offsetWidth; el.classList.add('stage--switch');
  el.querySelector('.stage__spot').innerHTML = spotlight(it, cur.cat);
  if (focusPick) el.querySelector(`[data-pick="${rank}"]`)?.focus({ preventScroll: true });
  if (center) centerReel(rank);
  if (el.querySelector('.discs')) layoutShelf();
  if (el.querySelector('.xm')) renderPhones();
  if (el.querySelector('.desk')) renderDeskIcon();
}


/* ---------- autoplay helper shared by the reel (movies) and the disc shelf (music) ---------- */
function autoplay(el, host, stepFn, isBusy = () => false) {
  let pausedUntil = 0, hover = false, visible = false;
  const hold = ms => { pausedUntil = Math.max(pausedUntil, performance.now() + ms); };
  el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; });
  el.addEventListener('pointerleave', () => { hover = false; hold(2500); });
  el.addEventListener('pointerdown', () => hold(9000));
  el.addEventListener('focusin', () => hold(9000));
  el.addEventListener('keydown', () => hold(9000));
  const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0.4 });
  io.observe(host);
  if (reduceMotion()) return hold;
  const timer = setInterval(() => {
    if (!el.isConnected) { clearInterval(timer); io.disconnect(); return; }
    if (hover || !visible || document.hidden || isBusy() || performance.now() < pausedUntil) return;
    stepFn(1);
  }, 3800);
  return hold;
}

/* ---------- music: the disc shelf ---------- */
let shelfOpen = false;
function layoutShelf() {
  const shelf = cur?.root.querySelector('.discs');
  if (!shelf) return;
  const cases = [...shelf.querySelectorAll('.disc-case')];
  const W = cases[0]?.offsetWidth || 180;
  const S = W * 0.075, sp = S + 5;
  const dir = getComputedStyle(shelf).direction === 'rtl' ? -1 : 1;
  const open = shelfOpen ? 1 : 0;
  shelf.classList.toggle('is-open', !!open);
  cases.forEach((c, i) => {
    const d = i + 1 - cur.pick, ad = Math.abs(d);
    const L = d < 0 ? 1 : 0, R = d > 0 ? 1 : 0, C = d === 0 ? 1 : 0;
    const x = R * (W * 0.52 + 54 + (d - 1) * W * 0.3) - L * (W * 0.5 + 46 + (ad - 1) * sp) + C * open * W * 0.24;
    const z = C * (70 + open * 90);
    const rot = L * 90 - R * 58;
    const sc = 1 - (1 - C) * 0.1;
    c.style.transform = `translateX(${(x * dir).toFixed(1)}px) translateZ(${z}px) rotateY(${(rot * dir).toFixed(1)}deg) scale(${sc})`;
    c.style.setProperty('--fade', (1 - open * (1 - C)) * (ad > 9 ? 0 : 1));
    c.style.zIndex = 100 - ad;
    c.classList.toggle('is-front', C === 1);
    c.classList.toggle('is-open', C === 1 && !!open);
  });
  shelf.querySelectorAll('.discs__room i').forEach((b, i) => b.classList.toggle('is-on', i + 1 === cur.pick));
}
function setupShelf(el, shelfEl) {
  const shelf = shelfEl.querySelector('.discs__shelf');
  const go = d => { shelfOpen = false; select(((cur.pick - 1 + d + 10) % 10) + 1, false); };
  const hold = autoplay(el, shelf, go, () => shelfOpen);
  shelf.addEventListener('click', e => {
    const a = e.target.closest('[data-reel]');
    if (a) { hold(9000); go(+a.dataset.reel); return; }
    const p = e.target.closest('.disc-case');
    if (p && p.classList.contains('is-front')) { shelfOpen = !shelfOpen; layoutShelf(); hold(9000); }
  }, true);
  shelf.addEventListener('keydown', e => {
    const rtl = getComputedStyle(shelf).direction === 'rtl';
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go((e.key === 'ArrowRight') !== rtl ? 1 : -1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); shelfOpen = !shelfOpen; layoutShelf(); }
    else if (e.key === 'Escape' && shelfOpen) { shelfOpen = false; layoutShelf(); }
  });
  new ResizeObserver(() => layoutShelf()).observe(shelf);
  shelfOpen = false;
  layoutShelf();
}

/* ---------- series: the remote ---------- */
function setupRemote(el, remote) {
  const screen = el.querySelector('.tv__screen');
  const osd = el.querySelector('.tv__osd');
  let vol = 12, muted = false, history = [], osdTimer, surfTimer = null;
  const showOsd = html => {
    osd.innerHTML = html; osd.classList.add('is-on');
    clearTimeout(osdTimer); osdTimer = setTimeout(() => osd.classList.remove('is-on'), 1600);
  };
  const volBar = () => showOsd(muted ? `${H.icon('volumeX')} ${H.t('Mute')}` : `${H.t('Vol')} <span class="tv__vol"><i style="width:${vol * 5}%"></i></span> ${vol}`);
  const on = () => screen.classList.remove('is-off');
  const go = n => { on(); history.push(cur.pick); select(((n - 1 + 10) % 10) + 1, false); };
  const stopSurf = () => {
    clearInterval(surfTimer); surfTimer = null;
    remote.querySelector('[data-remote="surf"]').setAttribute('aria-pressed', 'false');
  };
  remote.addEventListener('click', e => {
    const b = e.target.closest('[data-remote], [data-pick], [data-step]');
    if (!b) return;
    if (b.matches('[data-pick], [data-step]')) { on(); history.push(cur.pick); stopSurf(); return; } // handled by the stage
    const it = cur.items[cur.pick - 1];
    switch (b.dataset.remote) {
      case 'power':
        screen.classList.toggle('is-off');
        if (screen.classList.contains('is-off')) stopSurf();
        break;
      case 'av': on(); showOsd(`${H.t('Input')}: TOP 100 · HDMI 1`); break;
      case 'back': if (history.length) { on(); select(history.pop(), false); } break;
      case 'home': stopSurf(); go(1); break;
      case 'menu': location.hash = H.itemHref(it); break;
      case 'prev': stopSurf(); go(cur.pick - 1); break;
      case 'next': stopSurf(); go(cur.pick + 1); break;
      case 'vol+': muted = false; vol = Math.min(20, vol + 1); on(); volBar(); break;
      case 'vol-': muted = false; vol = Math.max(0, vol - 1); on(); volBar(); break;
      case 'mute': muted = !muted; on(); volBar(); break;
      case 'info': on(); showOsd(`<span class="tv__info">${H.esc(it.description || '')}</span>`); break;
      case 'share':
        if (navigator.share) navigator.share({ title: H.nm(it), url: location.href.split('#')[0] + H.itemHref(it) }).catch(() => {});
        else showOsd(H.t('Sharing isn’t available here'));
        break;
      case 'save': el.querySelector('.stage__spot .heart')?.click(); showOsd(`${H.icon('heart')} ${H.esc(H.nm(it))}`); break;
      case 'mode': remote.classList.toggle('remote--light'); break;
      case 'surf':
        if (surfTimer) { stopSurf(); showOsd(`${H.icon('pause')} ${H.t('Channel surf')}`); break; }
        on(); b.setAttribute('aria-pressed', 'true'); showOsd(`${H.icon('playSolid')} ${H.t('Channel surf')}`);
        surfTimer = setInterval(() => {
          if (!el.isConnected) { clearInterval(surfTimer); return; }
          if (!document.hidden) select((cur.pick % 10) + 1, false);
        }, 3000);
        break;
    }
  });
}


/* ---------- drinks: the fridge door swings open when it scrolls into view ---------- */
function setupFridge(el, fridge) {
  const set = open => fridge.classList.toggle('is-open', open);
  const io = new IntersectionObserver(es => {
    if (es[0].isIntersecting) { setTimeout(() => set(true), reduceMotion() ? 0 : 350); io.disconnect(); }
  }, { threshold: 0.45 });
  io.observe(fridge);
  fridge.addEventListener('click', e => {
    if (e.target.closest('[data-fridge]')) set(!fridge.classList.contains('is-open'));
    else if (e.target.closest('[data-pick]')) set(true);
  });
}


/* ---------- mobiles: three phone mockups, the chosen one in the middle ---------- */
function phoneScreen(it) {
  const brand = first(it.meta), year = last(it.meta);
  const comm = H.community(it);
  const rows = [[H.t('Brand'), brand], [H.t('Year'), year], ...(it.tags || []).slice(0, 2).map(g => [H.t('Highlight'), H.tag ? H.tag(g) : g])];
  return `<div class="xm__screen">
    <div class="xm__status"><b>9:41</b><span><i></i><i></i><i></i></span></div>
    <div class="xm__app"><span class="xm__logo">100</span><b>Top 100</b><span class="xm__avatar"></span></div>
    <p class="xm__hello">${H.t('Phones')} · #${it.rank}</p>
    <div class="xm__card">
      <small>${H.t('Score')}</small>
      <b>${comm.rating.toFixed(1)}</b>
      <span>${H.fmt(comm.votes)} ${H.t('votes')}</span>
      ${it.img ? H.thumb(it, 'xm__pic') : ''}
    </div>
    <ul class="xm__rows">${rows.map(([k, v]) => `<li><span class="xm__ico"></span><span>${H.esc(k)}</span><b>${H.esc(v)}</b></li>`).join('')}</ul>
    <div class="xm__nav"><i></i><i></i><i></i><i></i></div>
  </div>`;
}
function renderPhones() {
  const box = cur?.root.querySelector('.xm__phones');
  if (!box) return;
  const at = n => cur.items[n - 1];
  const [l, c, r] = [at(cur.pick - 1), at(cur.pick), at(cur.pick + 1)];
  const fill = (sel, it) => {
    const el = box.querySelector(sel);
    el.innerHTML = it ? phoneScreen(it) : '';
    el.classList.toggle('is-empty', !it);
    if (el.tagName === 'BUTTON') el.disabled = !it;
  };
  fill('.xm__phone--l', l); fill('.xm__phone--c', c); fill('.xm__phone--r', r);
}

/* ---------- apps: macOS-style dock with magnification ---------- */
function setupDock(el, dock) {
  const items = [...dock.querySelectorAll('.dock__item')];
  const reset = () => items.forEach(i => i.style.setProperty('--m', 0));
  dock.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || reduceMotion()) return;
    items.forEach(i => {
      const r = i.getBoundingClientRect();
      const d = Math.abs(e.clientX - (r.left + r.width / 2));
      i.style.setProperty('--m', Math.max(0, 1 - d / 140).toFixed(3));
    });
  });
  dock.addEventListener('pointerleave', reset);
  dock.addEventListener('click', e => {
    const b = e.target.closest('.dock__item');
    if (!b || reduceMotion()) return;
    b.classList.remove('is-bouncing'); void b.offsetWidth; b.classList.add('is-bouncing');
  });
}
function renderDeskIcon() {
  const slot = cur?.root.querySelector('[data-bind-app]');
  if (!slot) return;
  const tile = cur.root.querySelector(`.dock__item[data-pick="${cur.pick}"] .dock__tile`);
  slot.innerHTML = tile ? tile.outerHTML : '';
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
