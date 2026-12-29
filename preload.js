/* Iron Saga Myths — full-preload loading screen.
   Before the Hall of Realms gate is revealed, every file in assets-manifest.js is downloaded
   into a persistent Cache Storage cache (served afterwards by sw.js), so scrolling never waits
   on the network. Only compressed bytes are stored: frames are still decoded on demand, in a
   small window around the playhead, by app.js.
   Fallbacks: no Cache Storage / file:// → fetch into the HTTP cache; quota failure → stop
   caching and keep going; anything that fails for good is left to the normal on-demand loader. */
(function () {
  'use strict';

  var loader = document.getElementById('loader');
  var bar = document.getElementById('loaderBar');
  var pctEl = document.getElementById('loaderPct');
  var mbEl = document.getElementById('loaderMb');
  var skipBtn = document.getElementById('loaderSkip');
  var statusEl = document.getElementById('loaderStatus');
  var M = window.ISM_MANIFEST;
  var proto = window.location.protocol;
  var isHttp = /^https?:$/.test(proto);

  var waiters = [], released = false, finished = false, skipped = false;
  var state = {
    active: false, done: false, released: false, skipped: false, mode: 'none',
    total: M ? M.total : 0, loaded: 0, files: M ? M.files.length : 0, filesDone: 0,
    failed: [], cachedHits: 0, quotaFailed: false, version: M ? M.version : null,
    startedAt: Date.now(), finishedAt: 0
  };
  window.ISM_PRELOAD = state;

  function release() {
    if (released) return;
    released = true;
    state.released = true;
    waiters.splice(0).forEach(function (fn) { try { fn(); } catch (e) {} });
  }
  // app.js calls this before it reveals the gate; the callback runs once the preload is over (or skipped).
  state.hold = function (fn) { if (released) fn(); else waiters.push(fn); };
  // true when every file is stored, so the old background preloader has nothing left to do
  state.complete = function () { return finished && !skipped && state.failed.length === 0 && state.mode !== 'none'; };

  if (!loader || !M || !M.files || !M.files.length || !window.fetch || !isHttp) {
    // file:// or an old browser: keep the original short boot loader.
    state.done = true;
    release();
    return;
  }
  state.active = true;
  document.documentElement.classList.add('ism-preloading');

  var files = M.files;
  var total = M.total;
  var cacheName = 'ism-assets-' + M.version;
  var cache = null;
  var useCache = false;
  var loadedDone = 0;                 // bytes of finished files
  var partial = {};                   // index → bytes received so far
  var shown = 0, target = 0;
  var CONCURRENCY = 6;
  var ATTEMPTS = 3;

  function fmtMB(b) { return (b / 1e6).toFixed(1); }
  if (mbEl) mbEl.textContent = '0.0 / ' + fmtMB(total) + ' MB';

  function progress() {
    var p = loadedDone;
    for (var k in partial) p += partial[k];
    target = Math.max(target, Math.min(1, p / total));
    state.loaded = Math.min(p, total);
  }

  // Smooth the bar so it glides rather than jumps.
  var lastShownPct = -1;
  function paint() {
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
    target = 1;
    if (!skipped) {
      if (statusEl) statusEl.textContent = 'The hall is open';
      loader.classList.add('is-loaded');
    }
    // let the bar visibly reach 100% before the gate is revealed
    var wait = skipped ? 0 : (reduced() ? 150 : 650);
    setTimeout(function () {
      if (bar) bar.style.transform = 'scaleX(1)';
      if (pctEl) pctEl.textContent = '100%';
      if (mbEl) mbEl.textContent = fmtMB(total) + ' / ' + fmtMB(total) + ' MB';
      release();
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

  // Download one file, streaming its bytes for progress. Returns the Response (body read) as a Blob.
  function download(url, idx, size) {
    var ctrl = window.AbortController ? new AbortController() : null;
    var opts = { cache: 'default', credentials: 'same-origin' };
    if (ctrl) opts.signal = ctrl.signal;
    var stall = 0;
    function arm() { clearTimeout(stall); stall = setTimeout(function () { try { ctrl && ctrl.abort(); } catch (e) {} }, 30000); }
    arm();
    return fetch(url, opts).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      if (!res.body || !res.body.getReader) {
        return res.blob().then(function (b) { clearTimeout(stall); partial[idx] = b.size; progress(); return { blob: b, res: res }; });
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
          partial[idx] = Math.min(got, size || got);
          progress();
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

  function loadOne(idx) {
    var f = files[idx], url = f[0], size = f[1];
    var abs = new URL(url, window.location.href).href;
    var check = (useCache && cache) ? cache.match(abs, { ignoreVary: true }).catch(function () { return null; }) : Promise.resolve(null);
    return check.then(function (hit) {
      if (hit) {
        state.cachedHits++;
        return true;
      }
      var attempt = 0;
      function tryOnce() {
        attempt++;
        return download(url, idx, size).then(function (r) {
          return store(abs, r.blob, r.res);
        }).catch(function () {
          if (attempt < ATTEMPTS) {
            partial[idx] = 0;
            return new Promise(function (ok) { setTimeout(ok, 600 * attempt); }).then(tryOnce);
          }
          state.failed.push(url);
          return false;
        });
      }
      return tryOnce();
    }).then(function () {
      delete partial[idx];
      loadedDone += size;
      state.filesDone++;
      progress();
    });
  }

  function runPool() {
    var next = 0, active = 0;
    return new Promise(function (resolve) {
      function launch() {
        while (active < CONCURRENCY && next < files.length) {
          (function (i) {
            active++;
            loadOne(i).then(function () { active--; if (next >= files.length && active === 0) resolve(); else launch(); },
              function () { active--; state.failed.push(files[i][0]); if (next >= files.length && active === 0) resolve(); else launch(); });
          })(next++);
        }
        if (next >= files.length && active === 0) resolve();
      }
      launch();
    });
  }

  function openCache() {
    if (!window.caches || !window.isSecureContext) { state.mode = 'http-cache'; return Promise.resolve(); }
    return timeout(caches.open(cacheName), 5000).then(function (c) {
      cache = c;
      useCache = true;
      state.mode = 'cache-storage';
      // Register the service worker that serves this cache (and drop caches from older versions).
      if (navigator.serviceWorker) {
        navigator.serviceWorker.register('sw.js?v=' + encodeURIComponent(M.version)).catch(function () {});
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

  openCache().then(runPool).then(function () { clearTimeout(ceiling); finish(); }, function () { clearTimeout(ceiling); finish(); });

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
