/* Iron Saga Myths — asset loader + loading screen.
   The loading screen holds only for the SHARED files (no realm tag in assets-manifest.js: the page code, the Hall of Realms
   gate's still, first frame and loop video, the Grimoire) — and, when a visitor is taken straight into a realm (fresh pick or
   deep link), for that realm's FIRST SCENES too. Nothing else blocks the gate.
   Everything is downloaded into a persistent Cache Storage cache (served afterwards by sw.js). Only compressed bytes are
   stored: frames are still decoded on demand, in a small window around the playhead, by app.js.
   Fallbacks: no Cache Storage / file:// → fetch into the HTTP cache; quota failure → stop caching and keep going;
   anything that fails for good is left to the normal on-demand loader.
   Manifest entries: [path, bytes, tag].  tag: none = shared (gate), 'greek' | 'japanese' = that realm's files,
   'x' = files no open realm uses yet (fetched last), 'n' = never preloaded (unreferenced; listed for byte accounting only).
   Lanes: 'fg' (6 parallel) = the gate and whatever realm the visitor just picked (its first scenes); 'bg' (2 parallel, quiet:
   paused while the tab is hidden and skipped on data-saver / 2g unless the visitor chose that realm) = the rest of the chosen
   realm, then the remembered realm, then the other open realms, then 'x'.
   A realm's FIRST SCENES (tier 1) are its code/data files, its boot still and its first chapter's stills + frames; the rest
   (later chapters, finale, episode videos, Grimoire portraits) is tier 2, ordered chapter by chapter with videos last.
   API on window.ISM_PRELOAD: loadRealm(id, cb), realmReady(id), realmProgress(id), stats(), hold(fn), complete(). */
(function () {
  'use strict';

  var loader = document.getElementById('loader');
  var bar = document.getElementById('loaderBar');
  var pctEl = document.getElementById('loaderPct');
  var mbEl = document.getElementById('loaderMb');
  var skipBtn = document.getElementById('loaderSkip');
  var statusEl = document.getElementById('loaderStatus');
  var M = window.ISM_MANIFEST;
  var RS = window.ISM_REALMS || {};
  var proto = window.location.protocol;
  var isHttp = /^https?:$/.test(proto);
  var entryRealm = window.ISM_REALM_ID || 'greek';
  var direct = !!window.ISM_DIRECT;             // a realm was chosen (pick / deep link): its first scenes hold the loading screen too
  var defaultRealm = window.ISM_DEFAULT_REALM || null;

  var waiters = [], released = false, finished = false, skipped = false;
  var state = {
    active: false, done: false, released: false, skipped: false, mode: 'none',
    total: 0, loaded: 0, files: 0, filesDone: 0, realm: entryRealm, direct: direct, gateFiles: 0, gateBytes: 0,
    failed: [], cachedHits: 0, quotaFailed: false, version: M ? M.version : null,
    startedAt: Date.now(), finishedAt: 0, idleStarted: false
  };
  window.ISM_PRELOAD = state;

  function release() {
    if (released) return;
    released = true;
    state.released = true;
    waiters.splice(0).forEach(function (fn) { try { fn(); } catch (e) {} });
  }
  // app.js calls this before it reveals the gate; the callback runs once the loading screen is over (or skipped).
  state.hold = function (fn) { if (released) fn(); else waiters.push(fn); };
  // true when the loading screen's files are all stored, so the old background preloader has nothing left to do
  state.complete = function () { return finished && !skipped && state.failed.length === 0 && state.mode !== 'none'; };
  // not active (file:// or old browser): every realm is "ready" at once
  state.loadRealm = function (id, cb) { if (cb) cb(); };
  state.warmRealm = function () {};
  state.realmReady = function () { return true; };
  state.realmProgress = function () { return 1; };
  state.stats = function () { return {}; };
  state.later_start = function () {};

  if (!loader || !M || !M.files || !M.files.length || !window.fetch || !isHttp) {
    // file:// or an old browser: keep the original short boot loader.
    state.done = true;
    release();
    return;
  }
  state.active = true;
  document.documentElement.classList.add('ism-preloading');

  /* ---------- records, tiers and ranking ---------- */
  var recs = {};                                   // path → { f, st: 0 idle | 1 running | 2 done | 3 failed, got, q: null | 'fg' | 'bg', user }
  M.files.forEach(function (f) { recs[f[0]] = { f: f, st: 0, got: 0, q: null, user: false }; });
  var mobileDevice = (window.innerWidth < 720) || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  var isAsset = function (p) { return p.indexOf('assets/') === 0 || p.indexOf('grimoire/assets/') === 0; };
  var isVideo = function (p) { return p.indexOf('assets/video/') === 0; };
  var isMobileImg = function (p) { return p.indexOf('assets/mobile/') === 0; };

  var tierCache = {};
  // chapter index (1…) a realm asset belongs to, or 0 when it belongs to none
  function chapterOf(p, keys) {
    for (var i = 1; i < keys.length; i++) {
      var k = keys[i];
      if (p.indexOf('/' + k + '/') >= 0 || p.indexOf('scene-' + k + '.') >= 0 || p.indexOf('scene-' + k + '-mobile.') >= 0 ||
          p.indexOf('node-' + k + '.') >= 0 || p.indexOf('/' + k + '-') >= 0) return i;
    }
    return 0;
  }
  // { first: [files], rest: [files] } for one realm tag
  function tiers(id) {
    if (tierCache[id]) return tierCache[id];
    var cfg = RS[id] || {}, keys = (cfg.chapters || []).map(function (c) { return c.key; });
    var bootPath = cfg.bootStill ? 'assets/desktop/scene-' + cfg.bootStill + '.webp' : '';
    var first = [], rest = [];
    M.files.forEach(function (f) {
      if (f[2] !== id) return;
      var p = f[0], ch = chapterOf(p, keys), rank;
      if (!isAsset(p) || p === bootPath) { f = f.concat(); first.push([f, -1]); return; }   // code/data files and the boot still
      if (isMobileImg(p)) rank = 300 + ch;
      else if (isVideo(p)) rank = 200 + ch;
      else rank = ch ? ch : 100;
      if (ch === 1 && rank === 1) first.push([f, 1]); else rest.push([f, rank]);
    });
    var byRank = function (a, b) { return a[1] - b[1] || (a[0][0] < b[0][0] ? -1 : 1); };
    first.sort(byRank); rest.sort(byRank);
    var out = { first: first.map(function (e) { return e[0]; }), rest: rest.map(function (e) { return e[0]; }) };
    tierCache[id] = out;
    return out;
  }
  function byTag(tag) { return M.files.filter(function (f) { return f[2] === tag; }); }
  var gateList = M.files.filter(function (f) { return !f[2]; });

  function bytesOf(list) {
    var b = 0;
    for (var i = 0; i < list.length; i++) { var r = recs[list[i][0]]; b += r.st === 2 ? list[i][1] : Math.min(r.got, list[i][1]); }
    return b;
  }
  function sizeOf(list) { var b = 0; list.forEach(function (f) { b += f[1]; }); return b; }
  function allSettled(list) { for (var i = 0; i < list.length; i++) if (recs[list[i][0]].st < 2) return false; return true; }

  // what this loading screen holds for: the gate, plus the chosen realm's first scenes when entering directly
  var holdList = gateList.slice();
  if (direct && RS[entryRealm]) holdList = holdList.concat(tiers(entryRealm).first);
  var total = sizeOf(holdList);
  state.total = total; state.files = holdList.length; state.gateFiles = gateList.length; state.gateBytes = sizeOf(gateList);

  var cacheName = 'ism-assets-r4-' + M.version;   // must match sw.js
  var cache = null;
  var useCache = false;
  var shown = 0, target = 0;
  var FG_CONC = 6, BG_CONC = 2;
  var ATTEMPTS = 3;

  function fmtMB(b) { return (b / 1e6).toFixed(1); }
  if (mbEl) mbEl.textContent = '0.0 / ' + fmtMB(total) + ' MB';
  if (direct && statusEl && RS[entryRealm]) statusEl.textContent = 'Opening the ' + (RS[entryRealm].name || '') + ' realm';

  function progress() {
    var p = bytesOf(holdList);
    target = Math.max(target, Math.min(1, p / total));
    state.loaded = Math.min(p, total);
  }

  // Smooth the bar so it glides rather than jumps.
  var lastShownPct = -1;
  function paint() {
    progress();
    shown += (target - shown) * 0.12;
    if (target - shown < 0.0008) shown = target;
    var pct = finished ? Math.round(shown * 100) : Math.floor(shown * 100);
    if (bar) bar.style.transform = 'scaleX(' + shown.toFixed(4) + ')';
    if (pct !== lastShownPct) {
      lastShownPct = pct;
      if (pctEl) pctEl.textContent = pct + '%';
      if (mbEl) mbEl.textContent = fmtMB(Math.min(total, shown * total)) + ' / ' + fmtMB(total) + ' MB';
    }
    if (!(finished && shown >= target)) requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);

  function finish() {
    if (finished) return;
    finished = true;
    state.done = true;
    shown = 1; target = 1;               // downloads are over: show 100% before the reveal
    state.finishedAt = Date.now();
    if (!skipped) {
      if (statusEl) statusEl.textContent = direct ? 'The gate opens' : 'The hall is open';
      loader.classList.add('is-loaded');
    }
    // let the bar visibly reach 100% before the gate is revealed
    var wait = skipped || window.ISM_OPENED ? 0 : (reduced() ? 150 : 650);   // a realm opening already played: nothing to hold
    setTimeout(function () {
      if (bar) bar.style.transform = 'scaleX(1)';
      if (pctEl) pctEl.textContent = '100%';
      if (mbEl) mbEl.textContent = fmtMB(total) + ' / ' + fmtMB(total) + ' MB';
      release();
      idleStart();             // remembered realm starts preloading as soon as the gate is revealed
    }, wait);
  }
  function reduced() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  if (skipBtn) {
    setTimeout(function () { if (!finished) skipBtn.classList.add('is-shown'); }, 4000);
    skipBtn.addEventListener('click', function () {
      if (finished) return;
      skipped = true;
      state.skipped = true;
      finish();               // downloads carry on quietly in the background
    });
  }

  function timeout(promise, ms, ctrl) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () { try { ctrl && ctrl.abort(); } catch (e) {} reject(new Error('timeout')); }, ms);
      promise.then(function (v) { clearTimeout(t); resolve(v); }, function (e) { clearTimeout(t); reject(e); });
    });
  }

  // Download one file, streaming its bytes for progress. Returns the body as a Blob.
  function download(rec) {
    var url = rec.f[0], size = rec.f[1];
    var ctrl = window.AbortController ? new AbortController() : null;
    var opts = { cache: (/\.(?:html|js|css)$/i.test(url) ? 'no-cache' : 'default'), credentials: 'same-origin' };
    if (ctrl) opts.signal = ctrl.signal;
    var stall = 0;
    function arm() { clearTimeout(stall); stall = setTimeout(function () { try { ctrl && ctrl.abort(); } catch (e) {} }, 30000); }
    arm();
    return fetch(url, opts).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      if (!res.body || !res.body.getReader) {
        return res.blob().then(function (b) { clearTimeout(stall); rec.got = b.size; return { blob: b, res: res }; });
      }
      var reader = res.body.getReader();
      var chunks = [], got = 0;
      function pump() {
        return reader.read().then(function (part) {
          arm();
          if (part.done) {
            clearTimeout(stall);
            var type = res.headers.get('Content-Type') || '';
            return { blob: new Blob(chunks, { type: type }), res: res };
          }
          chunks.push(part.value);
          got += part.value.byteLength;
          rec.got = Math.min(got, size || got);
          return pump();
        });
      }
      return pump();
    }, function (e) { clearTimeout(stall); throw e; });
  }

  function store(url, blob, res) {
    if (!useCache || !cache) return Promise.resolve();
    var headers = new Headers();
    var ct = res.headers.get('Content-Type');
    if (ct) headers.set('Content-Type', ct);
    headers.set('Content-Length', String(blob.size));
    headers.set('Accept-Ranges', 'bytes');
    var response = new Response(blob, { status: 200, statusText: 'OK', headers: headers });
    return cache.put(url, response).catch(function (e) {
      // Quota exceeded (e.g. iOS storage limits) or private mode: stop caching, keep downloading
      // into the HTTP cache, and let the normal on-demand loading cover anything missing.
      state.quotaFailed = true;
      useCache = false;
    });
  }

  function loadOne(rec) {
    var url = rec.f[0];
    var abs = new URL(url, window.location.href).href;
    var check = (useCache && cache) ? cache.match(abs, { ignoreVary: true }).catch(function () { return null; }) : Promise.resolve(null);
    return check.then(function (hit) {
      if (hit) { state.cachedHits++; return true; }
      var attempt = 0;
      function tryOnce() {
        attempt++;
        return download(rec).then(function (r) {
          return store(abs, r.blob, r.res);
        }).catch(function () {
          if (attempt < ATTEMPTS) {
            rec.got = 0;
            return new Promise(function (ok) { setTimeout(ok, 600 * attempt); }).then(tryOnce);
          }
          state.failed.push(url);
          rec.bad = true;
          return false;
        });
      }
      return tryOnce();
    });
  }

  /* ---------- scheduler: two lanes ---------- */
  var fgQ = [], bgQ = [], fgAct = 0, bgAct = 0, bgTimer = 0;
  var realmWaits = [];
  var conn = navigator.connection || null;
  function slowNet() { var c = navigator.connection || conn; return !!(c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))); }

  // queue files on a lane (front = ahead of what is already waiting); a 'bg' file asked for on 'fg' is promoted
  function enqueue(list, lane, front, user) {
    var add = [], set = {};
    list.forEach(function (f) {
      var r = recs[f[0]];
      if (!r || r.st > 0) return;
      if (lane === 'bg' && isMobileImg(f[0]) && !mobileDevice) return;    // phone-sized images are never needed on a desktop
      if (r.q === 'fg') return;
      if (r.q === 'bg' && lane === 'bg' && !front) { if (user) r.user = true; return; }
      if (user) r.user = true;
      set[f[0]] = 1; add.push(r);
    });
    if (!add.length) return;
    if (bgQ.length) bgQ = bgQ.filter(function (r) { return !set[r.f[0]]; });
    add.forEach(function (r) { r.q = lane; });
    if (lane === 'fg') fgQ = front ? add.concat(fgQ) : fgQ.concat(add);
    else bgQ = front ? add.concat(bgQ) : bgQ.concat(add);
  }
  function settle(rec, lane) {
    rec.st = rec.bad ? 3 : 2; rec.q = null;
    if (rec.st === 2) rec.got = rec.f[1];
    state.filesDone++;
    if (lane === 'fg') fgAct--; else bgAct--;
    checkRealmWaits();
    schedule();
  }
  function run(rec, lane) {
    rec.st = 1; rec.q = null;
    if (lane === 'fg') fgAct++; else bgAct++;
    loadOne(rec).then(function () { settle(rec, lane); }, function () { rec.bad = true; settle(rec, lane); });
  }
  function schedule() {
    while (fgAct < FG_CONC && fgQ.length) run(fgQ.shift(), 'fg');
    if (fgQ.length || fgAct > 0 || !useBg()) return;
    // background: only while idle, only while the tab is visible, skipped on data-saver / 2g unless the visitor chose it
    if (document.hidden) { if (!bgTimer) bgTimer = setTimeout(function () { bgTimer = 0; schedule(); }, 2000); return; }
    while (bgAct < BG_CONC && bgQ.length) {
      if (slowNet() && !bgQ[0].user) return;
      run(bgQ.shift(), 'bg');
    }
  }
  function useBg() { return bgQ.length > 0; }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) schedule(); });

  function checkRealmWaits() {
    for (var i = realmWaits.length - 1; i >= 0; i--) {
      var w = realmWaits[i];
      if (allSettled(tiers(w.id).first)) { realmWaits.splice(i, 1); try { w.cb(); } catch (e) {} }
    }
  }

  /* ---------- public realm API ---------- */
  // Load a realm because the visitor picked it (or is about to enter it): its first scenes go to the front of the foreground
  // lane, the rest of it follows quietly. cb runs once the first scenes are stored (at once if they already are).
  state.loadRealm = function (id, cb) {
    if (!RS[id] || !RS[id].open) { if (cb) cb(); return; }
    var t = tiers(id);
    enqueue(t.first, 'fg', true, true);
    enqueue(t.rest, 'bg', true, true);
    if (cb) { if (allSettled(t.first)) cb(); else realmWaits.push({ id: id, cb: cb }); }
    queueOthers(id);           // after the chosen realm, quietly fetch the other realms
    schedule();
  };
  function queueOthers(mine) {
    if (slowNet()) return;
    var order = (RS.order || Object.keys(RS)).filter(function (k) { return RS[k] && RS[k].open && k !== mine; });
    order.forEach(function (k) { var t = tiers(k); enqueue(t.first, 'bg', false); enqueue(t.rest, 'bg', false); });
    enqueue(byTag('x'), 'bg', false);
  }
  // hover / focus intent on a gate: fetch only that realm's first scenes, in the foreground lane, no rest-of-realm
  state.warmRealm = function (id) {
    if (!RS[id] || !RS[id].open) return;
    enqueue(tiers(id).first, 'fg', false, false);
    schedule();
  };
  state.realmReady = function (id) { return !RS[id] || !RS[id].open || allSettled(tiers(id).first); };
  state.realmProgress = function (id) { var t = tiers(id).first, s = sizeOf(t); return s ? Math.min(1, bytesOf(t) / s) : 1; };
  state.stats = function () {
    var out = { gate: { files: gateList.length, bytes: sizeOf(gateList), loaded: bytesOf(gateList) }, realms: {}, queued: { fg: fgQ.length, bg: bgQ.length }, active: { fg: fgAct, bg: bgAct }, mobile: mobileDevice };
    Object.keys(RS).forEach(function (id) {
      if (!RS[id] || !RS[id].open) return;
      var t = tiers(id);
      out.realms[id] = { firstBytes: sizeOf(t.first), firstLoaded: bytesOf(t.first), firstReady: allSettled(t.first), restBytes: sizeOf(t.rest), restLoaded: bytesOf(t.rest), restReady: allSettled(t.rest) };
    });
    return out;
  };

  // After the gate is revealed: the remembered (or just-entered) realm first, then the other open realms, then unused files
  function idleStart() {
    if (state.idleStarted) return;
    state.idleStarted = true;
    var mine = direct ? entryRealm : defaultRealm;
    var mineOpen = mine && RS[mine] && RS[mine].open;
    if (!mineOpen) return;      // nobody has chosen a realm yet: nothing is downloaded on spec (hovering a gate warms that realm's first scenes)
    if (mineOpen && direct) state.loadRealm(mine);        // a chosen realm keeps loading (rest of it) even on data-saver
    if (slowNet()) return;
    if (mineOpen && !direct) { var mt = tiers(mine); enqueue(mt.first, 'bg', true); enqueue(mt.rest, 'bg', false); }   // the remembered realm, quietly, first
    queueOthers(mine);
    schedule();
  }
  state.later_start = function () { idleStart(); };

  function openCache() {
    if (!window.caches || !window.isSecureContext) { state.mode = 'http-cache'; return Promise.resolve(); }
    return timeout(caches.open(cacheName), 5000).then(function (c) {
      cache = c;
      useCache = true;
      state.mode = 'cache-storage';
      // Register the service worker that serves this cache (and drop caches from older versions).
      if (navigator.serviceWorker) {
        navigator.serviceWorker.register('sw.js?v=' + encodeURIComponent(M.version), { updateViaCache: 'none' }).catch(function () {});
        caches.keys().then(function (keys) {
          keys.forEach(function (k) { if (k.indexOf('ism-assets-') === 0 && k !== cacheName) caches.delete(k); });
        }).catch(function () {});
      }
      // Ask the browser not to evict the cache under storage pressure (ignored where unsupported).
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) {}
    }).catch(function () { state.mode = 'http-cache'; });
  }

  // Hard ceiling: never hold the visitor forever, whatever happens to the network.
  var ceiling = setTimeout(finish, 10 * 60 * 1000);
  function afterHold() { clearTimeout(ceiling); finish(); }
  function holdSettled() { return allSettled(holdList); }
  var holdCheck = setInterval(function () { if (holdSettled()) { clearInterval(holdCheck); afterHold(); } }, 100);
  openCache().then(function () {
    enqueue(gateList, 'fg', false);
    if (direct && RS[entryRealm]) enqueue(tiers(entryRealm).first, 'fg', false, true);
    schedule();
  });

  /* ---------- ambient embers (skipped for reduced motion) ---------- */
  var cv = document.getElementById('loaderEmbers');
  if (cv && !reduced() && cv.getContext) {
    var ctx = cv.getContext('2d');
    var W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var embers = [];
    var resize = function () {
      W = window.innerWidth; H = window.innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    var N = W < 700 ? 34 : 60;
    for (var i = 0; i < N; i++) {
      embers.push({ x: Math.random() * W, y: Math.random() * H, r: 0.6 + Math.random() * 1.6, v: 0.15 + Math.random() * 0.45, s: Math.random() * 6.28, a: 0.25 + Math.random() * 0.55 });
    }
    var t0 = performance.now();
    var draw = function (now) {
      if (loader.classList.contains('is-done')) return;
      var t = (now - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      for (var j = 0; j < embers.length; j++) {
        var e = embers[j];
        e.y -= e.v;
        e.x += Math.sin(t * 0.6 + e.s) * 0.25;
        if (e.y < -4) { e.y = H + 4; e.x = Math.random() * W; }
        var flick = 0.65 + 0.35 * Math.sin(t * 3 + e.s * 2);
        ctx.beginPath();
        ctx.fillStyle = 'rgba(255,' + Math.round(120 + 60 * flick) + ',60,' + (e.a * flick).toFixed(3) + ')';
        ctx.shadowColor = 'rgba(224,90,43,.8)';
        ctx.shadowBlur = 6;
        ctx.arc(e.x, e.y, e.r, 0, 6.2832);
        ctx.fill();
      }
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  }
})();
