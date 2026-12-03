/* Top 100 — static-site glue for the original pages.
 * Replaces what the Laravel backend used to do:
 *  - fills names and scores from data/<category>.json
 *  - saves ratings in this browser (the old form posted to a broken route)
 *  - real search in the home page's morph-search overlay
 *  - local sign-in / register / logout (no server: nothing leaves the device)
 *  - My Lists shows what you rated; the admin panel edits the lists locally
 *  - registers the service worker (offline / installable PWA)
 */
(function () {
  'use strict';

  var script = document.currentScript;
  var ROOT = (script && script.getAttribute('data-root')) || './';
  var CATS = [
    { id: 'cafes', name: 'Cafés', icon: 'fa-coffee' },
    { id: 'restaurants', name: 'Restaurants', icon: 'fa-cutlery' },
    { id: 'drinks', name: 'Drinks', icon: 'fa-beer' },
    { id: 'places', name: 'Places', icon: 'fa-map-marker' },
    { id: 'mobiles', name: 'Mobiles', icon: 'fa-tablet' },
    { id: 'music', name: 'Music', icon: 'fa-music' },
    { id: 'books', name: 'Books', icon: 'fa-book' },
    { id: 'series', name: 'Series', icon: 'fa-television' },
    { id: 'movies', name: 'Movies', icon: 'fa-film' },
    { id: 'apps', name: 'Apps', icon: 'fa-th-large' },
  ];
  var catById = {};
  CATS.forEach(function (c) { catById[c.id] = c; });

  // ---------- storage ----------
  function load(key, fallback) {
    try { var v = localStorage.getItem('t100:' + key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  }
  function save(key, val) {
    try { localStorage.setItem('t100:' + key, JSON.stringify(val)); } catch (e) {}
  }
  function slug(s) {
    return String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9؀-ۿ]+/g, '-').replace(/^-+|-+$/g, '');
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // Fold Arabic letter variants and Latin accents so search is forgiving.
  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ًͯ-ٟـ]/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
  }

  var user = load('user', null);
  var ratings = load('ratings', {});

  // ---------- data ----------
  var cache = {};
  function loadCat(id) {
    if (!cache[id]) {
      cache[id] = fetch(ROOT + 'data/' + id + '.json')
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (items) {
          // Apply edits made in the admin panel on this device.
          var over = (load('overrides', {}))[id] || {};
          return items.map(function (it) {
            var o = over[it.rank];
            return o ? Object.assign({}, it, o) : it;
          });
        });
    }
    return cache[id];
  }
  function loadAll() {
    return Promise.all(CATS.map(function (c) {
      return loadCat(c.id).then(function (items) { return { cat: c, items: items }; }, function () { return { cat: c, items: [] }; });
    }));
  }
  function key(cat, it) { return cat + '/' + slug(it.name); }
  function score(cat, it) {
    var mine = ratings[key(cat, it)];
    var votes = it.votes || 0;
    var s = mine ? (it.rating * votes + mine) / (votes + 1) : it.rating;
    return (Math.round(s * 10) / 10).toFixed(1);
  }

  // ---------- page context ----------
  var m = location.pathname.match(/\/categories\/(\w+)\.html$/);
  var CAT = m && catById[m[1]] ? m[1] : null;
  var PAGE = (location.pathname.match(/([\w-]+)\.html$/) || [, 'index'])[1];

  // ---------- auth (local only) ----------
  // Each <template data-auth> is followed by an inline call to this, so the
  // signed-in / guest markup is in place before the original page scripts run.
  function expandAuth(t) {
    if (!t || t.tagName !== 'TEMPLATE' || !t.parentNode) return;
    var state = user ? 'user' : 'guest';
    if (t.getAttribute('data-auth') === state) {
      var frag = t.content.cloneNode(true);
      [].slice.call(frag.querySelectorAll('[data-user-name]')).forEach(function (el) {
        el.textContent = user ? user.name : 'Top 100';
      });
      t.parentNode.insertBefore(frag, t);
    }
    t.parentNode.removeChild(t);
  }
  function applyAuth() {
    [].slice.call(document.querySelectorAll('template[data-auth]')).forEach(expandAuth);
  }

  function signIn(form, isRegister) {
    var get = function (n) { var el = form.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ''; };
    var email = get('email');
    var name = get('name') || (email.split('@')[0] || 'Guest');
    if (isRegister) {
      var pw = get('password'), pc = get('password_confirmation');
      if (pc && pw !== pc) { alert('The passwords do not match.'); return; }
    }
    // Only the name and e-mail are kept, in this browser. Passwords are never stored.
    user = { name: name, email: email };
    save('user', user);
    location.href = ROOT + 'index.html';
  }

  // ---------- category pages ----------
  var current = 0; // position whose rate button was clicked last

  function fillCategory() {
    loadCat(CAT).then(function (items) {
      items.forEach(function (it) {
        var pos = it.rank;
        [].slice.call(document.querySelectorAll('[data-n="' + pos + '"]')).forEach(function (el) {
          el.textContent = it.name;
          el.setAttribute('title', it.description || it.name);
        });
        [].slice.call(document.querySelectorAll('[data-s="' + pos + '"]')).forEach(function (el) {
          el.textContent = score(CAT, it);
        });
        var mine = ratings[key(CAT, it)];
        if (mine) markRated(pos, mine);
        if (CAT === 'places') {
          [].slice.call(document.querySelectorAll('a[data-map="' + pos + '"]')).forEach(function (a) {
            a.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(it.name + ', Egypt');
            a.target = '_blank';
            a.rel = 'noopener';
          });
        }
      });
      // Arriving from search: scroll to the item and highlight it.
      var h = location.hash.match(/^#item-(\d+)$/);
      if (h) highlight(+h[1]);
    }).catch(function () {});
  }

  function rateEls(pos) {
    return [].slice.call(document.querySelectorAll('.rate' + pos)).filter(function (el) {
      return !el.closest('.modal');
    });
  }

  function markRated(pos, n) {
    rateEls(pos).forEach(function (el) {
      el.setAttribute('title', 'Your rating: ' + n + '/10');
      var icon = el.querySelector('.fa-star-o');
      if (icon) { icon.classList.remove('fa-star-o'); icon.classList.add('fa-star'); }
      // Replace the "rate" label with your score.
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      var t;
      while ((t = walker.nextNode())) {
        if (/rate|\d+\/10/.test(t.nodeValue)) { t.nodeValue = t.nodeValue.replace(/rate|\d+\/10/, n + '/10'); return; }
      }
    });
  }

  function highlight(pos) {
    var el = document.querySelector('[data-n="' + pos + '"]');
    if (!el) return;
    var box = el.closest('li') || el;
    box.scrollIntoView({ block: 'center' });
    box.style.transition = 'box-shadow .3s';
    box.style.boxShadow = '0 0 0 4px #e34b2a';
    setTimeout(function () { box.style.boxShadow = ''; }, 2500);
  }

  function closeModal() {
    if (window.jQuery && jQuery.fn.modal) jQuery('.bd-example-modal-sm').modal('hide');
  }

  // Called by the original rating modal (stars 1-10).
  function rate(n) {
    n = Math.max(1, Math.min(10, parseInt(n, 10) || 0));
    if (!CAT || !current) { closeModal(); return; }
    if (!user) {
      closeModal();
      if (confirm('Log in to rate. Go to the login page?')) location.href = ROOT + 'login.html';
      return;
    }
    loadCat(CAT).then(function (items) {
      var it = items[current - 1];
      if (!it) return;
      ratings = load('ratings', {});
      ratings[key(CAT, it)] = n;
      save('ratings', ratings);
      [].slice.call(document.querySelectorAll('[data-s="' + current + '"]')).forEach(function (el) {
        el.textContent = score(CAT, it);
      });
      markRated(current, n);
      closeModal();
    });
  }

  // ---------- search (home page morph search) ----------
  function initSearch() {
    var box = document.getElementById('morphsearch');
    if (!box) return;
    var input = box.querySelector('.morphsearch-input');
    var content = box.querySelector('.morphsearch-content');
    var original = content.innerHTML;
    var all = null;
    var first = null;

    // "Recent" column: categories you actually opened.
    function recentColumn() {
      var recent = load('recent', []).filter(function (id) { return catById[id]; }).slice(0, 4);
      if (!recent.length) return;
      var cols = content.querySelectorAll('.dummy-column');
      var col = cols[cols.length - 1];
      col.innerHTML = '<h2>Recent</h2>' + recent.map(function (id) {
        var c = catById[id];
        return '<a class="dummy-media-object" href="' + ROOT + 'categories/' + id + '.html"><i class="fa ' + c.icon + '" aria-hidden="true"></i> <h3>' + esc(c.name) + '</h3></a>';
      }).join('');
    }
    recentColumn();
    original = content.innerHTML;

    // The search sits inside the wide resize-slider, which the browser scrolls
    // sideways when the input gets focus; keep it pinned while search is open.
    var scroller = box.parentElement;
    scroller.addEventListener('scroll', function () {
      if (scroller.scrollLeft && (box.classList.contains('open') || document.activeElement === input)) scroller.scrollLeft = 0;
    });
    input.addEventListener('focus', function () {
      scroller.scrollLeft = 0;
      setTimeout(function () { scroller.scrollLeft = 0; }, 50);
    });

    function render(q) {
      var nq = norm(q).trim();
      first = null;
      if (!nq) { content.innerHTML = original; return; }
      var words = nq.split(/\s+/);
      var groups = [];
      all.forEach(function (g) {
        var hits = [];
        var catHit = words.every(function (w) { return norm(g.cat.name + ' ' + g.cat.id).indexOf(w) >= 0; });
        g.items.forEach(function (it) {
          var hay = norm([it.name, it.nameAr, it.meta, (it.tags || []).join(' ')].join(' '));
          if (words.every(function (w) { return hay.indexOf(w) >= 0; })) {
            var nn = norm(it.name);
            hits.push({ it: it, s: (nn.indexOf(nq) === 0 ? 0 : nn.indexOf(nq) > 0 ? 1 : 2) * 1000 + it.rank });
          }
        });
        hits.sort(function (a, b) { return a.s - b.s; });
        if (hits.length || catHit) groups.push({ cat: g.cat, hits: hits, catHit: catHit, best: hits.length ? hits[0].s : 500 });
      });
      groups.sort(function (a, b) { return a.best - b.best; });
      if (!groups.length) {
        content.innerHTML = '<div class="dummy-column"><h2>No results</h2><a class="dummy-media-object" href="' + ROOT + 'categories.html"><i class="fa fa-align-right" aria-hidden="true"></i><h3>Browse all categories</h3></a></div>';
        return;
      }
      content.innerHTML = groups.slice(0, 6).map(function (g) {
        var links = g.hits.slice(0, 6).map(function (h) {
          var href = ROOT + 'categories/' + g.cat.id + '.html#item-' + h.it.rank;
          if (!first) first = href;
          return '<a class="dummy-media-object" href="' + href + '"><i class="fa ' + g.cat.icon + '" aria-hidden="true"></i> <h3>' +
            h.it.rank + '. ' + esc(h.it.name) + '</h3></a>';
        });
        if (!g.hits.length) {
          var href = ROOT + 'categories/' + g.cat.id + '.html';
          if (!first) first = href;
          links.push('<a class="dummy-media-object" href="' + href + '"><i class="fa ' + g.cat.icon + '" aria-hidden="true"></i><h3>Top 100 ' + esc(g.cat.name) + '</h3></a>');
        }
        return '<div class="dummy-column"><h2>' + esc(g.cat.name) + (g.hits.length > 6 ? ' (' + g.hits.length + ')' : '') + '</h2>' + links.join('') + '</div>';
      }).join('');
    }

    var timer;
    input.addEventListener('input', function () {
      var q = input.value;
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (all) render(q);
        else loadAll().then(function (a) { all = a; render(input.value); });
      }, 80);
    });
    input.addEventListener('focus', function () { if (!all) loadAll().then(function (a) { all = a; }); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); if (first) location.href = first; }
    });
  }

  // ---------- My Lists ----------
  function initLists() {
    var side = document.querySelector('.list-group.m-b-md');
    var main = document.querySelector('.col-md-7 .media-list');
    if (!side || !main) return;
    var links = [].slice.call(side.querySelectorAll('a.list-group-item'));
    links.forEach(function (a, i) {
      var c = CATS[i];
      if (!c) return;
      a.href = '#' + c.id;
      a.setAttribute('data-cat', c.id);
    });

    function show(id) {
      var c = catById[id] || CATS[0];
      links.forEach(function (a) { a.classList.toggle('active', a.getAttribute('data-cat') === c.id); });
      loadCat(c.id).then(function (items) {
        ratings = load('ratings', {});
        var mine = items.filter(function (it) { return ratings[key(c.id, it)]; });
        var html = '<li class="list-group-item p-a"><h3 class="m-a-0"><i class="fa ' + c.icon + '" aria-hidden="true"></i> ' + esc(c.name) + '</h3></li>';
        if (!mine.length) {
          html += '<li class="list-group-item media p-a"><div class="media-body"><div class="media-heading">You haven\'t rated any ' + esc(c.name.toLowerCase()) +
            ' yet. <a href="' + ROOT + 'categories/' + c.id + '.html"><strong>Open the top 100 ' + esc(c.name.toLowerCase()) + '</strong></a></div></div></li>';
        }
        mine.forEach(function (it) {
          html += '<li class="list-group-item media p-a"><div class="media-left"><span class="icon text-muted">' + it.rank + '</span></div>' +
            '<div class="media-body"><small class="pull-right text-muted"><a href="#" data-remove="' + esc(key(c.id, it)) + '"><i class="fa fa-trash" aria-hidden="true"></i> Remove</a></small>' +
            '<div class="media-heading"><a href="' + ROOT + 'categories/' + c.id + '.html#item-' + it.rank + '"><strong>' + esc(it.name) + '</strong></a>' +
            ' &mdash; your rating <strong>' + ratings[key(c.id, it)] + '/10</strong></div></div></li>';
        });
        main.innerHTML = html;
      });
    }

    main.addEventListener('click', function (e) {
      var a = e.target.closest('[data-remove]');
      if (!a) return;
      e.preventDefault();
      ratings = load('ratings', {});
      delete ratings[a.getAttribute('data-remove')];
      save('ratings', ratings);
      show(location.hash.slice(1));
    });
    window.addEventListener('hashchange', function () { show(location.hash.slice(1)); });

    // Default to the first category you have rated something in.
    var start = location.hash.slice(1);
    if (!catById[start]) {
      var rated = Object.keys(ratings).map(function (k) { return k.split('/')[0]; });
      start = (CATS.filter(function (c) { return rated.indexOf(c.id) >= 0; })[0] || CATS[0]).id;
    }
    show(start);
  }

  // ---------- admin panel (edits stored on this device) ----------
  function adminSubmit(form) {
    var cat = form.getAttribute('data-form');
    var get = function (n) { var el = form.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ''; };
    var pos = parseInt(get('position'), 10);
    if (!catById[cat] || !(pos >= 1 && pos <= 100)) { alert('Enter a position from 1 to 100.'); return; }
    var o = {};
    if (get('name')) o.name = get('name');
    if (get('description')) o.description = get('description');
    var avg = parseFloat(get('average')) || parseFloat(get('rate'));
    if (avg >= 0 && avg <= 10) o.rating = avg;
    var votes = parseInt(get('numofrates'), 10);
    if (votes > 0) o.votes = votes;
    var all = load('overrides', {});
    all[cat] = all[cat] || {};
    all[cat][pos] = Object.assign(all[cat][pos] || {}, o);
    save('overrides', all);
    form.reset();
    alert(catById[cat].name + ' #' + pos + ' saved on this device.');
  }

  // ---------- events ----------
  // Music: the old record-player demo had no songs wired up, so clicking an
  // album opened an empty player. Open the real song on YouTube instead.
  document.addEventListener('click', function (e) {
    if (CAT !== 'music') return;
    var li = e.target.closest('li.grid__item');
    if (!li || e.target.closest('[class*="rate"]')) return;
    e.preventDefault();
    e.stopPropagation();
    var nameEl = li.querySelector('[data-n]');
    if (!nameEl) return;
    loadCat('music').then(function (items) {
      var it = items[+nameEl.getAttribute('data-n') - 1];
      if (it) window.open('https://www.youtube.com/results?search_query=' + encodeURIComponent(it.name + ' ' + (it.meta || '').split('·')[0]), '_blank', 'noopener');
    });
  }, true);

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[class*="rate"]');
    if (el && !el.closest('.modal')) {
      var mm = (el.className || '').match(/(?:^|\s)rate(\d+)(?:\s|$)/);
      if (mm) current = +mm[1];
    }
  }, true);

  document.addEventListener('submit', function (e) {
    var f = e.target;
    var action = f.getAttribute('action') || '';
    if (/login\.html$/.test(action)) { e.preventDefault(); signIn(f, false); }
    else if (/register\.html$/.test(action)) { e.preventDefault(); signIn(f, true); }
    else if (f.hasAttribute('data-form') && PAGE === 'admin-panel') { e.preventDefault(); adminSubmit(f); }
    else if (f.hasAttribute('data-form')) { e.preventDefault(); }
  });

  window.T100 = {
    rate: rate,
    auth: function (s) {
      if (s) { var t = s.previousElementSibling; s.parentNode.removeChild(s); expandAuth(t); }
    },
    logout: function () {
      user = null;
      try { localStorage.removeItem('t100:user'); } catch (err) {}
      location.href = ROOT + 'index.html';
    },
  };

  function init() {
    applyAuth();
    if (CAT) {
      var recent = load('recent', []).filter(function (id) { return id !== CAT; });
      recent.unshift(CAT);
      save('recent', recent.slice(0, 6));
      fillCategory();
    }
    if (PAGE === 'index') initSearch();
    if (PAGE === 'my-lists') initLists();
    var y = document.querySelectorAll('[data-year]');
    for (var i = 0; i < y.length; i++) y[i].textContent = new Date().getFullYear();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // ---------- PWA ----------
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register(ROOT + 'sw.js').catch(function () {});
    });
  }
})();
