/* =========================================================================
   IRON SAGA MYTHS — realm selection (runs in <head>, right after realms-data.js).
   Decides which realm config the ONE engine boots with, and whether the visitor lands on the
   Hall of Realms gate or is taken straight into a realm.

   Every visit lands on the gate, EXCEPT when the visitor has just chosen a realm:
     1. in-site pick     ISM_GO_REALM(realm) sets a one-shot sessionStorage marker ("ism-enter") and navigates to
                         index.html?realm=…  The marker is consumed on the next load → that realm is entered directly.
     2. deep link        index.html?realm=japanese opened as a NEW navigation (typed URL, bookmark, shared link, link click):
                         Navigation Timing type "navigate" → entered directly.
     3. motion toggle    the Grimoire's reduced-motion switch reloads the journey in place and leaves sessionStorage
                         "ism-motion-position" behind → the journey is resumed once.
   Anything else — first visit, a reload (even of a URL that still says ?realm=…), back/forward, a tab restore — lands on
   the gate. ?realm= is stripped from the address bar with history.replaceState as soon as it has been read, so a later
   reload or back/forward of that history entry can never re-enter by itself.

   The engine always needs *some* realm config to boot. At the gate that is the visitor's remembered realm ("ism-realm",
   so its "Continue" shortcut enters in one click with no reload); with no memory it is a technical placeholder (greek)
   that loads nothing of its own and is never announced to the visitor as a default.

   Sets window.ISM_REALM (config), ISM_REALM_ID, ISM_DIRECT (true = enter now), ISM_DEFAULT_REALM (remembered realm id or
   null), ISM_ENTRY (QA details), <html data-realm="…">.  Classic script — no modules.
   ========================================================================= */
(function () {
  'use strict';
  var R = window.ISM_REALMS;
  if (!R) return;
  var open = function (k) { return !!(k && R[k] && R[k].open); };

  var opened = null, q = null, saved = null, markerRealm = null, resume = false, navType = null, cleaned = false;
  try {
    var m = /(?:^|[?&])realm=([a-z]+)(?:&|$)/i.exec(window.location.search);
    q = m ? m[1].toLowerCase() : null;
  } catch (e) {}
  try { saved = window.localStorage.getItem('ism-realm'); } catch (e) {}
  if (!open(saved)) saved = null;

  // how was this document reached?  'navigate' | 'reload' | 'back_forward' | 'prerender' (null when unknown)
  try {
    var nv = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (nv && nv.type) navType = nv.type;
    else if (window.performance && performance.navigation) navType = ['navigate', 'reload', 'back_forward'][performance.navigation.type] || null;
  } catch (e) {}

  // one-shot marker written by ISM_GO_REALM (read once, always removed)
  try {
    var raw = window.sessionStorage.getItem('ism-enter');
    if (raw) {
      window.sessionStorage.removeItem('ism-enter');
      var mk = JSON.parse(raw);
      if (mk && open(mk.r) && Date.now() - mk.t < 30000) {
        markerRealm = mk.r;
        // a realm opening (openings.js) already played on the previous page: it left the exact landing frame to paint first
        if (mk.opened === true && typeof mk.landImg === 'string' && /^assets\/[A-Za-z0-9_\-.\/]+\.(?:webp|jpg|png)$/.test(mk.landImg)) opened = mk;
      }
    }
    resume = window.sessionStorage.getItem('ism-motion-position') !== null;
  } catch (e) {}

  var via = 'gate', enter = null;
  if (markerRealm) { enter = markerRealm; via = 'pick'; }
  else if (open(q) && navType !== 'reload' && navType !== 'back_forward') { enter = q; via = 'deep-link'; }
  else if (resume && saved) { enter = saved; via = 'resume'; }

  // the address bar never keeps ?realm= (a reload / back / forward of this entry must land on the gate)
  if (q !== null) {
    try {
      if (window.history && history.replaceState) {
        history.replaceState(history.state, '', window.location.pathname + window.location.hash);
        cleaned = true;
      }
    } catch (e) {}
  }

  var id = enter || saved || 'greek';
  var direct = !!enter;

  window.ISM_REALM_ID = id;
  window.ISM_REALM = R[id];
  window.ISM_DIRECT = direct;
  window.ISM_DEFAULT_REALM = saved;
  window.ISM_GATE_TITLE = 'Iron Saga Myths — The Hall of Realms';
  window.ISM_ENTRY = { via: via, navType: navType, query: q, cleaned: cleaned, resume: resume, saved: saved, boot: id, direct: direct };
  document.documentElement.setAttribute('data-realm', id);
  document.documentElement.classList.add('ism-at-gate');   // the journey palette switches on once the visitor is past the gate
  document.title = direct && R[id].pageTitle ? R[id].pageTitle : window.ISM_GATE_TITLE;

  // URL of the page for another realm (a realm page is the same page reloaded into that realm's config)
  window.ISM_REALM_URL = function (realm) {
    var u = window.location.pathname.replace(/^.*\//, '') || 'index.html';
    return u + '?realm=' + encodeURIComponent(realm);
  };
  // remember the realm as the visitor's default (localStorage is best-effort: private mode may throw)
  window.ISM_REMEMBER_REALM = function (realm, active) {
    if (open(realm)) window.ISM_DEFAULT_REALM = realm;
    try {
      window.localStorage.setItem('ism-realm', realm);
      window.localStorage.setItem('ism-realm-active', active ? '1' : '0');   // legacy flag, no longer read
    } catch (e) {}
    if (typeof window.ISM_DEFAULT_CHANGED === 'function') { try { window.ISM_DEFAULT_CHANGED(); } catch (e) {} }
  };
  // go to another realm and enter it straight away (one-shot marker + navigation; hash e.g. '#grimoire')
  // extra (optional): { opened, landP, landImg, landW, landH, landS, landF } when the realm's opening already played
  window.ISM_GO_REALM = function (realm, hash, extra) {
    var mk = { r: realm, t: Date.now() };
    if (extra && typeof extra === 'object') for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) mk[k] = extra[k];
    try { window.sessionStorage.setItem('ism-enter', JSON.stringify(mk)); } catch (e) {}
    window.location.href = window.ISM_REALM_URL(realm) + (hash || '');
  };
  if (direct) window.ISM_REMEMBER_REALM(id, true);

  /* Opened entry: the visitor just watched this realm's opening on the previous page, which ended on the exact landing frame.
     Before the first paint: html.ism-opened + an inline background of that frame (cover-fit with the scene's own camera scale and
     focal point, like #scene draws it) + the loader hidden, so the browser shows the SAME picture while app.js boots and renders
     #scene at landP. app.js then calls ISM_OPEN_DONE() and the class goes. */
  window.ISM_OPENED = false;
  window.ISM_OPENED_P = null;
  if (opened && via === 'pick' && enter === opened.r) {
    try {
      var root = document.documentElement;
      var vw = window.innerWidth || 1280, vh = window.innerHeight || 720;
      var iw = +opened.landW || 0, ih = +opened.landH || 0, sc = +opened.landS || 1, fx = isFinite(+opened.landF) ? +opened.landF : 0.5;
      var pos = 'center', size = 'cover', fitCss = '', dimCss = '', FOC = window.ISM_FOCAL;
      if (iw > 0 && ih > 0) {
        // the SAME crop maths as app.js scenePlan / openings.js bakeLanding: ISM_FOCAL.plan (portrait subject framing, else cover + focal)
        var lb = opened.landBox, bx = lb && lb.length >= 6 && FOC ? { x0: +lb[0], y0: +lb[1], x1: +lb[2], y1: +lb[3], cx: +lb[4], cy: +lb[5] } : null;
        var PL = FOC ? FOC.plan(bx, iw, ih, vw, vh, { scale: sc, focal: fx, band: opened.landBand || null, pad: opened.landPad == null ? undefined : +opened.landPad, off: !!+opened.landOff }) : null;
        if (!PL) { var k = Math.max(vw / iw, vh / ih) * sc; PL = { fit: false, dw: iw * k, dh: ih * k, x: (vw - iw * k) * fx, y: (vh - ih * k) * 0.5 }; }
        if (PL.fit) {
          // zoomed-out band: dimmed full-screen frame behind, the sharp frame on top with feathered top / bottom edges (mask, no blur)
          var B = PL.bg;
          pos = B.x.toFixed(1) + 'px ' + B.y.toFixed(1) + 'px'; size = B.dw.toFixed(1) + 'px ' + B.dh.toFixed(1) + 'px';
          dimCss = 'linear-gradient(rgba(5,5,7,' + PL.dim.toFixed(3) + '),rgba(5,5,7,' + PL.dim.toFixed(3) + ')), ';
          var ft = PL.ft / PL.dh * 100, fb = 100 - PL.fb / PL.dh * 100;
          fitCss = 'html.ism-opened body::before{content:"";position:fixed;z-index:0;pointer-events:none;left:' + PL.x.toFixed(1) + 'px;top:' + PL.y.toFixed(1) + 'px;width:' + PL.dw.toFixed(1) + 'px;height:' + PL.dh.toFixed(1) + 'px;' +
            'background:url("' + opened.landImg + '") 0 0 / 100% 100% no-repeat;' +
            '-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 ' + ft.toFixed(2) + '%,#000 ' + fb.toFixed(2) + '%,transparent 100%);mask-image:linear-gradient(to bottom,transparent 0,#000 ' + ft.toFixed(2) + '%,#000 ' + fb.toFixed(2) + '%,transparent 100%)}';
        } else {
          pos = PL.x.toFixed(1) + 'px ' + PL.y.toFixed(1) + 'px'; size = PL.dw.toFixed(1) + 'px ' + PL.dh.toFixed(1) + 'px';
        }
      }
      var hasData = typeof opened.landData === 'string' && opened.landData.indexOf('data:image/jpeg;base64,') === 0 && opened.landData.length < 180000;
      var bg = dimCss + 'url("' + opened.landImg + '") ' + pos + ' / ' + size + ' no-repeat' + (hasData ? ', url("' + opened.landData + '") center / cover no-repeat' : '') + ' #050507';
      window.ISM_OPENED = true;
      window.ISM_OPENED_P = isFinite(+opened.landP) ? +opened.landP : null;
      root.classList.add('ism-opened');
      root.style.background = bg;
      var st = document.createElement('style');
      st.id = 'ismOpenedStyle';
      st.textContent = 'html.ism-opened body{background:' + bg + ' !important}html.ism-opened #loader{display:none !important}' + fitCss;
      (document.head || root).appendChild(st);
      var done = false;
      window.ISM_OPEN_DONE = function () {
        if (done) return; done = true;
        var ld = document.getElementById('loader');
        if (ld) { ld.classList.add('is-done'); ld.style.display = 'none'; }
        root.classList.remove('ism-opened');
        root.style.background = '';
        if (st.parentNode) st.parentNode.removeChild(st);
      };
      setTimeout(window.ISM_OPEN_DONE, 15000);   // never leave the picture up if the engine never reports
    } catch (e) {}
  }
  if (!window.ISM_OPEN_DONE) window.ISM_OPEN_DONE = function () {};
})();
