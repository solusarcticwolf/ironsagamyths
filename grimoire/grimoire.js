/* =====================================================================
   Iron Saga Myths — THE CURSED GRIMOIRE
   Top nav, wax-seal button, grimoire overlay (hub / index / entry spread /
   Weaver's Threads map). Classic script. Exposes window.ISMGrimoire.
   Requires grimoire/data/greek.js (window.ISM_GRIMOIRE_DATA).
   ===================================================================== */
(function () {
  'use strict';
  if (window.ISMGrimoire && window.ISMGrimoire.__mounted) return;

  var DATA = window.ISM_GRIMOIRE_DATA;
  if (!DATA || !DATA.chapters || !DATA.chapters.greek) {
    if (window.console) console.warn('[Iron Saga Myths] Grimoire data missing — load grimoire/data/greek.js first.');
    return;
  }

  // The Grimoire follows the realm the page booted into (window.ISM_REALM_ID, set by realm-boot.js). Each chapter may
  // carry a `config` (featured pages, filters, thread layout …); Greek's own values are the defaults below.
  var REALM_ID = window.ISM_REALM_ID && DATA.chapters[window.ISM_REALM_ID] ? window.ISM_REALM_ID : 'greek';
  var CHAPTER = DATA.chapters[REALM_ID];
  var CFG = CHAPTER.config || {};
  var REALM_NAME = REALM_ID.charAt(0).toUpperCase() + REALM_ID.slice(1);
  var REALM_CFG = (window.ISM_REALM && window.ISM_REALM.id === REALM_ID) ? window.ISM_REALM : null;
  var ENTRIES = CHAPTER.entries;
  var NET = ENTRIES.filter(function (e) { return !e.noThreads; });   // entries that have a place on the connection map
  var REALMS = DATA.realms || [];
  var BY = {}, POS = {}, BYNAME = {};
  ENTRIES.forEach(function (e, i) { BY[e.id] = e; POS[e.id] = i; BYNAME[e.name] = e; });
  var TIKTOK = 'https://www.tiktok.com/@ironsagamyths';
  var STORE_KEY = REALM_ID === 'greek' ? 'ism_grimoire_v1' : 'ism_grimoire_v1_' + REALM_ID;   // bookmarks / history are kept per realm
  var DEFAULT_BM = CFG.defaultBookmarks || ['zeus', 'poseidon', 'athena', 'medusa', 'hades', 'cerberus'];
  var FEATURED = CFG.featured || ['zeus', 'medusa', 'hades', 'poseidon', 'athena', 'cerberus'];
  var BANNER_IDS = CFG.bannerIds || ['zeus', 'poseidon', 'hades', 'medusa'];
  var TYPE_COLOR = { family: '#e0b24a', rival: '#d2402c', ally: '#9fc4e4', counterpart: '#9fc4e4' };
  var TYPE_NAME = { family: 'Family', rival: 'Rival', ally: 'Ally', counterpart: 'Counterpart' };

  var mqReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var mqMobile = window.matchMedia ? window.matchMedia('(max-width: 767px)') : { matches: false };
  var mqPhone = window.matchMedia ? window.matchMedia('(max-width: 600px)') : { matches: false };

  /* ------------------------------------------------------------------ helpers */
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(s) { return String(s || '').toLowerCase().normalize ? String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') : String(s || '').toLowerCase(); }
  function shortEpi(e) { return String(e.epithet).split('·')[0].trim(); }
  function catLabel(c) { return (CFG.catLabels || { olympian: 'Olympian', underworld: 'Underworld', monster: 'Monster', titan: 'Titan', hero: 'Hero' })[c] || c; }
  function imgTag(e, cls, eager) {
    return '<img' + (cls ? ' class="' + cls + '"' : '') + ' src="' + esc(e.portrait) + '" data-fr="' + esc(e.id) + '" alt="' + esc(e.name) + '" loading="eager" decoding="sync" draggable="false" style="object-position:' + esc(e.portraitPos || 'center 20%') + '">';
  }

  /* ------------------------------------------------------------------ dynamic image framing
     Every <img data-fr="entryId"> is framed for its ACTUAL displayed size using ISM_FOCAL (focal.js + focal-points.js, built by
     tools/focal-points.py). Candidates per entry: its portrait, plus the 810x1440 mobile still (assets/mobile/scene-<id>-mobile.webp,
     or entry.frame.alt). The candidate that keeps the whole subject box in view (else most of it, best centred) wins; the portrait wins ties.
     Rectangular crops: object-position only. Round crops (Threads nodes / inspector): subject zoom via an absolutely placed image.
     Optional manual override per entry:  frame: { box:[x0,y0,x1,y1(,cx,cy)] (of the portrait), alt:'path', altBox:[...], src:'portrait'|'alt', off:true }  */
  var FOC = window.ISM_FOCAL || null;
  var FR_ROUND = '.ism-node__img, .ism-insp__img';
  var altCache = {};
  function frameCands(e) {
    if (e._cands) return e._cands;
    var fr = e.frame || {}, c = [{ src: e.portrait, box: fr.box || null, main: true }];
    // the 810x1440 mobile still of the same scene: derived from a wide-still portrait (assets/desktop/scene-X.webp), else from the entry id
    var alt = fr.alt || (/assets\/desktop\/(scene|ep)-[^/]+\.webp$/.test(e.portrait || '') ? e.portrait.replace('/desktop/', '/mobile/').replace(/\.webp$/, '-mobile.webp') : (e.id ? 'assets/mobile/scene-' + e.id + '-mobile.webp' : ''));
    if (alt && fr.src !== 'portrait' && FOC && (fr.altBox || FOC.has(alt))) c.push({ src: alt, box: fr.altBox || null });
    return (e._cands = c);
  }
  function altReady(src) {
    var c = altCache[src];
    if (!c) { var im = new Image(); c = altCache[src] = { im: im, ok: false }; im.onload = function () { c.ok = true; frameSoon(); }; im.src = src; }
    return c.ok;
  }
  function visFrac(p, b, cw, ch) {   // share of the subject box inside the cw x ch window, and how far its centre is off-centre
    var dw = p.w, dh = p.h, x0 = p.x + b.x0 * dw, x1 = p.x + b.x1 * dw, y0 = p.y + b.y0 * dh, y1 = p.y + b.y1 * dh;
    var vx = Math.max(0, Math.min(x1, cw) - Math.max(x0, 0)), vy = Math.max(0, Math.min(y1, ch) - Math.max(y0, 0));
    var area = Math.max(1, (x1 - x0) * (y1 - y0));
    var mx = (x0 + x1) / 2 / cw - 0.5, my = (y0 + y1) / 2 / ch - 0.5;
    return { vis: (vx * vy) / area, off: Math.sqrt(mx * mx + my * my) };
  }
  function frameOne(img) {
    var e = BY[img.getAttribute('data-fr')], cw = img.offsetWidth, ch = img.offsetHeight;
    if (!e || !FOC || !cw || !ch || (e.frame && e.frame.off)) return;
    var round = !!img.closest(FR_ROUND), pr = img.parentNode, k = round && pr ? pr.offsetWidth : 0;
    if (round && k) { cw = ch = k; }
    var cands = frameCands(e), best = null, bs = -1;
    cands.forEach(function (c, i) {
      if (!c.main && !altReady(c.src)) return;                       // never swap to an image that is not loaded yet
      var b = c.box ? { x0: c.box[0], y0: c.box[1], x1: c.box[2], y1: c.box[3], cx: c.box[4] == null ? (c.box[0] + c.box[2]) / 2 : c.box[4], cy: c.box[5] == null ? (c.box[1] + c.box[3]) / 2 : c.box[5] } : FOC.imageBox(c.src);
      if (!b) return;
      var o = c.box ? { box: c.box.length > 4 ? c.box : [c.box[0], c.box[1], c.box[2], c.box[3]], ar: null } : {};
      var p = FOC.place(c.src, cw, ch, round ? { mode: 'subject', fill: 0.9, maxZoom: 2.2, box: o.box } : { box: o.box });
      var f = visFrac(p, b, cw, ch), score = f.vis - 0.3 * f.off + (c.main ? 0.08 : 0) + (e.frame && e.frame.src === 'alt' && !c.main ? 1 : 0);
      if (score > bs) { bs = score; best = { c: c, p: p, o: o }; }
    });
    if (!best) return;
    var src = best.c.src;
    if (img.getAttribute('data-fr-src') !== src) { img.setAttribute('data-fr-src', src); if (img.getAttribute('src') !== src) img.setAttribute('src', src); }
    if (round) {
      var p = best.p, st = img.style;
      st.position = 'absolute'; st.maxWidth = 'none'; st.left = p.left; st.top = p.top; st.width = p.width; st.height = p.height; st.objectFit = 'fill';
    } else {
      img.style.objectPosition = FOC.objectPosition(src, cw, ch, { box: best.o.box });
    }
  }
  var frT = 0;
  function frameAll() {
    frT = 0;
    if (!FOC) return;
    $$('img[data-fr]').forEach(frameOne);
  }
  function frameSoon() { if (!frT) frT = window.requestAnimationFrame(frameAll); }
  function frameInit() {
    if (!FOC) return;
    // synchronous pass on DOM changes (before paint: the page-turn / show never sees the old crop), plus on resize
    var busy = false, mo = new MutationObserver(function (ms) {
      if (busy) return;
      busy = true;
      ms.forEach(function (m) { for (var i = 0; i < m.addedNodes.length; i++) { var n = m.addedNodes[i]; if (n.nodeType !== 1) continue; if (n.matches && n.matches('img[data-fr]')) frameOne(n); if (n.querySelectorAll) $$('img[data-fr]', n).forEach(frameOne); } });
      busy = false;
    });
    mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', frameSoon);
    // warm the tall-crop stills so a swap never waits on the network
    setTimeout(function () { ENTRIES.forEach(function (e) { frameCands(e).forEach(function (c) { if (!c.main) altReady(c.src); }); }); }, 600);
    frameAll();
  }
  var NAME_RE = new RegExp('\\b(' + ENTRIES.map(function (e) { return e.name; }).join('|') + ')\\b', 'g');
  function linkify(txt, selfId) {
    return esc(txt).replace(NAME_RE, function (m) {
      var e = BYNAME[m];
      if (!e || e.id === selfId) return m;
      return '<a href="#grimoire/' + e.id + '" data-entry="' + e.id + '">' + m + '</a>';
    });
  }

  /* ------------------------------------------------------------------ storage */
  var store = (function () {
    var s = null;
    try { s = JSON.parse(window.localStorage.getItem(STORE_KEY)); } catch (e) { s = null; }
    if (!s || typeof s !== 'object') s = {};
    if (!Array.isArray(s.bookmarks)) s.bookmarks = DEFAULT_BM.slice();
    if (!Array.isArray(s.recent)) s.recent = [];
    s.bookmarks = s.bookmarks.filter(function (id) { return BY[id]; });
    s.recent = s.recent.filter(function (id) { return BY[id]; });
    return s;
  })();
  function save() { try { window.localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) { /* private mode */ } }
  function addRecent(id) {
    store.recent = [id].concat(store.recent.filter(function (x) { return x !== id; })).slice(0, 8);
    save();
  }
  function isBookmarked(id) { return store.bookmarks.indexOf(id) > -1; }

  /* ------------------------------------------------------------------ relationship graph */
  var PRI = { counterpart: 0, ally: 1, family: 2, rival: 3 };
  var EDGES = [], ADJ = {};
  (function () {
    var map = {};
    ENTRIES.forEach(function (e) {
      ADJ[e.id] = [];
      (e.links || []).forEach(function (l) {
        if (!BY[l.target] || l.target === e.id) return;
        var k = e.id < l.target ? e.id + '|' + l.target : l.target + '|' + e.id;
        if (!map[k]) { map[k] = { a: e.id < l.target ? e.id : l.target, b: e.id < l.target ? l.target : e.id, type: l.type, links: [] }; EDGES.push(map[k]); }
        var ed = map[k];
        if ((PRI[l.type] || 0) > (PRI[ed.type] || 0)) ed.type = l.type;
        ed.links.push({ from: e.id, label: l.label, type: l.type });
      });
    });
    EDGES.forEach(function (ed) {
      [[ed.a, ed.b], [ed.b, ed.a]].forEach(function (p) {
        var own = null, other = null;
        ed.links.forEach(function (l) { if (l.from === p[0]) own = own || l; else other = other || l; });
        var l = own || other;
        ADJ[p[0]].push({ id: p[1], edge: ed, type: l.type, label: l.label, own: !!own });
      });
    });
  })();

  /* ------------------------------------------------------------------ state */
  var state = {
    open: false, view: null, id: null, filter: 'all', scrollY: 0, lastFocus: null,
    rendered: false, prevBook: false, flipT: 0, openT: 0, rsT: 0, page: 0, total: 1, per: 2, q: '', sealT: 0, hideT: 0, toastT: 0, navActive: 'trials', quiet: false
  };
  var nav, fab, root, shell, headEl, tabsEl, spread, footEl, threadsEl, toastEl, bookEl, soundBtn, soundLbl;

  /* ------------------------------------------------------------------ realm switcher (top nav, next to Gates) */
  var SW_REALMS = [
    { id: 'greek', name: 'Greek', sub: 'Olympus & the Underworld' },
    { id: 'norse', name: 'Norse', sub: 'Asgard & Helheim' },
    { id: 'egyptian', name: 'Egyptian', sub: 'Giza & the Duat' },
    { id: 'japanese', name: 'Japanese', sub: 'Takamagahara & Yomi' }
  ];
  function realmOpen(id) { var R = window.ISM_REALMS; return !!(R && R[id] && R[id].open); }
  function swMenuItems(drawer) {
    return SW_REALMS.map(function (r) {
      var cur = r.id === REALM_ID, sealed = !realmOpen(r.id);
      return '<li role="none"><button type="button" role="' + (drawer ? 'button' : 'menuitem') + '" class="ism-realmsw__item' + (cur ? ' is-current' : '') + (sealed ? ' is-sealed' : '') + '" data-realm-pick="' + r.id + '"' +
        (cur ? ' aria-current="true"' : '') + ' aria-label="' + esc(r.name + ' realm' + (cur ? ' — current' : sealed ? ' — being forged' : '')) + '"><b>' + esc(r.name) + '</b><small>' + esc(sealed ? 'Being forged' : cur ? 'You are here' : r.sub) + '</small></button></li>';
    }).join('');
  }
  function realmSwitcherHtml() {
    return '<div class="ism-realmsw" data-realmsw>' +
      '<button type="button" class="ism-nav__link ism-realmsw__btn" aria-haspopup="true" aria-expanded="false" aria-controls="ismRealmMenu" aria-label="Switch realm — current: ' + esc(REALM_NAME) + '">' +
      '<span class="ism-realmsw__lab">Realm</span><b class="ism-realmsw__cur">' + esc(REALM_NAME) + '</b><i class="ism-realmsw__chev" aria-hidden="true"></i></button>' +
      '<ul class="ism-realmsw__menu" id="ismRealmMenu" role="menu" aria-label="Realms" hidden>' + swMenuItems(false) + '</ul></div>';
  }
  function setRealmMenu(on) {
    var w = nav && $('[data-realmsw]', nav); if (!w) return;
    var b = $('.ism-realmsw__btn', w), m = $('.ism-realmsw__menu', w);
    m.hidden = !on; b.setAttribute('aria-expanded', on ? 'true' : 'false'); w.classList.toggle('is-open', !!on);
    m.style.left = ''; m.style.transform = '';
    if (on) {
      var wr = w.getBoundingClientRect(), mr = m.getBoundingClientRect();
      var left = Math.max(8, Math.min(mr.left, window.innerWidth - mr.width - 8));
      if (Math.abs(left - mr.left) > 0.5) {
        m.style.left = (left - wr.left).toFixed(1) + 'px';
        m.style.transform = 'none';
      }
    }
  }
  function pickRealm(id) {
    setRealmMenu(false); setDrawer(false);
    if (id === REALM_ID) return;
    var T0 = window.__trials;
    if (realmOpen(id)) {
      if (state.open) close();
      if (T0 && T0.switchRealm) T0.switchRealm(id);
      else if (window.ISM_GO_REALM) window.ISM_GO_REALM(id);
      else if (window.ISM_REALM_URL) window.location.href = window.ISM_REALM_URL(id);
    } else {
      // Egyptian is still being forged: same modal the gate shows
      if (state.open) close();
      if (T0 && T0.openForge && T0.realmIndex) { var i = T0.realmIndex(id); if (i >= 0) T0.openForge(i); }
      else toast('The ' + id.charAt(0).toUpperCase() + id.slice(1) + ' realm is still being forged');
    }
  }

  /* ------------------------------------------------------------------ build chrome */
  function buildNav() {
    nav = document.createElement('nav');
    nav.className = 'ism-nav';
    nav.setAttribute('aria-label', 'Primary');
    nav.innerHTML =
      '<a class="ism-nav__brand" href="#" data-nav="trials" aria-label="Iron Saga Myths — begin the Trials"><span class="ism-nav__sigil" aria-hidden="true"></span><span class="ism-nav__word">Iron Saga <b>Myths</b></span></a>' +
      '<div class="ism-nav__links" role="group" aria-label="Sections">' +
      realmSwitcherHtml() +
      '<button type="button" class="ism-nav__link" data-nav="gates" aria-label="Gates — return to the realm gate">Gates</button>' +
      '<button type="button" class="ism-nav__link is-active" data-nav="trials">Trials</button>' +
      '<button type="button" class="ism-nav__link" data-nav="grimoire">Grimoire</button>' +
      '<button type="button" class="ism-nav__link" data-nav="episodes">Episodes</button></div>' +
      '<div class="ism-nav__right">' +
      '<button type="button" class="ism-nav__sound" aria-pressed="false" aria-label="Toggle ambient sound"><span class="ism-nav__bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="ism-nav__soundtxt">Sound off</span></button>' +
      '<a class="ism-nav__follow" href="' + TIKTOK + '" target="_blank" rel="noopener" aria-label="Follow @ironsagamyths on TikTok">Follow</a>' +
      '<button type="button" class="ism-nav__menu" aria-label="Menu" aria-expanded="false" aria-controls="ismNavDrawer"><span></span></button></div>' +
      '<div class="ism-nav__drawer" id="ismNavDrawer">' +
      '<div class="ism-realmsw ism-realmsw--drawer" role="group" aria-label="Realms"><p class="ism-realmsw__head">Realm</p><ul>' + swMenuItems(true) + '</ul></div>' +
      '<button type="button" class="ism-nav__link" data-nav="gates" aria-label="Gates — return to the realm gate">Gates</button>' +
      '<button type="button" class="ism-nav__link is-active" data-nav="trials">Trials</button>' +
      '<button type="button" class="ism-nav__link" data-nav="grimoire">Grimoire</button>' +
      '<button type="button" class="ism-nav__link" data-nav="episodes">Episodes</button>' +
      '<a class="ism-nav__follow" href="' + TIKTOK + '" target="_blank" rel="noopener">Follow</a></div>';
    var settings = document.createElement('div');
    settings.className = 'ism-settings';
    settings.innerHTML =
      '<button type="button" class="ism-settings__toggle" aria-label="Settings" aria-haspopup="true" aria-expanded="false" aria-controls="ismSettings" title="Settings">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2 3 3.5-.5.8 3.5 3.2 1.7-1.5 3.3 1.5 3.3-3.2 1.7-.8 3.5-3.5-.5-2 3-2-3-3.5.5-.8-3.5-3.2-1.7 1.5-3.3L2.5 9.7l3.2-1.7.8-3.5L10 5z" transform="translate(0 0)"/><circle cx="12" cy="13" r="3"/></svg></button>' +
      '<div class="ism-settings__panel" id="ismSettings" role="group" aria-label="Settings" hidden data-lenis-prevent>' +
      '<p class="ism-settings__title">Settings</p>' +
      '<button type="button" role="switch" aria-checked="false" data-setting="guided"><span>Guided scrolling<small>Glide from one scene to the next</small></span><i aria-hidden="true"></i></button>' +
      '<button type="button" role="switch" aria-checked="false" data-setting="sound"><span>Sound</span><i aria-hidden="true"></i></button>' +
      '<button type="button" role="switch" aria-checked="false" data-setting="motion"><span>Reduce motion<small>Reloads this scene with the new setting</small></span><i aria-hidden="true"></i></button>' +
      '</div>';
    var navFollow = $('.ism-nav__right .ism-nav__follow', nav);
    navFollow.parentNode.insertBefore(settings, navFollow.nextSibling);
    var settingsBtn = $('.ism-settings__toggle', settings), settingsPanel = $('.ism-settings__panel', settings);
    function syncSettings() {
      var T0 = window.__trials, snd = document.getElementById('soundToggle');
      if (T0) {
        $('[data-setting="guided"]', settings).setAttribute('aria-checked', String(T0.guided().enabled));
        $('[data-setting="motion"]', settings).setAttribute('aria-checked', String(T0.reducedMotion()));
      }
      $('[data-setting="sound"]', settings).setAttribute('aria-checked', String(!!snd && snd.getAttribute('aria-pressed') === 'true'));
    }
    function showSettings(on) {
      settingsPanel.hidden = !on;
      settingsBtn.setAttribute('aria-expanded', String(on));
      if (on) { setDrawer(false); syncSettings(); }
    }
    settings.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (ev.target.closest('.ism-settings__toggle')) { showSettings(settingsPanel.hidden); return; }
      var b = ev.target.closest('[data-setting]'); if (!b) return;
      var T0 = window.__trials, k = b.getAttribute('data-setting');
      if (k === 'guided' && T0) T0.setGuided(!T0.guided().enabled);
      else if (k === 'sound') {
        var snd = document.getElementById('soundToggle');
        if (snd) {
          forwardingSound = true;
          try { snd.click(); } finally { forwardingSound = false; }
        }
        setTimeout(syncSound, 30);
      }
      else if (k === 'motion' && T0) {
        try {
          localStorage.setItem('ism-reduce-motion', T0.reducedMotion() ? '0' : '1');
          if (!T0.gate.locked) sessionStorage.setItem('ism-motion-position', String(T0.progress()));
        } catch (e) { return; }
        location.reload();
      }
      setTimeout(syncSettings, 40);
    });
    var forwardingSound = false;
    document.addEventListener('click', function (ev) {
      if (!forwardingSound && !settingsPanel.hidden && !settings.contains(ev.target)) showSettings(false);
      var sw = $('[data-realmsw]', nav);
      if (sw && sw.classList.contains('is-open') && !sw.contains(ev.target)) setRealmMenu(false);
    });
    nav.addEventListener('keydown', function (ev) {
      var sw = $('[data-realmsw]', nav); if (!sw || !sw.classList.contains('is-open')) return;
      var items = $$('.ism-realmsw__item', sw), i = items.indexOf(document.activeElement);
      if (ev.key === 'Escape') { setRealmMenu(false); $('.ism-realmsw__btn', sw).focus({ preventScroll: true }); ev.stopPropagation(); }
      else if (ev.key === 'ArrowDown') { ev.preventDefault(); items[(i + 1) % items.length].focus({ preventScroll: true }); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); items[(i - 1 + items.length) % items.length].focus({ preventScroll: true }); }
      else if (ev.key === 'Tab') setRealmMenu(false);
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !settingsPanel.hidden) { showSettings(false); settingsBtn.focus({ preventScroll: true }); ev.stopPropagation(); }
    });
    document.body.appendChild(nav);
    soundBtn = $('.ism-nav__sound', nav);
    soundLbl = $('.ism-nav__soundtxt', nav);

    nav.addEventListener('click', function (ev) {
      var rp = ev.target.closest('[data-realm-pick]');
      if (rp) { ev.preventDefault(); pickRealm(rp.getAttribute('data-realm-pick')); return; }
      var rb = ev.target.closest('.ism-realmsw__btn');
      if (rb) { ev.preventDefault(); var wsw = rb.closest('[data-realmsw]'); setRealmMenu(!wsw.classList.contains('is-open')); if (!wsw.classList.contains('is-open')) return; var first = $('.ism-realmsw__item', wsw); if (first) first.focus({ preventScroll: true }); return; }
      var t = ev.target.closest('[data-nav]');
      if (t) {
        ev.preventDefault();
        setDrawer(false);
        var k = t.getAttribute('data-nav');
        if (k === 'gates') {
          if (state.open) close();
          setNavActive('gates');
          if (window.__trials && window.__trials.goGate) window.__trials.goGate();
        }
        else if (k === 'trials') goTrials();
        else if (k === 'grimoire') { if (state.open) go(state.view || 'hub', state.id); else openLast(); }
        else if (k === 'episodes') goEpisodes();
        return;
      }
      if (ev.target.closest('.ism-nav__sound')) { var tg = $('#soundToggle'); if (tg) tg.click(); setTimeout(syncSound, 30); return; }
      if (ev.target.closest('.ism-nav__menu')) { setDrawer(!nav.classList.contains('is-drawer')); }
    });
  }
  function setDrawer(on) {
    nav.classList.toggle('is-drawer', !!on);
    var m = $('.ism-nav__menu', nav);
    if (m) m.setAttribute('aria-expanded', on ? 'true' : 'false');
  }
  function setNavActive(k) {
    state.navActive = k;
    $$('.ism-nav__link', nav).forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-nav') === k); });
  }
  function syncSound() {
    var settingsSound = document.querySelector('.ism-settings [data-setting="sound"]');
    var originalSound = document.getElementById('soundToggle');
    if (settingsSound && originalSound) settingsSound.setAttribute('aria-checked', String(originalSound.getAttribute('aria-pressed') === 'true'));
    var tg = $('#soundToggle');
    if (!tg) { soundBtn.style.display = 'none'; return; }
    var on = tg.getAttribute('aria-pressed') === 'true';
    soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    soundLbl.textContent = on ? 'Sound on' : 'Sound off';
  }
  function watchSound() {
    var tg = $('#soundToggle');
    syncSound();
    if (!tg || !window.MutationObserver) return;
    new MutationObserver(syncSound).observe(tg, { attributes: true, attributeFilter: ['aria-pressed', 'class'], subtree: true, childList: true, characterData: true });
  }

  function buildFab() {
    fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'ism-seal-fab';
    fab.setAttribute('aria-label', 'Open the Grimoire');
    fab.innerHTML = '<span class="ism-seal-fab__label">Open the Grimoire</span><span class="ism-seal-fab__wax" aria-hidden="true"><i></i></span>';
    fab.addEventListener('click', function () {
      var t = fabTarget();
      if (t.view === 'entry') openView('entry', t.id);
      else if (t.view === 'threads') openView('threads');
      else openView('hub');
    });
    document.body.appendChild(fab);
    fabSync();
    setInterval(fabSync, 250);
  }

  /* The seal button follows the journey: it opens the entry of the scene (or the Threads map at the finale).
     Data sources: window.__trials (keys, chapter()) and window.ISMV2.LORE[key].entry (realm lore table). */
  function fabTarget() {
    var T = window.__trials, V = window.ISMV2, keys, ci, key, d;
    try {
      keys = T && T.keys; ci = T && T.chapter ? T.chapter() : -1;
      if (!keys || ci == null || ci < 1) return { view: 'hub', label: 'Open the Grimoire', aria: 'Open the Grimoire' };
      key = keys[ci];
      if (ci === keys.length - 1) return { view: 'threads', label: 'Open the Grimoire · Threads', aria: 'Open the Grimoire at the Threads connection map' };
      d = V && V.LORE && V.LORE[key];
      if (d && d.entry && BY[String(d.entry).toLowerCase()]) {
        var id = String(d.entry).toLowerCase();
        var nm = String(d.name || (BY[id] && BY[id].name) || '').split(/\s*&\s*/)[0];
        return { view: 'entry', id: id, label: 'Open the Grimoire · ' + nm, aria: 'Open ' + nm + ' in the Grimoire' };
      }
    } catch (e) { /* fall through */ }
    return { view: 'hub', label: 'Open the Grimoire', aria: 'Open the Grimoire' };
  }
  function fabSync() {
    if (!fab) return;
    var t = fabTarget(), lb = fab.firstChild;
    if (lb.textContent !== t.label) lb.textContent = t.label;
    if (fab.getAttribute('aria-label') !== t.aria) fab.setAttribute('aria-label', t.aria);
  }

  function buildRoot() {
    root = document.createElement('div');
    root.id = 'ismGrimoire';
    root.className = 'ism-grim';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'The Cursed Grimoire — lore of every realm');
    root.setAttribute('data-lenis-prevent', '');
    root.setAttribute('data-lenis-prevent-wheel', '');
    root.setAttribute('data-lenis-prevent-touch', '');
    var sparks = '';
    for (var i = 0; i < 16; i++) {
      var ang = (Math.PI * 2 * i) / 16 + Math.random() * .4, d = 90 + Math.random() * 150;
      sparks += '<span class="ism-grim__spark" style="--dx:' + Math.round(Math.cos(ang) * d) + 'px;--dy:' + Math.round(Math.sin(ang) * d - 20) + 'px;animation-delay:' + (.15 + Math.random() * .12).toFixed(2) + 's"></span>';
    }
    var tabs = REALMS.map(function (r) {
      var on = r.id === REALM_ID;
      return '<button type="button" class="ism-tab' + (on ? ' is-on' : '') + '" data-tab="' + esc(r.id) + '"' + (r.unlocked ? '' : ' data-locked="1" data-tip="Being forged"') + ' data-realm-tip="' + esc(r.name + ' — ' + r.subtitle) + '" aria-label="' + esc(r.name + ' — ' + r.subtitle) + '" style="--acc:' + esc(r.accent) + '">' + esc(r.name) + '</button>';
    }).join('');
    root.innerHTML =
      '<div class="ism-grim__backdrop" data-act="backdrop"></div>' +
      '<canvas class="ism-grim__embers" aria-hidden="true"></canvas>' +
      '<div class="ism-grim__seal-stage" aria-hidden="true"><div class="ism-grim__seal">' +
      '<div class="ism-grim__wax-half ism-grim__wax-half--l"><span class="ism-grim__wax"><i></i></span></div>' +
      '<div class="ism-grim__wax-half ism-grim__wax-half--r"><span class="ism-grim__wax"><i></i></span></div>' + sparks + '</div></div>' +
      '<div class="ism-grim__shell" tabindex="-1">' +
      '<div class="ism-grim__head"></div>' +
      '<div class="ism-grim__bookwrap">' +
      '<div class="ism-grim__tabs" role="tablist" aria-label="Realms">' + tabs + '</div>' +
      '<div class="ism-grim__book"><div class="ism-grim__spread"></div><div class="ism-grim__foot"></div></div>' +
      '</div>' +
      '<div class="ism-grim__threads"></div>' +
      '</div>' +
      '<button type="button" class="ism-grim__close" data-act="close" aria-label="Close the Grimoire"></button>' +
      '<div class="ism-grim__toast" role="status" aria-live="polite"></div>';
    document.body.appendChild(root);
    var realmTip = document.createElement('div');
    realmTip.className = 'ism-realm-tip';
    realmTip.setAttribute('aria-hidden', 'true');
    realmTip.hidden = true;
    document.body.appendChild(realmTip);
    var realmTipTab = null;
    function hideRealmTip() { realmTip.hidden = true; realmTipTab = null; }
    function showRealmTip(tab) {
      realmTipTab = tab;
      realmTip.textContent = tab.getAttribute('data-realm-tip');
      realmTip.hidden = false;
      var q = tab.getBoundingClientRect(), w = realmTip.offsetWidth, h = realmTip.offsetHeight;
      // v2: never above or below the tab (that is where the book title / page content sit). Use the free
      // space beside the tab row, level with the tab; if neither side has room, show no tip.
      var kids = tabsEl ? tabsEl.children : null;
      var rowR = kids && kids.length ? kids[kids.length - 1].getBoundingClientRect().right : q.right;
      var rowL = kids && kids.length ? kids[0].getBoundingClientRect().left : q.left;
      var vw = window.innerWidth, gap = 14;
      var left = rowR + gap;
      if (left + w > vw - 8) left = rowL - gap - w;
      if (left < 8) { hideRealmTip(); return; }
      realmTip.style.left = Math.round(left) + 'px';
      realmTip.style.top = Math.round(q.top + (q.height - h) / 2) + 'px';
    }
    root.addEventListener('pointerover', function (ev) {
      if (ev.pointerType !== 'mouse') { hideRealmTip(); return; }
      var tab = ev.target.closest && ev.target.closest('.ism-tab[data-realm-tip]');
      if (tab && tab !== realmTipTab) showRealmTip(tab);
      else if (!tab) hideRealmTip();
    });
    root.addEventListener('pointerleave', hideRealmTip);
    root.addEventListener('pointerdown', hideRealmTip);
    root.addEventListener('focusin', function (ev) {
      var tab = ev.target.closest && ev.target.closest('.ism-tab[data-realm-tip]');
      if (tab && tab.matches(':focus-visible')) showRealmTip(tab);
    });
    root.addEventListener('focusout', hideRealmTip);
    window.addEventListener('scroll', hideRealmTip, { passive: true, capture: true });
    window.addEventListener('resize', hideRealmTip);
    if (window.MutationObserver) {
      new MutationObserver(function () {
        if (!state.open || !realmTipTab || !realmTipTab.getClientRects().length) hideRealmTip();
      }).observe(root, { attributes: true, attributeFilter: ['class', 'hidden', 'data-view'] });
    }
    shell = $('.ism-grim__shell', root);
    headEl = $('.ism-grim__head', root);
    tabsEl = $('.ism-grim__tabs', root);
    bookEl = $('.ism-grim__book', root);
    spread = $('.ism-grim__spread', root);
    footEl = $('.ism-grim__foot', root);
    threadsEl = $('.ism-grim__threads', root);
    toastEl = $('.ism-grim__toast', root);
    bindRoot();
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(state.toastT);
    state.toastT = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2400);
  }

  /* ------------------------------------------------------------------ view builders (paged book) */
  // Index chips are data-driven: every entry belongs to a group (its own `group`, else derived from `category`).
  // Chips for groups with no entries in the realm are hidden, so future realms need no extra config.
  var GROUP_OF = { olympian: 'gods', titan: 'gods', underworld: 'gods', kami: 'gods', deity: 'gods', god: 'gods', monster: 'creatures', spirit: 'creatures', creature: 'creatures', yokai: 'creatures', beast: 'creatures', hero: 'heroes', mortal: 'heroes' };
  var GROUPS = [{ id: 'gods', label: 'Gods' }, { id: 'creatures', label: 'Creatures &amp; Spirits' }, { id: 'heroes', label: 'Heroes &amp; Mortals' }];
  function groupOf(e) { return e.group || GROUP_OF[e.category] || 'gods'; }
  function filterFn(f) { return function (e) { return f === 'all' || groupOf(e) === f; }; }
  var FILTERS = [{ id: 'all', label: 'All' }].concat(GROUPS).filter(function (f) { return f.id === 'all' || ENTRIES.some(filterFn(f.id)); });
  FILTERS.forEach(function (f) { f.label += ' <small>' + ENTRIES.filter(filterFn(f.id)).length + '</small>'; });
  function num(n) { return (n < 10 ? '0' : '') + n; }

  // Short epithet for cards: "Amaterasu-Ōmikami · She Who Shines in Heaven" shows the descriptive half.
  function cardEpi(e) {
    var parts = String(e.epithet || '').split('·').map(function (x) { return x.trim(); }).filter(Boolean);
    if (parts.length > 1 && norm(parts[0]).indexOf(norm(e.name).split(/[\s&-]+/)[0]) === 0) return parts[1];
    return parts[0] || '';
  }
  function cardHtml(e, n) {
    return '<button type="button" class="ism-card ism-ink" data-entry="' + e.id + '" aria-label="' + esc(e.name + ' — ' + cardEpi(e) + ' — open page') + '">' +
      '<span class="ism-card__no" aria-hidden="true">' + num(n) + '</span>' +
      '<span class="ism-card__img">' + imgTag(e, '', true) + '</span>' +
      '<span class="ism-card__txt"><span class="ism-card__name">' + esc(e.name) + '</span><span class="ism-card__epi">' + esc(cardEpi(e)) + '</span></span></button>';
  }
  function viewAllBtn(cls) {
    return '<button type="button" class="ism-btn ism-btn--solid ism-viewall' + (cls ? ' ' + cls : '') + '" data-act="index">View all ' + esc(REALM_NAME) + ' entries (' + ENTRIES.length + ') <span aria-hidden="true">→</span></button>';
  }

  // A view is a list of flow blocks. Blocks are poured into pages: left page, right page, turn, next left page.
  // g = group container (grid / list) that continues across pages; keep = keep with the next block; rule = dropped at a page top.
  function B(h, o) { o = o || {}; return { h: h, g: o.g || '', gt: o.gt || 'div', keep: !!o.keep, rule: !!o.rule }; }
  function H(txt) { return B('<h3 class="ism-h ism-ink">' + txt + '</h3>', { keep: true }); }
  function R() { return B('<div class="ism-rule"></div>', { rule: true, keep: true }); }

  var hubRec = [];
  function hubView() {
    var bl = [B('<div class="ism-search" data-slot="search" style="height:46px"></div>'), B('<div class="ism-gap"></div>', { keep: true })];
    var q = (state.q || '').trim();
    if (q) {
      var res = search(q);
      bl.push(H('Search results <small>(' + res.length + ')</small>'));
      if (!res.length) bl.push(B('<p class="ism-empty">No such name is written in these pages.</p>'));
      res.forEach(function (r, i) {
        bl.push(B('<li><button type="button" class="ism-res ism-ink" data-entry="' + r.e.id + '"><span class="ism-no">' + num(i + 1) + '</span>' + imgTag(r.e, '', true) + '<span><b>' + esc(r.e.name) + '</b><small>' + esc(r.why || r.e.epithet) + '</small></span></button></li>', { g: 'ism-results', gt: 'ul' }));
      });
    } else {
      var rec = store.recent.slice(0, 3);
      var label = rec.length ? 'Recently Opened' : 'Featured';
      FEATURED.forEach(function (id) { if (rec.length < 3 && rec.indexOf(id) < 0) rec.push(id); });
      bl.push(H(label));
      bl.push(B('<div class="ism-triple">' + rec.map(function (id) {
        var e = BY[id];
        return '<button type="button" class="ism-mini ism-ink" data-entry="' + id + '"><span class="ism-mini__img">' + imgTag(e, '', true) + '</span><b>' + esc(e.name) + '</b></button>';
      }).join('') + '</div>', { keep: true }));
      bl.push(B(viewAllBtn('ism-ink')));
      hubRec = rec;
      bl.push(R()); bl.push(H('Chapters by Realm'));
      REALMS.forEach(function (r) {
        bl.push(B('<button type="button" class="ism-realm ism-ink' + (r.unlocked ? ' is-open' : '') + '"' + (r.unlocked ? ' data-to-index="1"' : '') + ' style="--acc:' + esc(r.accent) + '" data-tab="' + esc(r.id) + '"' + (r.unlocked ? '' : ' data-locked="1"') + '><b>' + esc(r.name) + '</b><small>' + esc(r.subtitle) + '</small><em>' + (r.unlocked ? ((DATA.chapters[r.id] && DATA.chapters[r.id].entries) ? DATA.chapters[r.id].entries.length : ENTRIES.length) + ' pages' : 'Sealed') + '</em></button>', { g: 'ism-realms' }));
      });
      bl.push(R()); bl.push(H('Bookmarks'));
      if (!store.bookmarks.length) bl.push(B('<p class="ism-empty">No bookmarks yet. Open a page and mark it with ☆ Bookmark.</p>'));
      store.bookmarks.forEach(function (id, i) {
        var e = BY[id]; if (!e) return;
        bl.push(B('<button type="button" class="ism-bm ism-ink" data-entry="' + id + '"><span class="ism-no">' + num(i + 1) + '</span><i class="ism-bm__rib" style="--c:' + esc(e.ribbonColor) + '"></i><span>' + esc(e.name) + '</span><small>' + esc(shortEpi(e)) + '</small></button>', { g: 'ism-bms' }));
      });
      bl.push(R()); bl.push(H('The Threads'));
      bl.push(B('<div class="ism-banner ism-ink"><svg viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true">' +
        '<path vector-effect="non-scaling-stroke" d="M30 50 C 90 0, 140 100, 200 50 S 320 0, 370 50"/><path vector-effect="non-scaling-stroke" d="M30 50 C 100 100, 150 0, 200 50 S 310 100, 370 50"/>' +
        '<path vector-effect="non-scaling-stroke" d="M30 50 C 110 20, 290 80, 370 50"/></svg><div class="ism-banner__row">' +
        BANNER_IDS.map(function (id) { return '<span class="ism-med">' + imgTag(BY[id], '', true) + '</span>'; }).join('') + '</div></div>', { keep: true }));
      bl.push(B('<div class="ism-btnrow"><button type="button" class="ism-btn" data-act="threads">Open the connection map</button></div>'));
    }
    return {
      head: '<h2 class="ism-grim__title">The Cursed Grimoire</h2><p class="ism-grim__sub">Lore of every realm</p>',
      blocks: function () { return bl; },
      fill: q ? null : function () {
        // Desktop spread would end on an empty right page: start the portrait grid there instead (entries not already shown above).
        var rest = ENTRIES.filter(function (e) { return hubRec.indexOf(e.id) < 0; });
        var f = [H('More from the ' + esc(REALM_NAME) + ' chapter')];
        rest.forEach(function (e, i) { f.push(B(cardHtml(e, ENTRIES.indexOf(e) + 1), { g: 'ism-cards' })); });
        f.push(B(viewAllBtn('ism-viewall--end')));
        return f;
      },
      foot: '<div class="ism-bookfoot">' + PAGER + '</div>'
    };
  }

  function indexView() {
    var q = (state.q || '').trim();
    var base = q ? search(q).map(function (r) { return r.e; }) : ENTRIES;
    if (!FILTERS.some(function (f) { return f.id === state.filter; })) state.filter = 'all';
    var list = base.filter(filterFn(state.filter));
    var pills = FILTERS.map(function (f) {
      return '<button type="button" class="ism-pill-f' + (f.id === state.filter ? ' is-on' : '') + '" data-filter="' + f.id + '" aria-pressed="' + (f.id === state.filter) + '">' + f.label + '</button>';
    }).join('');
    return {
      head: '<h2 class="ism-grim__title">' + esc(CHAPTER.title || (REALM_NAME + ' Chapter')) + '</h2><p class="ism-grim__sub">' + (CHAPTER.subtitle ? esc(CHAPTER.subtitle) : 'Every entry of the ' + esc(REALM_NAME) + ' chapter') + '</p><div class="ism-pills" role="group" aria-label="Filter the chapter">' + pills + '</div>',
      blocks: function () {
        var bl = [B('<div class="ism-search ism-search--index" data-slot="search" style="height:46px"></div>'), B('<div class="ism-gap ism-gap--s"></div>', { keep: true })];
        if (!list.length) bl.push(B('<p class="ism-empty">' + (q ? 'No entry in this chapter matches that search.' : 'The remaining pages are blank.') + '</p>'));
        list.forEach(function (e) { bl.push(B(cardHtml(e, POS[e.id] + 1), { g: 'ism-cards' })); });
        return bl;
      },
      foot: '<div class="ism-bookfoot"><button type="button" class="ism-btn ism-btn--ghost" data-act="hub"><span aria-hidden="true">←</span> Contents</button>' + PAGER + '<button type="button" class="ism-btn" data-act="threads">Open the Threads</button></div>'
    };
  }

  function entryView(e) {
    var fam = e.family || {};
    var famRows = [['Parents', fam.parents], ['Siblings', fam.siblings], ['Consorts', fam.consorts], ['Children', fam.children]].filter(function (r) { return r[1]; })
      .map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + linkify(r[1], e.id) + '</dd>'; }).join('');
    return {
      head: '',
      blocks: function (pageH) {
        var bl = [];
        bl.push(B('<div class="ism-portrait" style="height:' + Math.round(Math.max(150, pageH * .44)) + 'px">' + imgTag(e, '', true) + '</div>', { keep: true }));
        bl.push(B('<div class="ism-etitle"><h2 class="ism-name ism-ink' + (e.name.length > 8 ? ' ism-name--long' : '') + '">' + esc(e.name) + '</h2>' +
          '<p class="ism-sub ism-ink"><b>' + esc(e.cultureLabel || REALM_NAME) + '</b> &nbsp;|&nbsp; ' + esc(e.epithet) + '</p></div>', { keep: true }));
        bl.push(R()); bl.push(H('Origins'));
        bl.push(B('<p class="ism-p ism-p--c ism-ink">' + esc(e.origins) + '</p>'));
        bl.push(R()); bl.push(H('Symbols &amp; Sacred Animals'));
        bl.push(B('<ul class="ism-chips ism-ink">' + (e.symbols || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>'));
        bl.push(B('<div class="ism-actions ism-ink">' +
          '<button type="button" class="ism-btn' + (isBookmarked(e.id) ? ' is-on' : '') + '" data-act="bookmark" aria-pressed="' + isBookmarked(e.id) + '">' + (isBookmarked(e.id) ? '★ Bookmarked' : '☆ Bookmark') + '</button>' +
          (e.inTrials ? '<button type="button" class="ism-btn ism-btn--solid" data-act="trial" data-jump-key="' + esc(e.trialJumpKey || e.id) + '">See the scene</button>' : '') + '</div>'));
        bl.push(R()); bl.push(H('Powers &amp; Domains'));
        (e.powers || []).forEach(function (p) { bl.push(B('<li>' + esc(p) + '</li>', { g: 'ism-list', gt: 'ul' })); });
        if (famRows) { bl.push(R()); bl.push(H('Family Ties')); bl.push(B('<dl class="ism-fam">' + famRows + '</dl>')); }
        bl.push(R()); bl.push(H('Key Myths'));
        (e.myths || []).forEach(function (m) { bl.push(B('<div class="ism-myth"><h4>' + esc(m.title) + '</h4><p>' + esc(m.summary) + '</p></div>', { g: 'ism-myths' })); });
        bl.push(R()); bl.push(H('Lesser-Known Facts'));
        (e.facts || []).forEach(function (f) { bl.push(B('<li>' + esc(f) + '</li>', { g: 'ism-list', gt: 'ul' })); });
        bl.push(R()); bl.push(H('Counterparts in Other Cultures'));
        (e.counterparts || []).forEach(function (c) { bl.push(B('<li><b>' + esc(c.culture) + '</b><strong>' + esc(c.name) + '</strong> — ' + esc(c.note) + '</li>', { g: 'ism-cp', gt: 'ul' })); });
        bl.push(B('<a class="ism-watch" href="' + esc((e.episode && e.episode.url) || TIKTOK) + '" target="_blank" rel="noopener"><span>▶ &nbsp;Watch the Episode</span><small>Episode archive coming soon</small></a>'));
        return bl;
      },
      foot: '<div class="ism-bookfoot ism-bookfoot--entry"><button type="button" class="ism-btn ism-btn--ghost" data-act="index">Index</button>' + PAGER + '<button type="button" class="ism-btn ism-btn--ghost" data-act="threads">The Threads</button></div>'
    };
  }

  var PAGER = '<div class="ism-pager" role="group" aria-label="Turn the page"><button type="button" class="ism-pager__b" data-act="pprev"><span aria-hidden="true">←</span> <em></em></button>' +
    '<span class="ism-pager__n" aria-live="polite"></span><button type="button" class="ism-pager__b" data-act="pnext"><em></em> <span aria-hidden="true">→</span></button></div>';

  /* ------------------------------------------------------------------ pagination */
  // Pour blocks into fixed-size pages, measured in a hidden page of the real size. Nothing scrolls inside a page.
  function paginate(blocks, w, h, kind) {
    var m = document.createElement('article');
    m.className = 'ism-page ism-page--left ism-page--' + kind + ' ism-measure';
    m.setAttribute('aria-hidden', 'true');
    m.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;width:' + w + 'px;height:' + h + 'px';
    m.innerHTML = '<div class="ism-flow"></div>';
    spread.appendChild(m);
    var flow = m.firstChild, pages = [], cur = [];
    if (flow.clientHeight) spread.style.setProperty('--ism-flowh', flow.clientHeight + 'px');
    function over() { return flow.scrollHeight > flow.clientHeight + 1; }
    function add(b) {
      var host = flow;
      if (b.g) {
        var last = flow.lastElementChild;
        if (!last || last.getAttribute('data-g') !== b.g) {
          last = document.createElement(b.gt); last.className = b.g; last.setAttribute('data-g', b.g); flow.appendChild(last);
        }
        host = last;
      }
      var tmp = document.createElement(b.gt); tmp.innerHTML = b.h;
      var nodes = [];
      while (tmp.firstChild) { nodes.push(tmp.firstChild); host.appendChild(tmp.firstChild); }
      return nodes;
    }
    function drop(c) { c.nodes.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); }); }
    function tidy() { $$('[data-g]', flow).forEach(function (g) { if (!g.children.length) g.parentNode.removeChild(g); }); }
    function flush() {
      while (cur.length && cur[cur.length - 1].b.rule) drop(cur.pop());
      tidy();
      pages.push(flow.innerHTML); flow.innerHTML = ''; cur = [];
    }
    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];
      if (b.rule && !cur.length) continue;
      if (b.brk && cur.length) flush();   // forced page break (balanced index spreads)
      cur.push({ b: b, nodes: add(b) });
      if (cur.length > 1 && over()) {
        var carry = [cur.pop()], k = cur.length;
        while (k > 0 && cur[k - 1].b.keep) k--;
        if (k > 0) carry = cur.splice(k).concat(carry);
        carry.forEach(drop);
        flush();
        carry.forEach(function (c) { if (c.b.rule && !cur.length) return; cur.push({ b: c.b, nodes: add(c.b) }); });
      }
    }
    if (cur.length || !pages.length) flush();
    spread.removeChild(m);
    return pages;
  }

  // Index cards are spread EVENLY over the spread pages (not 6 on the left and 2 on the right). Only when the natural pagination leaves
  // the last page sparse. Pages that end up with <= 4 cards switch to a two-column grid (.ism-cards--duo) so the page is filled.
  function balanceIndex(blocks, pages, w, h, kind) {
    var counts = pages.map(function (p) { return (p.match(/class="ism-card[ "]/g) || []).length; });
    var n = counts.reduce(function (a, b) { return a + b; }, 0), P = pages.length + (pages.length % 2);
    var maxc = Math.max.apply(null, counts), last = P > pages.length ? 0 : counts[counts.length - 1];
    if (n < 4 || P < 2 || last > maxc * 0.5) return pages;
    var base = Math.floor(n / P), rem = n % P, t = [], i;
    for (i = 0; i < P; i++) t.push(base + (i < rem ? 1 : 0));
    var cap1 = counts.length > 1 ? Math.max.apply(null, counts.slice(1)) : 9;
    if (t[0] > counts[0] || Math.max.apply(null, t.slice(1)) > Math.max(cap1, counts[0])) return pages;
    var duo = Math.max.apply(null, t) <= 4, k = 0, pg = 0, left = t[0];
    blocks.forEach(function (b) {
      if (b.g !== 'ism-cards') return;
      if (duo) b.g = 'ism-cards ism-cards--duo' + (Math.max.apply(null, t) <= 2 ? ' ism-cards--r1' : '');
      if (left === 0) { pg++; left = t[pg]; b.brk = true; }
      left--; k++;
    });
    var np = paginate(blocks, w, h, kind);
    return np.length <= P + 1 ? np : pages;   // never worse than the natural pagination
  }

  function pageHtml(idx, html, kind, side) {
    var lit = kind === 'entry' && idx % 2 === 1;
    var body = html != null ? html : '<div class="ism-blank" aria-hidden="true"><i></i></div>';
    return '<article class="ism-page ism-page--' + (side === 'l' ? 'left' : 'right') + (lit ? ' ism-page--lit' : '') + ' ism-page--' + kind + '" data-side="' + side + '" data-pg="' + idx + '">' +
      '<div class="ism-flow">' + body + '</div></article>';
  }
  function neutralHtml() {
    return '<article class="ism-page ism-page--left ism-page--cover" data-side="l"><div class="ism-flow"><div class="ism-coverpg"><span class="ism-coverpg__sig" aria-hidden="true"></span>' +
      '<h2>The Cursed Grimoire</h2><p>Lore of every realm</p></div></div></article>' +
      '<article class="ism-page ism-page--right ism-page--lit ism-page--cover" data-side="r"><div class="ism-flow"><div class="ism-blank" aria-hidden="true"><i></i></div></div></article>';
  }

  /* ------------------------------------------------------------------ rendering + page turns */
  function stagger(scope) {
    $$('.ism-ink', scope).forEach(function (el, i) { if (!el.style.getPropertyValue('--i')) el.style.setProperty('--i', Math.min(i, 14)); });
  }
  function renderTabs() {
    $$('.ism-tab', tabsEl).forEach(function (t) { t.classList.toggle('is-on', t.getAttribute('data-tab') === REALM_ID); });
    var on = $('.ism-tab.is-on', tabsEl);   // phones: keep the active realm tab clear of the close button
    if (on && tabsEl.scrollWidth > tabsEl.clientWidth) { var lim = tabsEl.clientWidth - 64; if (on.offsetLeft + on.offsetWidth > tabsEl.scrollLeft + lim) tabsEl.scrollLeft = on.offsetLeft + on.offsetWidth - lim; }
  }
  function viewFor(view, id) { return view === 'hub' ? hubView() : view === 'index' ? indexView() : entryView(BY[id]); }
  function perSpread() { return mqMobile.matches ? 1 : 2; }

  function updatePager() {
    var pg = $('.ism-pager', footEl);
    if (!pg) return;
    var n = $('.ism-pager__n', pg), bp = $('[data-act="pprev"]', pg), bn = $('[data-act="pnext"]', pg);
    var p = state.page, t = state.total, entry = state.view === 'entry';
    n.textContent = 'Page ' + (p + 1) + ' of ' + t;
    var lp = '', ln = '', ap = 'Previous page', an = 'Next page';
    if (entry) {
      var i = POS[state.id], cnt = ENTRIES.length, pe = ENTRIES[(i - 1 + cnt) % cnt], ne = ENTRIES[(i + 1) % cnt];
      if (p === 0) { lp = pe.name; ap = 'Previous entry: ' + pe.name; }
      if (p >= t - 1) { ln = ne.name; an = 'Next entry: ' + ne.name; }
    }
    $('em', bp).textContent = lp; $('em', bn).textContent = ln;
    bp.setAttribute('aria-label', ap); bn.setAttribute('aria-label', an);
    bp.disabled = !entry && p <= 0; bn.disabled = !entry && p >= t - 1;
    pg.classList.toggle('is-single', !entry && t <= 1);
  }

  /* Decode the actual pages and their flip copies before starting a turn. */
  var turnSeq = 0, decodedCache = {}, decodedOrder = [];
  function decodeImage(img) {
    if (!img) return Promise.resolve();
    try {
      if (img.getAttribute('src') == null) return Promise.resolve();
      if (img.decode) return img.decode().catch(function () {});
    } catch (e) { /* broken images must not block navigation */ }
    return Promise.resolve();
  }
  function warmImage(src) {
    if (!src) return Promise.resolve();
    var url = new URL(src, document.baseURI).href;
    if (decodedCache[url]) return decodedCache[url].promise;
    var im = new Image();
    im.decoding = 'sync';
    im.src = url;
    var promise = decodeImage(im);
    decodedCache[url] = { img: im, promise: promise };
    decodedOrder.push(url);
    while (decodedOrder.length > 16) delete decodedCache[decodedOrder.shift()];
    return promise;
  }
  function prepareTurnImages() {
    return Promise.all($$('img', spread).map(function (img) {
      img.loading = 'eager';
      img.decoding = 'sync';
      var src = img.getAttribute('src');
      if (!src) return decodeImage(img);
      // One cached decode per source keeps shared portraits available for the clone and the static page.
      return warmImage(src).then(function () { return decodeImage(img); });
    }));
  }
  function snapshotPage(pg) {
    var clone = pg.cloneNode(true);
    var from = $$('input,textarea,select', pg), to = $$('input,textarea,select', clone);
    from.forEach(function (el, i) {
      if (!to[i]) return;
      to[i].value = el.value;
      if (el.tagName === 'INPUT') {
        if (el.checked) to[i].setAttribute('checked', ''); else to[i].removeAttribute('checked');
        to[i].checked = el.checked;
        to[i].setAttribute('value', el.value);
      }
    });
    $$('img', clone).forEach(function (img) { img.loading = 'eager'; img.decoding = 'sync'; });
    return clone;
  }
  function whenTurnReady(done) {
    var seq = turnSeq, started = false;
    spread.classList.add('is-preparing');
    function begin() {
      if (started || seq !== turnSeq) return;
      started = true;
      clearTimeout(limit);
      spread.classList.remove('is-preparing');
      done();
    }
    var limit = setTimeout(begin, 1200);
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready.catch(function () {}) : Promise.resolve();
    Promise.all([prepareTurnImages(), fonts]).then(begin, begin);
    return true;
  }

  function clearFlip() {
    turnSeq++;
    clearTimeout(state.flipT);
    if (spread) spread.classList.remove('is-preparing');
    $$('.ism-grim__flip-leaf, .ism-grim__flip-cover', spread).forEach(function (n) { n.parentNode.removeChild(n); });
  }

  function renderBook(dir, animate, opts) {
    opts = opts || {};
    var mob = mqMobile.matches, per = perSpread(), kind = state.view;
    var v = viewFor(kind, state.id);
    var oldL = $('.ism-page[data-side="l"]', spread), oldR = $('.ism-page[data-side="r"]', spread);
    var flip = animate && !mqReduce.matches && !mob && oldL && oldR && state.prevBook;
    var front = null, cover = null;
    if (flip) { front = snapshotPage(dir === 'prev' ? oldL : oldR); cover = snapshotPage(dir === 'prev' ? oldR : oldL); }
    var hadFocus = searchInput && document.activeElement === searchInput;
    var selA = hadFocus ? searchInput.selectionStart : 0, selB = hadFocus ? searchInput.selectionEnd : 0;
    clearFlip();
    spread.className = 'ism-grim__spread';
    if (opts.neutral) {
      headEl.innerHTML = v.head; footEl.innerHTML = v.foot;
      spread.innerHTML = neutralHtml();
      state.page = 0; state.total = 1; updatePager();
      state.prevBook = true;
      return;
    }
    if (headEl.innerHTML !== v.head) headEl.innerHTML = v.head;
    if (footEl.innerHTML !== v.foot) footEl.innerHTML = v.foot;
    spread.innerHTML = '';
    var w = mob ? spread.clientWidth : Math.floor(spread.clientWidth / 2), h = spread.clientHeight;
    if (w < 120 || h < 160) { w = mob ? 360 : 540; h = 560; }
    spread.style.setProperty('--ism-pgh', h + 'px');
    var blocks = v.blocks(h), pages = paginate(blocks, w, h, kind);
    if (kind === 'index' && per === 2) pages = balanceIndex(blocks, pages, w, h, kind);
    if (per === 2 && pages.length % 2 === 1 && v.fill) pages.push(paginate(v.fill(), w, h, kind)[0]);
    var total = Math.max(1, Math.ceil(pages.length / per));
    if (state.page === 'last') state.page = total - 1;
    state.page = Math.max(0, Math.min(total - 1, state.page | 0));
    state.total = total; state.per = per;
    var a = state.page * per;
    spread.innerHTML = per === 1 ? pageHtml(a, pages[a], kind, 'l') : pageHtml(a, pages[a], kind, 'l') + pageHtml(a + 1, pages[a + 1], kind, 'r');
    stagger(spread);
    $$('img', spread).forEach(function (img) { img.loading = 'eager'; img.decoding = 'sync'; });
    // The turning page reveals the final content. A second, delayed content animation would
    // restart the visual state when the flip layer is removed.
    if (animate && !mqReduce.matches) {
      $$('.ism-page', spread).forEach(function (pg) { pg.classList.add('ism-page--turned'); });
    }
    var slot = $('[data-slot="search"]', spread);
    if (slot) {
      ensureSearch();
      slot.parentNode.replaceChild(searchWrap, slot);
      if (searchInput.value !== (state.q || '')) searchInput.value = state.q || '';
      if (hadFocus) { try { searchInput.focus({ preventScroll: true }); searchInput.setSelectionRange(selA, selB); } catch (e) { /* ignore */ } }
    }
    updatePager();
    // instant renders can measure the book one frame before its height settles (head-h var / shell layout): re-paginate once if it moved
    if (!animate && !mob && !opts.settled) window.requestAnimationFrame(function () { window.requestAnimationFrame(function () {
      if (state.open && !state.openT && !state.flipT && state.view === kind && Math.abs(spread.clientHeight - h) > 2) renderBook('next', false, { settled: true });
    }); });
    if (flip) {
      var back = snapshotPage($(dir === 'prev' ? '.ism-page[data-side="r"]' : '.ism-page[data-side="l"]', spread));
      var leaf = document.createElement('div');
      leaf.className = 'ism-grim__flip-leaf ' + (dir === 'prev' ? 'is-prev' : 'is-next');
      leaf.setAttribute('aria-hidden', 'true');
      leaf.innerHTML = '<div class="ism-grim__flip-face ism-grim__flip-face--front"></div><div class="ism-grim__flip-face ism-grim__flip-face--back"></div>';
      leaf.children[0].appendChild(front);
      leaf.children[1].appendChild(back);
      // the static half keeps showing the OLD page until the leaf lands on it
      cover.classList.add('ism-grim__flip-cover', dir === 'prev' ? 'is-r' : 'is-l');
      cover.setAttribute('aria-hidden', 'true');
      [leaf, cover].forEach(function (el) {
        $$('input,button,a,[tabindex]', el).forEach(function (n) { n.setAttribute('tabindex', '-1'); });
        $$('[id]', el).forEach(function (n) { n.removeAttribute('id'); });
        $$('[data-slot],[data-side]', el).forEach(function (n) { n.removeAttribute('data-slot'); n.removeAttribute('data-side'); });
      });
      cover.removeAttribute('data-side');
      spread.appendChild(cover);
      spread.appendChild(leaf);
      leaf.addEventListener('animationend', function (e) {
        if (e.target === leaf && leaf.parentNode === spread && (e.animationName === 'ismFlipNext' || e.animationName === 'ismFlipPrev')) clearFlip();
      });
      whenTurnReady(function () {
        if (leaf.parentNode === spread) state.flipT = setTimeout(clearFlip, 820);
      });
    } else if (animate) {
      spread.classList.add(mob && dir === 'prev' ? 'is-turn-prev' : mob ? 'is-turn-next' : 'is-fade');
      whenTurnReady(function () {});
    } else {
      prepareTurnImages();
    }
    state.prevBook = true;
    renderTabs();
  }

  function viewRank(view, id) {
    return { hub: 0, index: 1, entry: 2, threads: 3 }[view] * 100 + (view === 'entry' ? POS[id] : 0);
  }

  function go(view, id, opts) {
    opts = opts || {};
    clearTimeout(state.openT); state.openT = 0;
    if (view === 'entry' && !BY[id]) view = 'hub';
    var prev = { view: state.view, id: state.id };
    var dir = opts.dir || (prev.view == null || viewRank(view, id) >= viewRank(prev.view, prev.id) ? 'next' : 'prev');
    if ((view === 'hub' || view === 'index') && (prev.view === 'hub' || prev.view === 'index') && prev.view !== view) state.q = '';
    state.view = view;
    state.id = view === 'entry' ? id : null;
    state.page = opts.page != null ? opts.page : 0;
    root.setAttribute('data-view', view);
    var animate = state.rendered && !opts.instant && (prev.view !== view || prev.id !== state.id);
    if (view === 'entry') addRecent(id);
    if (view === 'threads') {
      clearFlip();
      headEl.innerHTML = '';
      state.prevBook = false;
      threadsShow(id);
    } else {
      threadsHide();
      renderBook(dir, animate);
    }
    state.rendered = true;
    if (!opts.noHash) writeHash();
    state.last = { view: view, id: state.id };
    try { window.sessionStorage.setItem('ism_grim_last', JSON.stringify(state.last)); } catch (e) { /* ignore */ }
  }

  function turn(delta, page) {
    if (state.view !== 'entry') return;
    var n = ENTRIES.length, i = (POS[state.id] + delta + n) % n;
    go('entry', ENTRIES[i].id, { dir: delta > 0 ? 'next' : 'prev', page: page || 0 });
  }
  function turnPage(delta) {
    if (!state.open || !state.view || state.view === 'threads') return;
    var np = state.page + delta;
    if (np < 0 || np >= state.total) { if (state.view === 'entry') turn(delta, delta < 0 ? 'last' : 0); return; }
    state.page = np;
    renderBook(delta > 0 ? 'next' : 'prev', true);
  }
  function relayout() {
    if (!state.open || !state.view || state.view === 'threads' || state.openT) return;
    var per = perSpread();
    if (state.per && per !== state.per) state.page = Math.floor(state.page * state.per / per);
    renderBook('next', false);
  }

  /* ------------------------------------------------------------------ search */
  function searchIndex() {
    return ENTRIES.map(function (e) {
      var myths = (e.myths || []).map(function (m) { return norm(m.title); });
      return {
        e: e, name: norm(e.name), epi: norm(e.epithet), cat: norm(catLabel(e.category)), myths: myths,
        mythsFull: (e.myths || []).map(function (m) { return norm(m.title + ' ' + m.summary); }),
        powers: norm((e.powers || []).join(' ') + ' ' + (e.symbols || []).join(' ')),
        rest: norm(e.origins + ' ' + (e.facts || []).join(' ') + ' ' + (e.counterparts || []).map(function (c) { return c.name + ' ' + c.culture; }).join(' '))
      };
    });
  }
  var SIDX = searchIndex();
  function search(q) {
    q = norm(q).trim();
    if (!q) return [];
    var words = q.split(/\s+/);
    var out = [];
    SIDX.forEach(function (s) {
      var blob = s.name + ' ' + s.epi + ' ' + s.cat + ' ' + s.mythsFull.join(' ') + ' ' + s.powers + ' ' + s.rest;
      if (!words.every(function (w) { return blob.indexOf(w) > -1; })) return;
      var score = 1, why = '';
      if (s.name === q) score = 200; else if (s.name.indexOf(q) === 0) score = 120; else if (s.name.indexOf(q) > -1) score = 90;
      else if (s.epi.indexOf(q) > -1) score = 60;
      else {
        var mi = -1;
        s.myths.forEach(function (t, i) { if (mi < 0 && words.every(function (w) { return t.indexOf(w) > -1; })) mi = i; });
        if (mi > -1) { score = 50; why = 'Myth: ' + s.e.myths[mi].title; }
        else if (s.powers.indexOf(q) > -1) { score = 35; why = 'Powers & symbols'; }
        else if (s.cat.indexOf(q) > -1) score = 30;
        else {
          s.mythsFull.forEach(function (t, i) { if (!why && words.every(function (w) { return t.indexOf(w) > -1; })) { why = 'Myth: ' + s.e.myths[i].title; score = 20; } });
        }
      }
      out.push({ e: s.e, score: score, why: why });
    });
    out.sort(function (a, b) { return b.score - a.score || POS[a.e.id] - POS[b.e.id]; });
    return out;
  }
  var searchWrap = null, searchInput = null, searchT = 0;
  function ensureSearch() {
    if (searchWrap) return;
    searchWrap = document.createElement('div');
    searchWrap.className = 'ism-search';
    searchWrap.innerHTML = '<input type="search" id="ismSearch" placeholder="Search gods, creatures, myths..." autocomplete="off" spellcheck="false" aria-label="Search gods, creatures and myths">';
    searchInput = searchWrap.firstChild;
    searchInput.addEventListener('input', function () {
      state.q = searchInput.value;
      clearTimeout(searchT);
      searchT = setTimeout(function () { if (state.open && (state.view === 'hub' || state.view === 'index')) { state.page = 0; renderBook('next', false); } }, 110);
    });
    searchInput.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== 'ArrowDown') return;
      if (searchT && state.q !== undefined) { clearTimeout(searchT); searchT = 0; state.page = 0; renderBook('next', false); }
      var f = $('.ism-res, .ism-card', spread);
      if (!f) return;
      ev.preventDefault();
      if (ev.key === 'Enter') go('entry', f.getAttribute('data-entry')); else f.focus();
    });
  }

  /* ------------------------------------------------------------------ hash routing */
  function parseHash() {
    var m = /^#grimoire(?:\/([\w-]+))?\/?$/i.exec(window.location.hash || '');
    if (!m) return null;
    var p = (m[1] || '').toLowerCase();
    if (!p) return { view: 'hub' };
    if (p === 'index') return { view: 'index' };
    if (p === 'threads') return { view: 'threads' };
    if (BY[p]) return { view: 'entry', id: p };
    var al = DATA.aliases && DATA.aliases[p];   // trial scene keys (e.g. egypt-duat-weighing) -> canonical entry ids
    if (al && BY[al]) return { view: 'entry', id: al };
    return { view: 'hub' };
  }
  function writeHash() {
    if (!state.open || !window.history || !history.replaceState) return;
    var h = state.view === 'hub' ? '#grimoire' : state.view === 'index' ? '#grimoire/index' : state.view === 'threads' ? '#grimoire/threads' : '#grimoire/' + state.id;
    if (window.location.hash !== h) history.replaceState(history.state, '', window.location.pathname + window.location.search + h);
  }
  function clearHash() {
    if (/^#grimoire/i.test(window.location.hash || '') && window.history && history.replaceState) {
      history.replaceState(history.state, '', window.location.pathname + window.location.search);
    }
  }
  function routeHash(quick) {
    var r = parseHash();
    if (r) { openView(r.view, r.id, { quick: quick, noHash: true }); }
    else if (state.open) close({ noHash: true });
  }

  /* ------------------------------------------------------------------ open / close */
  function openView(view, id, opts) {
    opts = opts || {};
    var wasOpen = state.open;
    if (!wasOpen) beginOpen(opts.quick);
    clearTimeout(state.openT); state.openT = 0;
    if (!wasOpen && view !== 'threads' && !mqReduce.matches) { // mobile too: opens on the title page, then turns to the entry
      // Direct open: the book opens on its neutral title spread, then the leaf turns to reveal the target.
      // The target is never painted before the turn (the static half stays covered by the old page).
      if (view === 'entry' && !BY[id]) view = 'hub';
      root.setAttribute('data-view', view);
      threadsHide();
      state.view = null; state.id = null;
      var hv = state.view; state.view = view; state.id = view === 'entry' ? id : null;
      if (view === 'entry' && BY[id] && BY[id].portrait) warmImage(BY[id].portrait);
      renderBook('next', false, { neutral: true });
      state.view = hv; state.id = null;
      state.rendered = true;
      state.openT = setTimeout(function () {
        state.openT = 0;
        if (state.open) go(view, id, { dir: 'next', noHash: opts.noHash });
      }, opts.quick ? 280 : 640);
      return;
    }
    go(view, id, { instant: !wasOpen || opts.quick, noHash: opts.noHash });
    if (!opts.noHash) writeHash();
  }
  function beginOpen(quick) {
    clearTimeout(state.hideT);
    state.open = true;
    state.scrollY = window.pageYOffset;   // remembered only — never written back
    state.lastFocus = document.activeElement;
    setDrawer(false);
    root.hidden = false;
    document.body.classList.add('ism-grim-open');
    setNavActive('grimoire');
    var seal = !quick && !mqReduce.matches;
    clearTimeout(state.sealT);
    root.classList.toggle('is-sealing', seal);
    void root.offsetWidth;
    root.classList.add('is-open');
    if (seal) state.sealT = setTimeout(function () { root.classList.remove('is-sealing'); }, 560);
    embersStart();
    try { shell.focus({ preventScroll: true }); } catch (e) { shell.focus(); }
  }
  function close(opts) {
    opts = opts || {};
    if (!state.open) return;
    state.open = false;
    clearTimeout(state.sealT);
    clearTimeout(state.openT); state.openT = 0;
    clearFlip();
    root.classList.remove('is-open', 'is-sealing');
    document.body.classList.remove('ism-grim-open');
    embersStop();
    threadsHide();
    setNavActive('trials');
    state.hideT = setTimeout(function () { if (!state.open) root.hidden = true; }, 360);
    var lf = state.lastFocus;
    if (lf && lf.focus && document.contains(lf) && lf !== document.body) { try { lf.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    if (!opts.noHash) clearHash();
  }
  function lastView() {
    var l = state.last;
    if (!l) { try { l = JSON.parse(window.sessionStorage.getItem('ism_grim_last')); } catch (e) { l = null; } }
    if (l && l.view && (l.view !== 'entry' || BY[l.id])) return l;
    return { view: 'hub' };
  }
  function openLast() { var l = lastView(); openView(l.view, l.id); }

  /* ------------------------------------------------------------------ Trials / Episodes jumps (existing site) */
  function jumpTo(key) {
    var el = document.querySelector('[data-jump="' + key + '"]');
    if (el) { el.click(); return true; }
    return false;
  }
  function goTrials() {
    if (state.open) close();
    setNavActive('trials');
    if (document.body.classList.contains('gate-locked')) {
      var p = document.querySelector('.portal[data-realm="' + REALM_ID + '"]');
      if (p) p.click(); else window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (!jumpTo(REALM_CFG && REALM_CFG.roles ? REALM_CFG.roles.first : 'zeus')) window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function goEpisodes() {
    if (state.open) close();
    setNavActive('episodes');
    if (!jumpTo('web')) { var r = $('#reel'); if (r && r.scrollIntoView) r.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }

  /* ------------------------------------------------------------------ root events */
  function scrollableFrom(node, dy) {
    while (node && node !== root && node !== document.body) {
      if (node.nodeType === 1) {
        var cs = window.getComputedStyle(node);
        if (/(auto|scroll)/.test(cs.overflowY) && node.scrollHeight > node.clientHeight + 1) {
          if (dy < 0 && node.scrollTop > 0) return node;
          if (dy > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1) return node;
        }
      }
      node = node.parentNode;
    }
    return null;
  }
  function bindRoot() {
    root.addEventListener('click', function (ev) {
      var t = ev.target;
      var ent = t.closest('[data-entry]');
      if (ent) { ev.preventDefault(); go('entry', ent.getAttribute('data-entry')); return; }
      var tab = t.closest('[data-tab]');
      if (tab) {
        if (tab.getAttribute('data-locked') === '1') {
          var r = REALMS.filter(function (x) { return x.id === tab.getAttribute('data-tab'); })[0];
          toast('The ' + (r ? r.name : '') + ' chapter is still being forged'); return;
        }
        var tabId = tab.getAttribute('data-tab');
        if (tabId !== REALM_ID && window.ISM_REALM_URL) {   // another open realm: reload into its config, Grimoire open
          if (window.ISM_REMEMBER_REALM) window.ISM_REMEMBER_REALM(tabId, false);
          if (window.ISM_GO_REALM) window.ISM_GO_REALM(tabId, '#grimoire/index');
          else window.location.href = window.ISM_REALM_URL(tabId) + '#grimoire/index';
          return;
        }
        go('index'); return;
      }
      var f = t.closest('[data-filter]');
      if (f) { state.filter = f.getAttribute('data-filter'); state.page = 0; go('index', null, { instant: true, noHash: true }); var np = $('[data-filter="' + state.filter + '"]', headEl); if (np) np.focus({ preventScroll: true }); return; }
      var tf = t.closest('[data-tfilter]');
      if (tf) { T.filter = tf.getAttribute('data-tfilter'); threadsApply(); return; }
      var act = t.closest('[data-act]');
      if (!act) return;
      switch (act.getAttribute('data-act')) {
        case 'close': case 'backdrop': close(); break;
        case 'hub': go('hub'); break;
        case 'index': go('index'); break;
        case 'threads': go('threads', state.id && BY[state.id] ? state.id : null); break;
        case 'prev': turn(-1); break;
        case 'next': turn(1); break;
        case 'pprev': turnPage(-1); break;
        case 'pnext': turnPage(1); break;
        case 'bookmark': toggleBookmark(); break;
        case 'trial': var k = act.getAttribute('data-jump-key'); close(); setTimeout(function () { jumpTo(k); }, 60); break;
        case 'open-selected': if (T.sel) go('entry', T.sel); break;
      }
    });
    // wheel / touch isolation: the page behind never scrolls
    root.addEventListener('wheel', function (ev) {
      if (!state.open) return;
      if (!scrollableFrom(ev.target, ev.deltaY)) ev.preventDefault();
    }, { passive: false });
    var ty = 0, tx = 0, sx = 0, sy = 0;
    root.addEventListener('touchstart', function (ev) {
      var p = ev.touches[0]; ty = sy = p.clientY; tx = sx = p.clientX;
    }, { passive: true });
    root.addEventListener('touchmove', function (ev) {
      if (!state.open || !ev.cancelable) return;
      var p = ev.touches[0], dy = ty - p.clientY, dx = tx - p.clientX;
      ty = p.clientY; tx = p.clientX;
      if (Math.abs(dx) > Math.abs(dy)) return;
      if (!scrollableFrom(ev.target, dy)) ev.preventDefault();
    }, { passive: false });
    root.addEventListener('touchend', function (ev) {
      if (!state.view || state.view === 'threads' || !ev.changedTouches[0]) return;
      var p = ev.changedTouches[0], dx = p.clientX - sx, dy = p.clientY - sy;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.2 && ev.target.closest('.ism-grim__spread')) turnPage(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  function toggleBookmark() {
    var id = state.id; if (!id) return;
    var i = store.bookmarks.indexOf(id);
    if (i > -1) store.bookmarks.splice(i, 1); else store.bookmarks.unshift(id);
    save();
    var b = $('[data-act="bookmark"]', spread);
    if (b) { var on = isBookmarked(id); b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); b.textContent = on ? '★ Bookmarked' : '☆ Bookmark'; }
    toast(isBookmarked(id) ? BY[id].name + ' — bookmarked' : BY[id].name + ' — bookmark removed');
  }

  /* ------------------------------------------------------------------ keyboard */
  var FOCUSABLE = 'a[href],button:not([disabled]):not([tabindex="-1"]),input:not([disabled]),[tabindex]:not([tabindex="-1"])';
  function visible(el) { return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length); }
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') {
      if (nav && nav.classList.contains('is-drawer')) { setDrawer(false); ev.preventDefault(); return; }
      if (!state.open) return;
      var inp = searchInput;
      if (inp && document.activeElement === inp && inp.value) { inp.value = ''; inp.dispatchEvent(new Event('input')); ev.preventDefault(); return; }
      ev.preventDefault(); close(); return;
    }
    if (!state.open) return;
    var t = ev.target, tag = t && t.tagName;
    var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable);
    if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
    var book = state.view && state.view !== 'threads';
    if (book && !typing && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft' || ev.key === 'PageDown' || ev.key === 'PageUp')) {
      ev.preventDefault(); turnPage(ev.key === 'ArrowRight' || ev.key === 'PageDown' ? 1 : -1); return;
    }
    if (book && !typing && (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') && t && t.closest && t.closest('.ism-res')) {
      ev.preventDefault();
      var rs = $$('.ism-res', spread).filter(function (n) { return !n.closest('.ism-grim__flip-leaf,.ism-grim__flip-cover'); }), ri = rs.indexOf(t.closest('.ism-res'));
      if (ev.key === 'ArrowDown') (rs[ri + 1] || rs[0]).focus(); else if (ri <= 0 && searchInput && searchInput.isConnected) searchInput.focus(); else rs[ri - 1].focus();
      return;
    }
    if (ev.key === 'Tab') {
      var list = $$(FOCUSABLE, nav).concat($$(FOCUSABLE, root)).filter(visible);
      if (!list.length) return;
      var first = list[0], last = list[list.length - 1], a = document.activeElement;
      if (ev.shiftKey && (a === first || !root.contains(a) && !nav.contains(a))) { ev.preventDefault(); last.focus(); }
      else if (!ev.shiftKey && a === last) { ev.preventDefault(); first.focus(); }
      return;
    }
    // page-scroll keys must never move the page behind the book
    var nav2 = { ArrowDown: 60, ArrowUp: -60, PageDown: 1, PageUp: -1, Home: 0, End: 0 };
    var isSpace = ev.key === ' ' && !typing && tag !== 'BUTTON' && tag !== 'A';
    if (!typing && (isSpace || nav2.hasOwnProperty(ev.key))) {
      ev.preventDefault();
      if (book && (ev.key === 'Home' || ev.key === 'End')) { var tp = ev.key === 'Home' ? 0 : state.total - 1; if (tp !== state.page) { var d0 = tp > state.page ? 1 : -1; state.page = tp; renderBook(d0 > 0 ? 'next' : 'prev', true); } return; }
      var box = scrollableFrom(t, 1) || scrollableFrom(t, -1) || (state.view === 'threads' ? threadsEl : null);
      if (box) {
        var h = box.clientHeight * .85;
        if (ev.key === 'Home') box.scrollTop = 0;
        else if (ev.key === 'End') box.scrollTop = box.scrollHeight;
        else if (isSpace) box.scrollTop += ev.shiftKey ? -h : h;
        else if (ev.key === 'PageDown' || ev.key === 'PageUp') box.scrollTop += nav2[ev.key] * h;
        else box.scrollTop += nav2[ev.key];
      }
    }
  }, true);

  /* ------------------------------------------------------------------ embers */
  var EM = { cv: null, ctx: null, raf: 0, ps: [], sprite: null, w: 0, h: 0, dpr: 1 };
  function emberSprite() {
    var c = document.createElement('canvas'); c.width = c.height = 32;
    var x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,230,170,1)'); g.addColorStop(.25, 'rgba(255,150,70,.85)'); g.addColorStop(1, 'rgba(184,58,40,0)');
    x.fillStyle = g; x.fillRect(0, 0, 32, 32);
    return c;
  }
  function emberSize() {
    EM.dpr = Math.min(window.devicePixelRatio || 1, 2);
    EM.w = window.innerWidth; EM.h = window.innerHeight;
    EM.cv.width = EM.w * EM.dpr; EM.cv.height = EM.h * EM.dpr;
    EM.ctx.setTransform(EM.dpr, 0, 0, EM.dpr, 0, 0);
  }
  function emberSpawn(init) {
    return { x: Math.random() * EM.w, y: init ? Math.random() * EM.h : EM.h + 10, vx: (Math.random() - .5) * .25, vy: -(.25 + Math.random() * .6), r: 2 + Math.random() * 5, a: .25 + Math.random() * .6, ph: Math.random() * 6.28 };
  }
  function embersStart() {
    if (mqReduce.matches || EM.raf) return;
    EM.cv = $('.ism-grim__embers', root);
    EM.ctx = EM.cv.getContext('2d');
    if (!EM.sprite) EM.sprite = emberSprite();
    emberSize();
    var n = mqMobile.matches ? 22 : 44;
    EM.ps = []; for (var i = 0; i < n; i++) EM.ps.push(emberSpawn(true));
    (function loop(ts) {
      EM.raf = requestAnimationFrame(loop);
      if (document.hidden) return;
      var c = EM.ctx; c.clearRect(0, 0, EM.w, EM.h);
      c.globalCompositeOperation = 'lighter';
      for (var j = 0; j < EM.ps.length; j++) {
        var p = EM.ps[j];
        p.x += p.vx + Math.sin(ts * .0006 + p.ph) * .25; p.y += p.vy;
        if (p.y < -12) { EM.ps[j] = emberSpawn(false); continue; }
        var fade = Math.min(1, p.y / (EM.h * .35));
        c.globalAlpha = p.a * fade * (.7 + .3 * Math.sin(ts * .004 + p.ph));
        c.drawImage(EM.sprite, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    })(0);
  }
  function embersStop() {
    if (EM.raf) { cancelAnimationFrame(EM.raf); EM.raf = 0; }
    if (EM.ctx) EM.ctx.clearRect(0, 0, EM.w, EM.h);
  }

  /* ------------------------------------------------------------------ THE THREADS map */
  var T = { built: false, filter: 'all', sel: null, hover: null, raf: 0, run: false, w: 0, h: 0, dpr: 1, cv: null, ctx: null, stage: null, nodes: {}, geo: [], ro: null, layoutKey: '' };
  var DESK_GREEK = { // x,y percent of the stage
    prometheus: [10, 11], cronus: [30, 11], zeus: [50, 11], hera: [70, 11], ares: [90, 11],
    demeter: [9, 34], poseidon: [31, 34], athena: [51, 33], apollo: [71, 34], aphrodite: [91, 34],
    persephone: [10, 57], medusa: [30, 57], perseus: [50, 56], artemis: [70, 57], hephaestus: [90, 57],
    hades: [9, 80], hecate: [25, 80], cerberus: [41, 80], charon: [57, 80], hermes: [73, 80], dionysus: [89, 80]
  };
  var PHONE_ORDER_GREEK = ['prometheus', 'cronus', 'zeus', 'hera', 'poseidon', 'athena', 'apollo', 'artemis', 'ares', 'aphrodite', 'hephaestus', 'demeter', 'persephone', 'hades', 'hecate', 'cerberus', 'charon', 'hermes', 'dionysus', 'medusa', 'perseus'];
  var DESK = CFG.threadLayout ? CFG.threadLayout.desk : DESK_GREEK;
  var PHONE_ORDER = CFG.threadLayout ? CFG.threadLayout.phone : PHONE_ORDER_GREEK;
  var TFILTERS = [['all', 'All'], ['family', 'Family'], ['rivals', 'Rivals']];
  var TCATS = {};
  if (CFG.filters) {
    CFG.filters.forEach(function (f) { if (f.cats) { TFILTERS.push([f.id, f.label.replace(/&amp;/g, '&')]); TCATS[f.id] = f.cats; } });
  } else {
    TFILTERS = [['all', 'All'], ['family', 'Family'], ['rivals', 'Rivals'], ['olympians', 'Olympians'], ['underworld', 'Underworld'], ['monsters', 'Monsters & Titans']];
    TCATS = { olympians: ['olympian'], underworld: ['underworld'], monsters: ['monster', 'titan'] };
  }

  function nodeActive(id) {
    var f = T.filter;
    if (f === 'all') return true;
    if (f === 'family' || f === 'rivals') { var tp = f === 'family' ? 'family' : 'rival'; return ADJ[id].some(function (a) { return a.edge.type === tp; }); }
    return TCATS[f].indexOf(BY[id].category) > -1;
  }
  function edgeActive(ed) {
    var f = T.filter;
    if (f === 'all') return true;
    if (f === 'family') return ed.type === 'family';
    if (f === 'rivals') return ed.type === 'rival';
    return nodeActive(ed.a) && nodeActive(ed.b);
  }

  function threadsBuild() {
    if (T.built) return;
    T.built = true;
    var nodes = NET.map(function (e) {
      return '<button type="button" class="ism-node" data-id="' + e.id + '" aria-label="' + esc(e.name + ', ' + shortEpi(e) + ' — ' + ADJ[e.id].length + ' threads') + '">' +
        '<span class="ism-node__img">' + imgTag(e, '', true) + '</span><span class="ism-node__name">' + esc(e.name) + '</span></button>';
    }).join('');
    threadsEl.innerHTML =
      '<div class="ism-threads">' +
      '<div class="ism-threads__head"><h2 class="ism-grim__title">The Threads</h2><p class="ism-grim__sub">How the gods are connected</p></div>' +
      '<div class="ism-threads__side" role="group" aria-label="Filter the threads"><h3>Filter</h3>' +
      TFILTERS.map(function (f) { return '<button type="button" class="ism-tf" data-tfilter="' + f[0] + '" aria-pressed="false">' + esc(f[1]) + '</button>'; }).join('') + '</div>' +
      '<div class="ism-threads__stage"><canvas class="ism-threads__canvas" aria-hidden="true"></canvas>' + nodes +
      '<div class="ism-threads__legend" aria-hidden="true"><span style="color:' + TYPE_COLOR.family + '"><i></i>Family</span><span style="color:' + TYPE_COLOR.rival + '"><i></i>Rival</span><span style="color:' + TYPE_COLOR.ally + '"><i></i>Ally · Counterpart</span></div></div>' +
      '<aside class="ism-threads__panel" data-lenis-prevent aria-live="polite"></aside>' +
      '<p class="ism-threads__hint">Click a god to inspect · click again to open its page</p></div>';
    T.stage = $('.ism-threads__stage', threadsEl);
    T.cv = $('.ism-threads__canvas', threadsEl);
    T.ctx = T.cv.getContext('2d');
    NET.forEach(function (e) { T.nodes[e.id] = $('.ism-node[data-id="' + e.id + '"]', threadsEl); });
    var panel = $('.ism-threads__panel', threadsEl);

    T.stage.addEventListener('click', function (ev) {
      var n = ev.target.closest('.ism-node'); if (!n) return;
      var id = n.getAttribute('data-id');
      if (T.sel === id) go('entry', id); else threadsSelect(id);
    });
    T.stage.addEventListener('pointerover', function (ev) {
      if (ev.pointerType === 'touch') return;
      var n = ev.target.closest('.ism-node'); var id = n ? n.getAttribute('data-id') : null;
      if (id !== T.hover) { T.hover = id; threadsApply(); }
    });
    T.stage.addEventListener('pointerleave', function () { if (T.hover) { T.hover = null; threadsApply(); } });
    T.stage.addEventListener('focusin', function (ev) { var n = ev.target.closest('.ism-node'); if (n) { T.hover = n.getAttribute('data-id'); threadsApply(); } });
    T.stage.addEventListener('focusout', function () { T.hover = null; threadsApply(); });
    panel.addEventListener('click', function (ev) {
      var lk = ev.target.closest('[data-select]');
      if (lk) threadsSelect(lk.getAttribute('data-select'));
    });
    panel.addEventListener('pointerover', function (ev) {
      var lk = ev.target.closest('[data-select]');
      var note = $('.ism-insp__note', panel);
      if (!lk || !note) return;
      note.textContent = lk.getAttribute('data-label') || '';
      T.hover = lk.getAttribute('data-select'); threadsApply();
    });
    panel.addEventListener('pointerleave', function () { T.hover = null; threadsApply(); });
    if (window.ResizeObserver) { T.ro = new ResizeObserver(function () { if (T.run) threadsLayout(); }); T.ro.observe(T.stage); }
    window.addEventListener('resize', function () { if (T.run) threadsLayout(); });
  }

  function threadsShow(id) {
    threadsBuild();
    if (id && BY[id]) T.sel = id; else if (!T.sel) T.sel = CFG.defaultSelected || 'zeus';
    T.hover = null;
    T.run = true;
    threadsLayout();
    threadsSelect(T.sel, true);
    threadsApply();
    threadsLoop();
  }
  function threadsHide() {
    T.run = false;
    if (T.raf) { cancelAnimationFrame(T.raf); T.raf = 0; }
  }

  function threadsLayout() {
    if (!T.stage) return;
    var r = T.stage.getBoundingClientRect();
    if (!r.width || !r.height) return;
    T.w = r.width; T.h = r.height;
    T.dpr = Math.min(window.devicePixelRatio || 1, 2);
    T.cv.width = Math.round(T.w * T.dpr); T.cv.height = Math.round(T.h * T.dpr);
    T.ctx.setTransform(T.dpr, 0, 0, T.dpr, 0, 0);
    var phone = mqPhone.matches, pos = {};
    if (phone) {
      var rowStep = Math.ceil(PHONE_ORDER.length / 4) > 5 ? 15.4 : 19.2;   // 21 figures need six rows
      PHONE_ORDER.forEach(function (id, i) { pos[id] = [13 + (i % 4) * 24.7, 6 + Math.floor(i / 4) * rowStep]; });
    } else pos = DESK;
    NET.forEach(function (e) {
      var p = pos[e.id] || [50, 50], n = T.nodes[e.id];
      n.style.left = p[0] + '%'; n.style.top = p[1] + '%';
      n._cx = p[0] / 100 * T.w; n._cy = p[1] / 100 * T.h;
    });
    T.geo = EDGES.map(function (ed, i) {
      var A = T.nodes[ed.a], B = T.nodes[ed.b];
      var x0 = A._cx, y0 = A._cy, x1 = B._cx, y1 = B._cy;
      var dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy) || 1;
      var nx = -dy / len, ny = dx / len;
      var off = len * (i % 2 ? 1 : -1) * (.1 + (i % 3) * .05);
      return { ed: ed, len: len, phase: (i * .137) % 1, spd: .7 + (i % 5) * .12,
        x0: x0, y0: y0, x1: x1, y1: y1,
        c1x: x0 + dx * .33 + nx * off, c1y: y0 + dy * .33 + ny * off, c2x: x0 + dx * .66 + nx * off, c2y: y0 + dy * .66 + ny * off };
    });
    threadsDraw(performance.now());
  }

  function threadsSelect(id, silent) {
    if (!BY[id]) return;
    T.sel = id;
    var e = BY[id], panel = $('.ism-threads__panel', threadsEl);
    var seen = {}, pills = ADJ[id].slice().sort(function (a, b) { return (b.own ? 1 : 0) - (a.own ? 1 : 0) || PRI[b.type] - PRI[a.type]; }).map(function (a) {
      if (seen[a.id]) return ''; seen[a.id] = 1;
      var o = BY[a.id], col = TYPE_COLOR[a.type];
      return '<button type="button" class="ism-lk" data-select="' + a.id + '" data-label="' + esc(TYPE_NAME[a.type] + ' — ' + a.label) + '" title="' + esc(a.label) + '"><i style="--dot:' + col + '"></i>' + esc(o.name) + '</button>';
    }).join('');
    panel.innerHTML =
      '<div class="ism-insp__img">' + imgTag(e, '', true) + '</div>' +
      '<h3 class="ism-insp__name">' + esc(e.name) + '</h3>' +
      '<p class="ism-insp__sub"><b>' + esc(e.cultureLabel || REALM_NAME) + '</b> | ' + esc(e.epithet) + '</p>' +
      '<p class="ism-insp__lbl">Linked to:</p><div class="ism-insp__links">' + pills + '</div>' +
      '<p class="ism-insp__note">Hover a name to read the thread.</p>' +
      '<button type="button" class="ism-btn ism-btn--solid" data-act="open-selected">Open Grimoire page</button>';
    threadsApply();
  }

  function threadsApply() {
    if (!T.built) return;
    var focus = T.hover || T.sel;
    var adj = {};
    if (focus) ADJ[focus].forEach(function (a) { adj[a.id] = 1; });
    $$('.ism-tf', threadsEl).forEach(function (b) { var on = b.getAttribute('data-tfilter') === T.filter; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
    NET.forEach(function (e) {
      var n = T.nodes[e.id], off = !nodeActive(e.id);
      n.classList.toggle('is-off', off);
      n.classList.toggle('is-dim', !off && !!focus && e.id !== focus && !adj[e.id]);
      n.classList.toggle('is-sel', e.id === T.sel);
      n.classList.toggle('is-hot', !!T.hover && (e.id === T.hover));
    });
    if (mqReduce.matches || !T.raf) threadsDraw(performance.now());
  }

  function bez(g, t) {
    var u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    return [a * g.x0 + b * g.c1x + c * g.c2x + d * g.x1, a * g.y0 + b * g.c1y + c * g.c2y + d * g.y1];
  }
  function rgba(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function threadsDraw(ts) {
    if (!T.ctx || !T.w) return;
    var c = T.ctx, focus = T.hover || T.sel, still = mqReduce.matches;
    c.clearRect(0, 0, T.w, T.h);
    // pass 1: dim / idle threads, pass 2: highlighted ones on top
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < T.geo.length; i++) {
        var g = T.geo[i], ed = g.ed, act = edgeActive(ed);
        var conn = !!focus && (ed.a === focus || ed.b === focus) && act;
        if ((pass === 0) === conn) continue;
        var col = TYPE_COLOR[ed.type];
        var al = !act ? .05 : focus ? (conn ? 1 : .1) : .5;
        c.beginPath(); c.moveTo(g.x0, g.y0); c.bezierCurveTo(g.c1x, g.c1y, g.c2x, g.c2y, g.x1, g.y1);
        c.lineWidth = conn ? 2.4 : 1.2;
        c.strokeStyle = rgba(col, al);
        c.shadowColor = col; c.shadowBlur = conn ? 16 : (act && !focus ? 5 : 0);
        c.stroke();
        c.shadowBlur = 0;
        if (!still && act && al > .3) {
          var k = conn ? 2 : 1;
          for (var q = 0; q < k; q++) {
            var tt = ((ts * .000085 * g.spd * (conn ? 1.7 : 1)) + g.phase + q * .5) % 1;
            if (i % 2) tt = 1 - tt;
            var p = bez(g, tt), rad = conn ? 7 : 4.5;
            var gr = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], rad);
            gr.addColorStop(0, 'rgba(255,248,225,' + (conn ? .95 : .7) + ')'); gr.addColorStop(.4, rgba(col, conn ? .6 : .35)); gr.addColorStop(1, rgba(col, 0));
            c.fillStyle = gr; c.beginPath(); c.arc(p[0], p[1], rad, 0, 6.2832); c.fill();
          }
        }
      }
    }
  }
  function threadsLoop() {
    if (T.raf || mqReduce.matches) { if (mqReduce.matches) threadsDraw(0); return; }
    (function f(ts) {
      if (!T.run) { T.raf = 0; return; }
      T.raf = requestAnimationFrame(f);
      if (document.hidden) return;
      threadsDraw(ts);
    })(performance.now());
  }

  /* ------------------------------------------------------------------ loader / mount */
  function loaderDone() {
    var l = document.getElementById('loader');
    if (!l) return true;
    if (l.classList.contains('is-done')) return true;
    var cs = window.getComputedStyle(l);
    return cs.display === 'none' || cs.visibility === 'hidden';
  }
  function watchLoader(then) {
    var body = document.body;
    if (loaderDone()) { body.classList.remove('ism-loading'); then(); return; }
    body.classList.add('ism-loading');
    var fired = false, iv = 0;
    function check() {
      if (fired || !loaderDone()) return;
      fired = true; clearInterval(iv);
      body.classList.remove('ism-loading');
      then();
    }
    var l = document.getElementById('loader');
    if (window.MutationObserver) {
      var mo = new MutationObserver(function () { check(); if (fired) mo.disconnect(); });
      mo.observe(l, { attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
      mo.observe(body, { attributes: true, attributeFilter: ['class'] });
    }
    l.addEventListener('transitionend', check);
    iv = setInterval(check, 400);
  }

  function mount() {
    if (window.ISMGrimoire && window.ISMGrimoire.__mounted) return;
    buildNav(); buildFab(); buildRoot();
    document.body.classList.add('ism-has-nav');
    window.ISMGrimoire.__mounted = true;
    frameInit();
    watchSound();
    window.addEventListener('hashchange', function () {
      if (document.body.classList.contains('ism-loading')) return;
      routeHash(false);
    });
    mqReduce.addEventListener && mqReduce.addEventListener('change', function () { if (state.open) { embersStop(); embersStart(); if (T.run) threadsLoop(); } });
    window.addEventListener('resize', function () {
      if (state.open && EM.cv && EM.raf) emberSize();
      clearTimeout(state.rsT); state.rsT = setTimeout(relayout, 160);
    });
    document.addEventListener('visibilitychange', function () { if (!document.hidden && T.run) threadsApply(); });
    watchLoader(function () { if (parseHash()) routeHash(true); });
  }

  /* ------------------------------------------------------------------ public API */
  window.ISMGrimoire = {
    __mounted: false,
    open: function (v) { if (v === 'hub' || v === 'index' || v === 'threads') openView(v); else if (v && BY[String(v).toLowerCase()]) openView('entry', String(v).toLowerCase()); else openLast(); },
    openEntry: function (id) { openView('entry', String(id || '').toLowerCase()); },
    openThreads: function () { openView('threads'); },
    openIndex: function () { openView('index'); },
    close: function () { close(); },
    isOpen: function () { return !!state.open; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
