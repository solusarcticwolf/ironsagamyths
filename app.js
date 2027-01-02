/* =========================================================================
   IRON SAGA MYTHS — Round 4: "Trials of Olympus" (Greek edition)
   Realm Gate → Zeus (sky) → Athena (earth) → Poseidon (under the sea) → Medusa (the cave at the
   edge of the world) → the Crossroads (Hecate) → Styx → Cerberus → Hades → the thread web.
   Chapter-specific behaviour is keyed by chapter KEY (CI.styx, isCh(ci,'poseidon') …), never by a
   bare index, so reordering CHAPTERS can't silently move a feature onto the wrong scene.
   Classic script (no ES modules) — runs from file:// with zero server.
   ========================================================================= */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   * Environment
   * ------------------------------------------------------------------ */
  var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE_POINTER = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var HAS_GSAP = typeof window.gsap !== 'undefined';
  var HAS_ST = HAS_GSAP && typeof window.ScrollTrigger !== 'undefined';
  var HAS_LENIS = typeof window.Lenis === 'function';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var smooth = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  var easeInOut = function (t) { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var range = function (v, a, b) { return clamp((v - a) / (b - a), 0, 1); };
  var hexToRgb = function (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  var rand = function (a, b) { return a + Math.random() * (b - a); };

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  /* ------------------------------------------------------------------ *
   * Story data
   * ------------------------------------------------------------------ */
  // Chapter lengths (relative units). Each trial keeps the same scroll length it had before the
  // Wendigo chapter was added: the track grew (22000px → 24400px) instead of the chapters shrinking.
  //              gate  zeus   athe   pose   medu   wend   styx   cerb   hades web
  // The web (finale) chapter is only 0.05 now: it draws itself over time, not by scroll. .track in styles.css
  // is 22431px = 1.025 × (24400 / 1.115), so every earlier chapter keeps its scroll length in px.
  // The realm this page was booted into (realms-data.js + realm-boot.js). Greek's numbers below are the original ones, verbatim.
  var RLM = window.ISM_REALM || (window.ISM_REALMS && window.ISM_REALMS.greek);
  var IS_GREEK = RLM.id === 'greek';
  var SPANS = RLM.spans;
  var SPAN_SUM = SPANS.reduce(function (a, b) { return a + b; }, 0); // 1.025
  var BOUNDS = [0];
  SPANS.forEach(function (sp, i) { BOUNDS.push(i === SPANS.length - 1 ? 1 : BOUNDS[i] + sp / SPAN_SUM); });
  var NCH = SPANS.length;                // 10
  var WIPE = 0.03 / SPAN_SUM;            // progress span of each scene wipe (same ~650px as before)
  var FRAMES = 121;                     // chapter sequences: 121 shipped frames (every 2nd of the 240 in assets/seq240, plus the last frame), blended fractionally
  var GATE_FRAMES = 60;                 // the old gate sequence (assets/seq/realm-gate): fallback keyframes only
  var OLD_LAST = 59;                    // old 60-frame index units (HEAD_KF table, gate push-in)

  var CHAPTERS = RLM.chapters;
  // chapter key → index. Everything chapter-specific goes through this.
  var CI = {};
  CHAPTERS.forEach(function (ch, i) { CI[ch.key] = i; });
  var isCh = function (ci, key) { return ci === CI[key]; };
  var keyOf = function (ci) { return CHAPTERS[ci] ? CHAPTERS[ci].key : ''; };
  // structural roles: where the engine's fixed beats sit in this realm's journey (Greek: zeus … hades)
  var ROLE = RLM.roles;
  var CI_FIRST = CI[ROLE.first], CI_LAST = CI[ROLE.last], CI_FIN = CI[ROLE.finStart], CI_STICK = CI[ROLE.stickReset];
  var CI_FOGA = CI[ROLE.fogA], CI_FOGB = CI[ROLE.fogB], HUB = ROLE.hub;
  var LAST_SEQ = CI_LAST;               // last chapter with a frame sequence
  var PULL_END = BOUNDS[CI.web] + 0.045 / SPAN_SUM; // camera pull-back from the throne into the web

  var EPISODES = RLM.episodes;
  var EP_ORDER = RLM.epOrder;

  var HOUND = {
    honey: {
      label: 'Soothed', grade: '#f2a73b', gradeA: .42, ember: 'amber', intensity: 0.9, track: '#f2a73b',
      inscription: '“The Sibyl’s honey-cake, steeped in sleep.” Three throats swallow; three heads sink to the ash.',
      feature: 'cerberus'
    },
    chains: {
      label: 'Chained', grade: '#7f9bb8', gradeA: .4, ember: 'steel', intensity: 0.55, track: '#8fb0cf',
      inscription: '“As Heracles did, so do you.” Adamant links bite the hound’s three necks — Tartarus kneels to your grip.',
      feature: 'hades'
    },
    defiant: {
      label: 'Defied', grade: '#ff2a10', gradeA: .52, ember: 'crimson', intensity: 1.8, track: '#ff3b1f',
      inscription: '“No bribe. No bond.” You meet six burning eyes and do not look away. The gate itself trembles.',
      feature: 'zeus'
    }
  };
  var SEA = {
    calm: { label: 'Calmed', grade: '#9fb9cc', gradeA: .34, track: '#bcd6e6', inscription: '“Peace, earth-shaker.” The trident lowers; the drowned temples surface in silver moonlight.' },
    storm: { label: 'Raised', grade: '#1f8fa6', gradeA: .5, track: '#3fc4dd', inscription: '“Let it rise.” The sea stands up like a wall and swallows the last of the old shrines.' }
  };
  var AEGIS = {
    wisdom: { label: 'Wisdom', grade: '#a9bede', gradeA: .4, track: '#c2d4f2', inscription: '“Mētis before might.” The owl takes wing; the aegis rises and the lightning glances away.' },
    war: { label: 'War', grade: '#e0a040', gradeA: .48, track: '#f0b452', inscription: '“Then fight.” Her spear strikes stone — fire runs through the ruins, and the aegis burns gold.' }
  };
  var GAZE = {
    meet: { label: 'Gazed', grade: '#a39f92', gradeA: .46, track: '#d8d0bc', inscription: 'You look. Stone climbs your fingertips, your shoulders, the edges of the world — then, slowly, lets you go.' },
    avert: { label: 'Averted', grade: '#c07a2a', gradeA: .4, track: '#e0a050', inscription: 'You look away, as Perseus did. Her hiss follows you through the dark, but your eyes are still your own.' }
  };

  var BASE_GRADE_BY_KEY = RLM.baseGrade;
  var BASE_GRADE = CHAPTERS.map(function (ch) { return BASE_GRADE_BY_KEY[ch.key]; });

  var state = { zeus: null, sea: null, aegis: null, gaze: null, hecate: null, obol: false, hound: null };

  /* ------------------------------------------------------------------ *
   * DOM
   * ------------------------------------------------------------------ */
  var body = document.body;
  var stage = $('#stage');
  var sceneCanvas = $('#scene');
  var fxCanvas = $('#fx');
  var ctx = sceneCanvas.getContext('2d', { alpha: false });
  var fx = fxCanvas.getContext('2d');
  var buf = document.createElement('canvas');
  var bctx = buf.getContext('2d');
  var mbuf = document.createElement('canvas'); // curtain mask (built source-over, applied once)
  var mctx = mbuf.getContext('2d');
  var gradeEl = $('#grade');
  var fogEl = $('#fog');
  var flashEl = $('#flash');
  var tideEl = $('#tide');
  var petrifyEl = $('#petrify');
  var chEls = $$('#stage .ch');           // (a realm's parked, inactive sections live outside #stage)
  var railDots = $$('#stage .rail__dot');
  var hudNum = $('#hudNum'), hudName = $('#hudName'), hudDepth = $('#hudDepth');
  var progressBar = $('#progressBar');
  var skipBtn = $('#skipBtn');
  var dropEl = $('#dropTarget');
  var wordmark = $('#wordmark');
  var portalBtns = $$('.portal');

  /* ------------------------------------------------------------------ *
   * Text preparation: wordmark letters + word-by-word captions
   * ------------------------------------------------------------------ */
  (function buildWordmark() {
    var words = ['IRON', 'SAGA', 'MYTHS'];
    var i = 0, html = '';
    words.forEach(function (w, wi) {
      html += '<span class="word" aria-hidden="true">';
      for (var c = 0; c < w.length; c++) { html += '<span class="l" style="--i:' + (i++) + '">' + w[c] + '</span>'; }
      html += '</span>';
      if (wi < words.length - 1) html += '<span class="sp" aria-hidden="true"> </span>';
    });
    wordmark.innerHTML = html;
  })();

  var captionSets = chEls.map(function (ch) {
    var el = $('[data-words]', ch);
    if (!el) return [];
    var words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map(function (w) { return '<span class="w" aria-hidden="true">' + w + '</span>'; }).join(' ');
    return $$('.w', el);
  });

  /* ------------------------------------------------------------------ *
   * Frame sequence loader (priority queue, progressive)
   * ------------------------------------------------------------------ */
  var SEQS = {};
  CHAPTERS.forEach(function (ch) {
    if (ch.seq) { var n = ch.seq === 'realm-gate' ? GATE_FRAMES : FRAMES; SEQS[ch.seq] = { n: n, imgs: new Array(n), ok: new Array(n), req: new Array(n), bm: new Array(n) }; }
  });
  var pad3 = function (n) { return ('00' + n).slice(-3); };
  // shipped set keeps original numbering: index 0..119 -> frame_001, frame_003 … frame_239; index 120 -> frame_240 (true last frame)
  var framePath = function (name, i) {
    if (name === 'realm-gate') return 'assets/seq/' + name + '/frame_' + pad3(i + 1) + '.webp';
    return 'assets/seq240/' + name + '/frame_' + pad3(i >= FRAMES - 1 ? 240 : 2 * i + 1) + '.webp';
  };

  var queue = [];
  var imgLoadWindow = null;   // frames worth loading around the current position and jump destination
  var inflight = 0;
  var MAX_INFLIGHT = 6;
  var needsRender = true;

  function requestFrame(name, i, onDone) {
    var s = SEQS[name];
    if (s.req[i]) { if (onDone) { if (s.ok[i] || s.req[i].failed) onDone(); else s.req[i].cbs.push(onDone); } return; }
    var img = new Image();
    img.decoding = 'async';
    var rec = { cbs: onDone ? [onDone] : [] };
    s.req[i] = rec;
    s.imgs[i] = img;
    inflight++;
    img.onload = function () {
      s.ok[i] = true; inflight--;
      needsRender = true;
      rec.cbs.forEach(function (f) { f(); });
      pump();
      kickDecode();
    };
    img.onerror = function () { inflight--; rec.failed = true; rec.cbs.forEach(function (f) { f(); }); pump(); };
    img.src = framePath(name, i);
  }
  function pump() {
    while (inflight < MAX_INFLIGHT && queue.length) {
      var job = queue.shift();
      // skip chapter prefetch jobs that the scroll has already left behind
      if (booted && imgLoadWindow && job[0] !== 'realm-gate' && !imgLoadWindow['f|' + job[0] + '|' + job[1]]) continue;
      if (!SEQS[job[0]].req[job[1]]) requestFrame(job[0], job[1]);
    }
  }
  // loads a window of frames (not the whole chapter: 240 <img>s × 8 chapters would sit in memory);
  // planDecode() then keeps the frames around the scroll position coming
  var LOAD_AHEAD = 24, LOAD_BEHIND = 6;   // compressed frames are already stored in the browser cache after the initial load
  function enqueueChapter(ci, centerFrame, front) {
    var ch = CHAPTERS[ci];
    if (!ch || !ch.seq || ch.seq === 'realm-gate') return;   // the gate is a video now (frame 0 loads at boot)
    var jobs = [];
    var n = SEQS[ch.seq].n;
    var c = clamp(centerFrame || 0, 0, n - 1);
    for (var d = 0; d <= LOAD_AHEAD; d++) {
      var a = c + d, b = c - d;
      if (a < n) jobs.push([ch.seq, a]);
      if (d && d <= LOAD_BEHIND && b >= 0) jobs.push([ch.seq, b]);
    }
    jobs = jobs.filter(function (j) { return !SEQS[j[0]].req[j[1]]; });
    // drop duplicates of these jobs further back in the queue
    if (front) {
      var key = {}; jobs.forEach(function (j) { key[j[0] + '|' + j[1]] = 1; });
      queue = queue.filter(function (j) { return !key[j[0] + '|' + j[1]]; });
    }
    queue = front ? jobs.concat(queue) : queue.concat(jobs);
  }
  function enqueueFirst(ci) {
    var ch = CHAPTERS[ci];
    if (ch && ch.seq && !SEQS[ch.seq].req[0]) queue.push([ch.seq, 0]);
  }
  // nearest *decoded* frame (ImageBitmap) — the renderer never draws an <img> sequence frame
  function validBm(bm) { return !!(bm && bm.width > 1 && bm.height > 1); }
  function nearestBmIdx(name, i) {
    var s = SEQS[name];
    if (!s) return -1;
    if (validBm(s.bm[i])) return i;
    for (var d = 1; d < s.n; d++) {
      if (i - d >= 0 && validBm(s.bm[i - d])) return i - d;
      if (i + d < s.n && validBm(s.bm[i + d])) return i + d;
    }
    return -1;
  }
  function nearestFrame(name, i) { var j = nearestBmIdx(name, i); return j < 0 ? null : SEQS[name].bm[j]; }
  var imgW = function (img) { return img.naturalWidth || img.width; };
  var imgH = function (img) { return img.naturalHeight || img.height; };

  // Stills (lazy): fallbacks for any chapter, portraits for the web, backdrop for the finale
  var STILLS = {};
  function still(key, cb) {
    var rec = STILLS[key];
    if (rec) {
      if (cb) { if (rec.done) cb(rec.img); else rec.cbs.push(cb); }
      return rec.img.complete && rec.img.naturalWidth ? rec.img : null;
    }
    var img = new Image();
    img.decoding = 'async';
    rec = STILLS[key] = { img: img, done: false, cbs: cb ? [cb] : [] };
    img.onload = function () { rec.done = true; needsRender = true; rec.cbs.forEach(function (f) { f(img); }); kickDecode(); };
    img.onerror = function () { rec.done = true; rec.cbs.forEach(function (f) { f(null); }); };
    img.src = key.indexOf('/') >= 0 ? key : 'assets/desktop/scene-' + key + '.webp';
    return null;
  }
  var FATES_BG = RLM.finaleBg || 'assets/desktop/weavers-fates-bg.webp';
  var finaleRequested = false;
  function loadFinaleAssets() {
    if (finaleRequested) return;
    finaleRequested = true;
    still(FATES_BG);
    WEB_NODES.forEach(function (n) { loadMedallion(n); });
  }

  // decoded still (ImageBitmap) if ready; null otherwise (and it gets queued by planDecode)
  function stillBm(key) { var r = STILLS[key]; return r && r.bm || null; }
  // a fallback still was needed but isn't decoded yet: decode it next (never draw the raw <img>)
  function wantStill(key) {
    var k = 's|' + key;
    still(key);
    if (!decKeep[k]) { decKeep[k] = 1; decWant.unshift(k); }
    kickDecode();
  }

  /* ------------------------------------------------------------------ *
   * Decoded-bitmap cache.
   * Chrome decodes an <img> lazily *at draw time* (18-28 ms per 1920x1080 WebP, inside the frame) and
   * may evict it again, so scrubbing through a sequence stalls on every new frame. Here every frame is
   * decoded ahead of need with createImageBitmap — one decode per task, rate-limited while the page is
   * moving — kept for a window around the current frame (plus the gate's 45 ambience frames while the
   * gate can be seen), and closed when it falls out of the window. Renderers draw bitmaps only.
   * (On file:// we can't fetch bytes, so createImageBitmap(<img>) is the only decode path, and it runs
   * on the main thread: scheduling it between frames is what keeps it off the critical path.)
   * ------------------------------------------------------------------ */
  // Memory cap: 1600x900 ≈ 5.8 MB per decoded bitmap. The old 60/72-frame windows held ~80-92 bitmaps (~0.5 GB) and
  // crashed tabs (phones / Safari). Now: decode window 16 ahead + 4 behind, keep window 20 ahead + 6 behind
  // => <= 27 frame bitmaps + 2 stills + 1 gate anchor ≈ 30 live bitmaps (~170 MB) in steady state, also on a direction flip.
  var DEC_AHEAD = 10, DEC_BEHIND = 3;    // decode window (frames, along the journey, in scroll direction)
  var KEEP_AHEAD = 12, KEEP_BEHIND = 4;  // keep window (hysteresis)
  var JUMP_AHEAD = 8, JUMP_BEHIND = 2;  // window decoded around a chapter-jump destination
  var IMG_AHEAD = 16, IMG_BEHIND = 6;   // was 130/50: loaded <img>s keep ~5.8 MB of decoded pixels each in Chrome's image cache  // loaded <img> elements outside this window (and not decoded) are released
  var decWant = [], decKeep = {}, decPending = {}, decLive = {};
  var decTimer = 0, lastDecT = 0, lastMoveT = 0, decSig = '', decDir = 1, decTargetP = null, finStick = false, settledStick = false;
  var GATE_ANCHORS = [0];          // the only old gate frame kept decoded: the fallback when the video can't play
  var decCount = 0, decMs = 0;
  function jobSrc(key) {
    var a = key.split('|');
    if (a[0] === 'f') { var s = SEQS[a[1]], i = +a[2]; return s.ok[i] ? s.imgs[i] : null; }
    var r = STILLS[a[1]];
    if (!r) { still(a[1]); return null; }
    return r.done && r.img.naturalWidth ? r.img : null;
  }
  function jobHas(key) {
    var a = key.split('|');
    if (a[0] === 'f') return !!SEQS[a[1]].bm[+a[2]];
    return !!(STILLS[a[1]] && STILLS[a[1]].bm);
  }
  function jobStore(key, bm) {
    var a = key.split('|');
    if (a[0] === 'f') {
      SEQS[a[1]].bm[+a[2]] = bm;
    } else STILLS[a[1]].bm = bm;
    decLive[key] = 1;
    needsRender = true;
  }
  // Release the image pixels without removing src: removing it makes Chrome create broken-image
  // fallback DOM, and those discarded image elements accumulated on every scroll pass.
  var lastGood = {};  // last decoded frame actually drawn by each nearby chapter
  var EMPTY_IMG = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
  function releaseImg(sq, fi) {
    var im = sq.imgs[fi];
    if (im) { im.onload = im.onerror = null; im.src = EMPTY_IMG; }
    sq.imgs[fi] = undefined; sq.ok[fi] = false; sq.req[fi] = undefined;
  }
  // frames that finish loading after the scroll has moved on (planDecode only runs when the position
  // changes) would otherwise stay decoded until the next move: sweep them out while idle too
  setInterval(function () { if (booted) planDecode(smoothP === null ? getProgress() : smoothP, true); }, 700);

  function jobDrop(key) {
    var a = key.split('|'), bm;
    if (a[0] === 'f') {
      var sq = SEQS[a[1]], fi = +a[2];
      bm = sq.bm[fi]; sq.bm[fi] = undefined;
      if (a[1] !== 'realm-gate' && sq.ok[fi]) releaseImg(sq, fi); // release the <img> too; it reloads from cache if needed again
    }
    else { bm = STILLS[a[1]] && STILLS[a[1]].bm; if (bm) STILLS[a[1]].bm = null; }
    if (bm && bm.close) bm.close();
    delete decLive[key];
  }
  // journey frame index g (0..LAST_SEQ*FRAMES-1) → key; chapters 1..LAST_SEQ (zeus … hades) laid end to end
  function gKey(g) { var ci = 1 + Math.floor(g / FRAMES); return 'f|' + CHAPTERS[ci].seq + '|' + (g % FRAMES); }
  var G_MAX = LAST_SEQ * FRAMES - 1;
  function journeyG(p) {
    var ci = chapterAt(p);
    if (ci <= 0) return 0;
    if (ci > LAST_SEQ) return G_MAX;
    return (ci - 1) * FRAMES + chapterFrame(ci, p) * (FRAMES - 1);
  }
  function windowKeys(G, dir, ahead, behind, out, set) {
    var g0 = Math.round(G);
    for (var d = 0; d <= Math.max(ahead, behind); d++) {
      var a = g0 + d * dir, b = g0 - d * dir;
      if (d <= ahead && a >= 0 && a <= G_MAX) { var ka = gKey(a); if (!set[ka]) { set[ka] = 1; out.push(ka); } }
      if (d && d <= behind && b >= 0 && b <= G_MAX) { var kb = gKey(b); if (!set[kb]) { set[kb] = 1; out.push(kb); } }
    }
  }
  function isGateKey(k) { return k.indexOf('f|realm-gate|') === 0 || k === 's|realm-gate'; }
  function journeyOn() { return journeyWarm || !!window.ISM_DIRECT; }
  function planDecode(p, force) {
    var target = getProgress();
    if (Math.abs(target - p) > 0.0004) decDir = target > p ? 1 : -1;
    if (decTargetP !== null && Math.abs(p - decTargetP) < 0.004) decTargetP = null;
    var ci = chapterAt(p);
    var G = journeyG(p);
    var zeusL = range(p, BOUNDS[CI_FIRST], BOUNDS[CI_FIRST + 1]);
    var gateOn = gate.locked || gate.entering || gate.pendingLock || p < BOUNDS[1] + WIPE ||
      (ci === CI_FIRST && decDir < 0 && zeusL < 0.5) || (decTargetP !== null && decTargetP < BOUNDS[1]);
    // Hysteresis (crash fix): these flags used to flip back and forth on a slow scroll around the
    // Hades → finale boundary, closing and re-decoding the 2560px stills and the last Hades frames each time.
    var fin = ci >= CI_FIN || (decTargetP !== null && decTargetP > BOUNDS[CI_FIN]);
    if (fin) finStick = true; else if (ci < CI_STICK) finStick = false;
    fin = fin || finStick;
    if (ci === CI.web && p >= PULL_END - 0.00001 && decDir > 0) settledStick = true;
    else if (ci !== CI.web || p < PULL_END - 0.004) settledStick = false;
    var settledFinale = settledStick;
    // The wipe begins half a wipe before the chapter boundary and ends half a wipe after it.
    // Both scenes are visible throughout, at their own frame positions, so decode both independently.
    var overlap = [], overlapNow = [];
    function overlapAdd(c, i, priority) {
      if (c < 1 || c > LAST_SEQ) return;
      var name = CHAPTERS[c].seq;
      i = clamp(i, 0, FRAMES - 1);
      var k = 'f|' + name + '|' + i;
      if (overlap.indexOf(k) < 0) overlap.push(k);
      if (priority && overlapNow.indexOf(k) < 0) overlapNow.push(k);
    }
    if (!settledFinale) {
      for (var bc = 1; bc < CI.web; bc++) {
        var dist = p - BOUNDS[bc];
        if (dist < -WIPE * 1.65 || dist > WIPE * .85) continue;
        var activeWipe = dist >= -WIPE / 2 && dist < WIPE / 2;
        var aheadDist = dist < 0;
        if (aheadDist) {
          // Preload the incoming scene well before its wipe starts.
          overlapAdd(bc, 0, activeWipe);
          overlapAdd(bc, 1, false);
        }
        if (activeWipe) {
          var inc = Math.floor(chapterFrame(bc, p) * (FRAMES - 1));
          for (var oi = 0; oi <= 3; oi++) overlapAdd(bc, inc + oi * decDir, oi === 0);
          if (bc > 1) {
            var out = Math.floor(chapterFrame(bc - 1, p) * (FRAMES - 1));
            for (var oo = 0; oo <= 3; oo++) overlapAdd(bc - 1, out + oo * decDir, oo === 0);
          }
        }
        if (!aheadDist && bc > 1 && (decDir < 0 || activeWipe)) {
          var back = Math.floor(chapterFrame(bc - 1, BOUNDS[bc] + WIPE / 2) * (FRAMES - 1));
          overlapAdd(bc - 1, back, false);
          overlapAdd(bc - 1, back - 1, false);
        }
      }
    }
    var sig = Math.round(G) + ':' + decDir + ':' + gateOn + ':' + fin + ':' + settledFinale + ':' + (decTargetP === null ? '' : decTargetP.toFixed(3)) + ':' + overlap.join(',');
    if (sig === decSig && !force) return;
    decSig = sig;
    var want = [], wset = {}, keep = {};
    var near = [], nset = {};
    if (settledFinale) {
      // Keep only the last backdrop frame as a fallback for scrolling back.
      var lastF = gKey(G_MAX); nset[lastF] = 1; near.push(lastF);
    } else windowKeys(G, decDir, DEC_AHEAD, DEC_BEHIND, near, nset);
    // first a few frames right here, then the jump destination, then the rest of the window
    var head = gateOn ? (ci === 0 ? 24 : DEC_AHEAD) : 12;
    near.slice(0, head).forEach(function (k) { if (!wset[k]) { wset[k] = 1; want.push(k); } });
    if (decTargetP !== null) {
      var tw = [], ts = {};
      windowKeys(journeyG(decTargetP), 1, JUMP_AHEAD, JUMP_BEHIND, tw, ts);
      tw.forEach(function (k) { if (!wset[k]) { wset[k] = 1; want.push(k); } });
    }
    // Overlapping scenes get priority over look-ahead frames the viewer won't see yet.
    var extra = overlap.filter(function (k) { return !wset[k]; });
    extra.forEach(function (k) { wset[k] = 1; });
    var currentKey = (ci >= 1 && ci <= LAST_SEQ) ? gKey(Math.min(G_MAX, Math.round(G))) : null;
    var insertAt = 0;
    if (currentKey && want.indexOf(currentKey) >= 0) insertAt = Math.min(2, want.length);
    if (decTargetP !== null && Math.abs(decTargetP - p) > .004) insertAt = want.length;
    want.splice.apply(want, [insertAt, 0].concat(extra));
    if (overlapNow.length && decTargetP === null) {
      var front = overlapNow.slice();
      want = front.concat(want.filter(function (k) { return front.indexOf(k) < 0; }));
    }
    if (ci > 0) near.slice(head).forEach(function (k) { if (!wset[k]) { wset[k] = 1; want.push(k); } });
    if (fin) (ci >= CI_LAST || (decTargetP !== null && decTargetP >= BOUNDS[CI_LAST]) ? ['s|' + FATES_BG, 's|' + HUB] : ['s|' + FATES_BG]).forEach(function (k) { if (!wset[k]) { wset[k] = 1; want.push(k); } });
    // a few gate keyframes stay decoded for good, so returning to the gate never falls back to a lazily-decoded <img>
    GATE_ANCHORS.forEach(function (i) { var k = 'f|realm-gate|' + i; if (!wset[k]) { wset[k] = 1; want.push(k); } });
    // until a realm has been chosen (warmJourney) the gate loads nothing of any journey: only its own anchor frame
    var jOn = journeyOn();
    if (!jOn) want = want.filter(isGateKey);
    want.forEach(function (k) { keep[k] = 1; });
    var kw = [], ks = {};
    windowKeys(G, decDir, KEEP_AHEAD, KEEP_BEHIND, kw, ks);
    if (!jOn) { kw = kw.filter(isGateKey); ks = {}; }
    if (settledFinale && decTargetP === null) { kw = [gKey(G_MAX)]; ks = {}; ks[kw[0]] = 1; }
    kw.forEach(function (k) { keep[k] = 1; });
    // Retain only the last good bitmap of each visible or adjacent chapter. No extra canvas allocations.
    Object.keys(lastGood).forEach(function (name) {
      var idx = -1;
      for (var z = 1; z <= LAST_SEQ; z++) if (CHAPTERS[z].seq === name) idx = z;
      if (!settledFinale && idx > 0 && Math.abs(idx - ci) <= 1 && jobHas(lastGood[name])) keep[lastGood[name]] = 1;
      else delete lastGood[name];
    });
    decWant = want; decKeep = keep;
    Object.keys(decLive).forEach(function (k) { if (!keep[k]) jobDrop(k); });
    // release loaded-but-undecoded <img>s that are far from where we are (bounded <img> memory)
    var iw = [], isx = {};
    windowKeys(G, decDir, IMG_AHEAD, IMG_BEHIND, iw, isx);
    if (decTargetP !== null) windowKeys(journeyG(decTargetP), 1, 16, 4, iw, isx);
    if (!jOn) iw = iw.filter(isGateKey);
    imgLoadWindow = {};
    iw.forEach(function (k) { imgLoadWindow[k] = 1; });
    want.forEach(function (k) { imgLoadWindow[k] = 1; });
    for (var ci2 = 1; ci2 <= LAST_SEQ; ci2++) {
      var sq = SEQS[CHAPTERS[ci2].seq], nm = CHAPTERS[ci2].seq;
      for (var fi = 0; fi < sq.n; fi++) {
        if (sq.ok[fi] && !sq.bm[fi] && !decPending['f|' + nm + '|' + fi] && !isx['f|' + nm + '|' + fi] && !keep['f|' + nm + '|' + fi]) {
          releaseImg(sq, fi);
        }
      }
    }
    // make sure the wanted frames are actually loading, in this order
    var jobs = [];
    want.forEach(function (k) { var a = k.split('|'); if (a[0] === 'f' && !SEQS[a[1]].req[+a[2]]) jobs.push([a[1], +a[2]]); });
    if (jobs.length) {
      var key = {}; jobs.forEach(function (j) { key[j[0] + j[1]] = 1; });
      queue = jobs.concat(queue.filter(function (j) { return !key[j[0] + j[1]]; }));
      pump();
    }
    kickDecode();
  }
  function kickDecode() { if (!decTimer && decWant.length) decTimer = setTimeout(decodeStep, 0); }
  function decodeStep() {
    decTimer = 0;
    var now = performance.now();
    // while the page is moving, at most one decode every ~22 ms (≈ every 2-3 frames at 120 Hz);
    // when still, back to back (each in its own task, so frames keep being produced in between)
    var gap = now - lastMoveT < 180 ? 14 : 0;
    if (now - lastDecT < gap) { decTimer = setTimeout(decodeStep, gap - (now - lastDecT)); return; }
    for (var n = 0; n < decWant.length; n++) {
      var key = decWant[n];
      if (decPending[key] || jobHas(key)) continue;
      var img = jobSrc(key);
      if (!img) continue;
      decPending[key] = 1;
      lastDecT = now;
      decCount++;
      (function (key, source, sourceURL) {
        var t0 = performance.now();
        createImageBitmap(source).then(function (bm) {
          delete decPending[key];
          decMs = decMs * 0.9 + (performance.now() - t0) * 0.1;
          if (decKeep[key] && !jobHas(key) && validBm(bm) && sourceURL !== EMPTY_IMG && source.src === sourceURL) jobStore(key, bm); else bm.close();
          kickDecode();
        }, function () { delete decPending[key]; });
      })(key, img, img.src);
      // more to do: next decode in a later task
      decTimer = setTimeout(decodeStep, gap);
      return;
    }
  }

  /* ------------------------------------------------------------------ *
   * Loader: the gate first (still + first frame), then Zeus
   * ------------------------------------------------------------------ */
  var loaderEl = $('#loader'), loaderBar = $('#loaderBar'), loaderPct = $('#loaderPct');
  // The gate needs only itself: its still, its first frame and the loop video's first frame. Only when the visitor is taken
  // straight into a realm (fresh pick / deep link) do that realm's first frame and boot still count as well.
  var ENTER_NOW = !!window.ISM_DIRECT;
  var bootTotal = ENTER_NOW ? 5 : 3, bootDone = 0, booted = false;
  function bootTick() {
    bootDone++;
    var p = Math.min(1, bootDone / bootTotal);
    // while the full-preload loading screen runs, it owns the bar and the percentage
    if (!(window.ISM_PRELOAD && window.ISM_PRELOAD.active)) {
      loaderBar.style.transform = 'scaleX(' + p + ')';
      loaderPct.textContent = Math.round(p * 100) + '%';
    }
    if (bootDone >= bootTotal) finishBoot();
  }
  function finishBoot() {
    if (booted) return;
    booted = true;
    needsRender = true;
    var reveal = function () {
      setTimeout(function () {
        loaderEl.classList.add('is-done');
        body.classList.add('is-ready');
      }, 250);
    };
    // hold the loading screen until every asset has been downloaded (or the visitor skips)
    if (window.ISM_PRELOAD && window.ISM_PRELOAD.active) window.ISM_PRELOAD.hold(reveal); else reveal();
    // progressive: the gate's ambience first; a realm's journey only loads once a realm was chosen (warmJourney)
    if (ENTER_NOW) warmJourney();
    pump();
  }
  // the chosen realm's first chapter: its files are already in the cache (ISM_PRELOAD), so these are cache reads
  var journeyWarm = false;
  function warmJourney() {
    if (journeyWarm) return;
    journeyWarm = true;
    decSig = '';
    requestFrame(ROLE.first, 0);
    still(RLM.bootStill || 'portal-greek');
    enqueueChapter(1, 0, true);
    enqueueFirst(2);
    loadThumbs(1);
    pump();
    try { planDecode(getProgress(), true); } catch (e) {}
  }
  still('realm-gate', bootTick);
  requestFrame('realm-gate', 0, bootTick);
  if (ENTER_NOW) {
    requestFrame(ROLE.first, 0, bootTick);
    still(RLM.bootStill || 'portal-greek', bootTick);
  }
  pump();
  setTimeout(finishBoot, 6000); // never hold the visitor hostage

  /* ------------------------------------------------------------------ *
   * Canvas sizing
   * ------------------------------------------------------------------ */
  var VW = 0, VH = 0, DPR = 1, FXDPR = 1;
  var gateCompact = false;
  function resize() {
    VW = window.innerWidth; VH = window.innerHeight;
    // backing-store caps: frame canvases <= 2560x1440 device px, effects <= 1920x1080 (never below 1x on normal screens)
    var area = Math.max(1, VW * VH);
    DPR = Math.max(Math.min(1, Math.sqrt(3686400 / area)), Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3686400 / area)));
    FXDPR = Math.max(Math.min(1, Math.sqrt(2073600 / area)), Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(2073600 / area)));
    sceneCanvas.width = buf.width = Math.round(VW * DPR);
    sceneCanvas.height = buf.height = Math.round(VH * DPR);
    mbuf.width = Math.max(1, Math.round(VW / 2)); mbuf.height = Math.max(1, Math.round(VH / 2));
    fxCanvas.width = Math.round(VW * FXDPR);
    fxCanvas.height = Math.round(VH * FXDPR);
    ctx.imageSmoothingQuality = bctx.imageSmoothingQuality = 'high';
    // gate: if the four arches can't all fit across the screen, switch to the compact (pan + grid) layout
    var s = Math.max(VW / 1920, VH / 1080);
    gateCompact = 1920 * s * 0.86 > VW;
    body.classList.toggle('gate-compact', gateCompact);
    if (gateCompact) portalBtns.forEach(function (b) { b.style.transform = ''; b.style.width = ''; b.style.height = ''; b._k = ''; });
    resizeWeb();
    needsRender = true;
    lastP = -1;
  }

  /* ------------------------------------------------------------------ *
   * Scene rendering
   * ------------------------------------------------------------------ */
  var styxXform = null; // CSS-px transform of the styx frame (for drop target placement)

  function drawCover(c, img, W, H, scale, focalX, focalY, offX, offY) {
    var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    if (!iw || !ih) return null;
    var s = Math.max(W / iw, H / ih) * scale;
    var dw = iw * s, dh = ih * s;
    var x = (W - dw) * focalX + (offX || 0);
    var y = (H - dh) * focalY + (offY || 0);
    // Crash fix: a 'high' quality DOWNscale makes Chromium's GPU image-decode cache build a new scaled copy
    // (mip level) of the bitmap. That DecodeImage/UploadImage path is where Opera's renderer crashed.
    // Downscales use plain bilinear (no mips); upscales keep 'high'.
    var q = s < 1 ? 'low' : 'high';
    if (c.imageSmoothingQuality !== q) c.imageSmoothingQuality = q;
    c.drawImage(img, x, y, dw, dh);
    return { x: x, y: y, s: s, dw: dw, dh: dh };
  }

  /* ---------- dynamic character framing (focal.js + focal-points.js) ----------
     On portrait viewports the subject box (auto-detected at build time, or the realm's chapter.focus override) decides the crop;
     landscape keeps the legacy cover + focal. scenePlan is the ONE place the crop is computed for the scene: drawChapter, the
     Styx drop target, the Hades pull-back, and (via landing()) openings.js / realm-boot.js all go through ISM_FOCAL.plan. */
  var FOC = window.ISM_FOCAL || null;
  var focComp = FOC ? FOC.composer() : null;
  function chFocus(ch) { return (RLM.focus && RLM.focus[ch.seq]) || ch.focus || null; }
  function chBox(ch, t) { return FOC ? FOC.frameBox(ch.seq, t, ch.still ? 'assets/desktop/scene-' + ch.still + '.webp' : null, chFocus(ch)) : null; }
  function scenePlan(ci, t, iw, ih, W, H, scale, ox, oy) {
    var ch = CHAPTERS[ci], foc = chFocus(ch);
    var o = { scale: scale || 1, focal: ch.focal, ox: ox || 0, oy: oy || 0, off: !!(foc && foc.off) };
    if (foc && foc.band) o.band = foc.band;
    if (foc && foc.pad != null) o.pad = foc.pad;
    return FOC ? FOC.plan(chBox(ch, t), iw, ih, W, H, o) : legacyPlan(iw, ih, W, H, o);
  }
  function legacyPlan(iw, ih, W, H, o) {
    var sc = Math.max(W / iw, H / ih) * o.scale, dw = iw * sc, dh = ih * sc, x = (W - dw) * o.focal + o.ox, y = (H - dh) * 0.5 + o.oy;
    return { fit: false, x: x, y: y, s: sc, dw: dw, dh: dh, bg: { x: x, y: y, s: sc, dw: dw, dh: dh } };
  }
  // draws frame A (+ frame B blended at fa) with the plan; returns the transform the sharp subject layer uses
  function drawPlanned(c, A, B, fa, P, W, H) {
    if (focComp) focComp.draw(c, A, B, fa, P, W, H);
    else { c.imageSmoothingQuality = P.s < 1 ? 'low' : 'high'; c.drawImage(A, P.x, P.y, P.dw, P.dh); if (B && fa > 0.002) { var ga = c.globalAlpha; c.globalAlpha = ga * fa; c.drawImage(B, P.x, P.y, P.dw, P.dh); c.globalAlpha = ga; } }
    return { x: P.x, y: P.y, s: P.s, dw: P.dw, dh: P.dh };
  }

  // Each chapter's sequence spans its FULL scroll range, including both transitions:
  // it starts moving as the incoming wipe begins to reveal it (BOUNDS[ci] - WIPE/2) and
  // reaches its last frame only when the outgoing wipe has completed (BOUNDS[ci+1] + WIPE/2),
  // so there is no still "dead zone" before a hand-off. Hades runs on through the pull-back.
  function chapterFrame(ci, p) {
    if (ci <= 0 || ci > LAST_SEQ) return 0;
    var start = BOUNDS[ci] - WIPE / 2;
    var end = ci === CI_LAST ? PULL_END : BOUNDS[ci + 1] + WIPE / 2;
    return range(p, start, end);
  }
  function chapterAt(p) { var ci = 0; for (var i = 1; i < NCH; i++) if (p >= BOUNDS[i]) ci = i; return ci; }

  /* ---------- the Realm Gate ---------- */
  var PORTALS = [
    { realm: 'greek', u: 0.148, rgb: [255, 214, 140], name: 'The Greek Realm' },
    { realm: 'norse', u: 0.385, rgb: [110, 240, 180], name: 'The Norse Realm' },
    { realm: 'egyptian', u: 0.615, rgb: [255, 180, 90], name: 'The Egyptian Realm' },
    { realm: 'japanese', u: 0.853, rgb: [255, 90, 70], name: 'The Japanese Realm' }
  ];
  var ARCH = { hw: 0.057, top: 0.125, bottom: 0.69, outerHw: 0.08, outerTop: 0.09, outerBottom: 0.72 };
  PORTALS.forEach(function (pt) { pt.hover = 0; pt.seal = 0; });
  var gate = {
    locked: true, entering: false, pendingLock: false,
    fly: 0, flyStart: 0, flyDur: 1500, flying: false,
    u: 0.5, focus: -1, hover: -1, xf: null, entryPt: null
  };
  // the portal this page's realm flies through (Greek: 0 — exactly as before)
  var FLY = 0;
  PORTALS.forEach(function (pt, i) { if (pt.realm === RLM.id) FLY = i; });

  // The gate ambience is a real video loop (24 fps, 12 s: the original clip forward 0-6 s, then reversed
  // 6-12 s, so it loops seamlessly). The current video frame is drawn onto the scene canvas with the same
  // cover fit / compact pan / fly-through / hover clip as the old frame cross-fade. If it can't play
  // (autoplay blocked, error, not decoded yet, reduced motion) the old still / first frame is drawn instead.
  var GATE_VIDEO = 'assets/video/realm-gate-loop-desktop.mp4';
  var GATE_PUSH = 0.175;                                  // total push-in of the clip (≈1.175×)
  var gv = { el: null, failed: false, blocked: false, booted: false, playReq: false };
  function gvBoot() { if (!gv.booted) { gv.booted = true; bootTick(); } }
  function gvPlay() {
    var v = gv.el;
    if (!v || gv.failed || gv.playReq) return;
    gv.playReq = true;
    var pr;
    try { pr = v.play(); } catch (e) { pr = null; }
    if (pr && pr.then) pr.then(function () { gv.playReq = false; gv.blocked = false; needsRender = true; }, function () { gv.playReq = false; gv.blocked = true; });
    else { gv.playReq = false; }
  }
  function gvInit() {
    if (RM) { gvBoot(); return; }               // reduced motion: the still, as before
    var v = document.createElement('video');
    gv.el = v;
    v.muted = true; v.defaultMuted = true; v.loop = true; v.autoplay = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
    v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1';
    v.addEventListener('loadeddata', function () { v.playbackRate = 1; gvBoot(); needsRender = true; });
    v.addEventListener('canplay', function () { gvBoot(); });
    v.addEventListener('error', function () { gv.failed = true; gvBoot(); needsRender = true; });
    v.addEventListener('stalled', function () { needsRender = true; });
    v.src = GATE_VIDEO;
    v.playbackRate = 1;
    document.body.appendChild(v);
    // autoplay refused (rare for a muted video): try again on the first gesture
    var retry = function () { if (gv.blocked && !gv.failed) gvPlay(); };
    ['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(function (ev) { window.addEventListener(ev, retry, { passive: true }); });
    gvPlay();
  }
  // can the gate be seen at progress p? (it is the outgoing layer until Zeus's wipe has completed)
  function gateVisible(p) { return p < BOUNDS[1] + WIPE / 2 + 0.0005; }
  // video ready to draw right now?
  function gvUsable() { var v = gv.el; return !!(v && !RM && !gv.failed && !gv.blocked && v.readyState >= 2 && v.videoWidth > 0); }
  // 0..1 push-in progress of the clip at time t: forward 0-6 s ↔ old frames 0→59, reversed 6-12 s ↔ back
  function gateProg(t) {
    var d = gv.el && gv.el.duration > 0 && isFinite(gv.el.duration) ? gv.el.duration : 12, h = d / 2;
    t = ((t % d) + d) % d;
    return clamp(t < h ? t / h : (d - t) / h, 0, 1);
  }
  function gvSync(p) { // play only while the gate can be seen
    var v = gv.el;
    if (!v || gv.failed) return;
    var want = gateVisible(p) && !document.hidden;
    if (want && v.paused) gvPlay();
    else if (!want && !v.paused) v.pause();
    if (want && v.playbackRate !== 1) v.playbackRate = 1;
  }
  // let the loading screen fetch the gate loop first; afterwards it plays straight from the cache
  if (window.ISM_PRELOAD && window.ISM_PRELOAD.active) window.ISM_PRELOAD.hold(gvInit); else gvInit();
  // image fraction (u,v) in the original still → device px on the current gate frame
  function gatePt(xf, u, v) {
    var uu = 0.5 + (u - 0.5) * xf.zf, vv = 0.45 + (v - 0.45) * xf.zf;
    return { x: xf.x + uu * xf.dw, y: xf.y + vv * xf.dh };
  }
  function archPath(c, xf, pt, grow) {
    var cx = gatePt(xf, pt.u, 0.5).x;
    var r = ARCH.hw * xf.dw * xf.zf * (grow || 1);
    var top = gatePt(xf, pt.u, ARCH.top).y;
    var bot = gatePt(xf, pt.u, ARCH.bottom).y;
    c.beginPath();
    c.moveTo(cx - r, bot);
    c.lineTo(cx - r, top + r);
    c.arc(cx, top + r, r, Math.PI, 0);
    c.lineTo(cx + r, bot);
    c.closePath();
    return { cx: cx, cy: (top + r + bot) / 2, r: r, top: top, bot: bot };
  }

  function drawGate(c, W, H, now) {
    var img, zf = 1, iw, ih, fb = true;
    if (gvUsable()) {
      img = gv.el; fb = false;
      iw = gv.el.videoWidth; ih = gv.el.videoHeight;
      // the push-in zoom follows the clip, so hotspots stay glued to the arches
      zf = 1 + GATE_PUSH * gateProg(gv.el.currentTime);
    } else {
      var s0 = SEQS['realm-gate'], real = nearestBmIdx('realm-gate', 0);
      if (real >= 0) img = s0.bm[real]; else { img = stillBm('realm-gate'); if (!img) { wantStill('realm-gate'); return null; } }
      iw = imgW(img); ih = imgH(img);
    }
    gv.fallback = fb;
    var s = Math.max(W / iw, H / ih);
    var dw = iw * s, dh = ih * s;
    // on compact/portrait screens the camera pans across the four gates
    var u = gateCompact ? gate.u : 0.5;
    var x = clamp(W / 2 - (0.5 + (u - 0.5) * zf) * dw, W - dw, 0);
    var y = (H - dh) * 0.5;
    var xf = { x: x, y: y, dw: dw, dh: dh, zf: zf };

    c.save();
    var gp = gatePt(xf, PORTALS[FLY].u, 0.42);
    if (gate.fly > 0) {
      // fly through the Greek arch: zoom on it while pulling it to screen centre
      var e = gate.fly;
      var Z = 1 + Math.pow(e, 2.2) * (RM ? 0.6 : 7);
      var m = smooth(e);
      c.translate(lerp(gp.x, W / 2, m), lerp(gp.y, H / 2, m));
      c.scale(Z, Z);
      c.translate(-gp.x, -gp.y);
    }
    var blit = function () { c.drawImage(img, x, y, dw, dh); };
    blit();

    // hover: the arch pushes forward and glows in its realm's light
    for (var i = 0; i < PORTALS.length; i++) {
      var pt = PORTALS[i];
      // the visitor's remembered realm keeps a soft, slowly breathing glow (no push-forward) until they hover a gate
      var recAmt = pt.rec && !gate.entering ? (RM ? 0.3 : 0.27 + 0.07 * Math.sin(now * 0.0016)) : 0;
      var amt = Math.max(pt.hover, pt.seal, recAmt);
      if (amt < 0.01) continue;
      var a;
      if (pt.hover > 0.01 || pt.seal > 0.01) {
        c.save();
        a = archPath(c, xf, pt, 1.02);
        c.clip();
        var k = 1 + 0.05 * pt.hover;
        c.translate(a.cx, a.cy); c.scale(k, k); c.translate(-a.cx, -a.cy);
        blit();
        c.restore();
      } else a = archPath(c, xf, pt, 1.02);
      c.save();
      c.globalCompositeOperation = 'lighter';
      var col = pt.seal > pt.hover ? [255, 70, 40] : pt.rgb;
      var g = c.createRadialGradient(a.cx, a.cy, 0, a.cx, a.cy, a.r * 2.6);
      var flick = pt.seal > 0.01 ? (0.6 + 0.4 * Math.sin(now * 0.05)) : (0.85 + 0.15 * Math.sin(now * 0.004 + i));
      g.addColorStop(0, 'rgba(' + col.join(',') + ',' + (0.32 * amt * flick).toFixed(3) + ')');
      g.addColorStop(0.5, 'rgba(' + col.join(',') + ',' + (0.12 * amt * flick).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(' + col.join(',') + ',0)');
      c.fillStyle = g;
      c.fillRect(a.cx - a.r * 3, a.top - a.r, a.r * 6, (a.bot - a.top) + a.r * 3);
      // rim light traced along the arch
      archPath(c, xf, pt, 1.04);
      c.strokeStyle = 'rgba(' + col.join(',') + ',' + (0.55 * amt * flick).toFixed(3) + ')';
      c.lineWidth = 2 * DPR;
      c.shadowColor = 'rgba(' + col.join(',') + ',.9)'; c.shadowBlur = 22 * DPR;
      c.stroke();
      c.restore();
    }
    c.restore();
    if (c === ctx) { gate.xf = xf; gate.entryPt = gp; }
    return xf;
  }

  var gateCopyEl = document.querySelector('.gate__copy');
  function placePortals() {
    if (gateCompact || !gate.xf || gate.fly > 0) return;
    var xf = gate.xf;
    portalBtns.forEach(function (b, i) {
      var pt = PORTALS[i];
      var c = gatePt(xf, pt.u, 0.5).x / DPR;
      var top = gatePt(xf, pt.u, ARCH.outerTop).y / DPR;
      var bot = gatePt(xf, pt.u, ARCH.outerBottom).y / DPR;
      var gcTop = gateCopyEl ? gateCopyEl.getBoundingClientRect().top : VH;   // v2: the hit area stops above the wordmark block
      if (gcTop > 100) bot = Math.min(bot, gcTop - 6);
      var hw = ARCH.outerHw * xf.dw * xf.zf / DPR;
      var k = Math.round(c) + ',' + Math.round(top) + ',' + Math.round(hw) + ',' + Math.round(bot);
      if (k === b._k) return;
      b._k = k;
      // v2: the hit area never reaches under the top nav or past the viewport edges (the arch art still bleeds off-screen)
      var pl = Math.max(0, c - hw), pr = Math.min(VW, c + hw), pt = Math.max(top, 64);
      var pm = (pl + pr) / 2;
      // keep the label readable when the push-in carries an outer arch toward the screen edge
      var lab = b._lab || (b._lab = $('.portal__label', b));
      var lh = (lab.offsetWidth || 200) / 2;
      var lc = clamp(c, lh + 14, VW - lh - 56);
      b.style.setProperty('--lx', (lc - pm).toFixed(1) + 'px');
      b.style.width = (pr - pl).toFixed(1) + 'px';
      b.style.height = Math.max(40, bot - pt).toFixed(1) + 'px';
      b.style.transform = 'translate3d(' + pl.toFixed(1) + 'px,' + pt.toFixed(1) + 'px,0)';
    });
  }

  /* ---------- chapters ---------- */
  var drawnInfo = {};   // QA: last drawn fractional frame per chapter
  function drawFallbackStill(c, ci, W, H, scale, t) {
    var key = CHAPTERS[ci].still;
    var img = key && stillBm(key);
    if (!img) { if (key) wantStill(key); return null; }   // canvases only ever draw decoded ImageBitmaps
    return drawPlanned(c, img, null, 0, scenePlan(ci, t == null ? 0 : t, imgW(img), imgH(img), W, H, scale || 1, 0, 0), W, H);
  }

  // draws chapter ci at global progress p into context c (W,H in device px)
  function drawChapter(c, ci, p, W, H) {
    c.fillStyle = '#050507';
    c.fillRect(0, 0, W, H);
    var now = performance.now() / 1000;
    if (ci === 0) { drawGate(c, W, H, performance.now()); return; }
    if (isCh(ci, 'web')) { drawWebBackdrop(c, p, W, H, now); return; }
    var t = chapterFrame(ci, p);
    var ch = CHAPTERS[ci];
    // fractional position in the 240-frame sequence: frame i0 with frame i0+1 blended on top at alpha a,
    // so every scroll pixel changes the picture. Never an <img>; if the next bitmap isn't decoded yet we
    // draw the nearest decoded one alone (no blend towards a wrong frame).
    var sq = SEQS[ch.seq], ff = t * (FRAMES - 1), i0 = Math.floor(ff), fa = ff - i0;
    if (i0 >= FRAMES - 1) { i0 = FRAMES - 1; fa = 0; }
    var frame = null, frame2 = null, pos = ff, fiDrawn = -1;
    if (validBm(sq.bm[i0])) {
      frame = sq.bm[i0]; fiDrawn = i0;
      if (fa > 0.002 && validBm(sq.bm[i0 + 1])) { frame2 = sq.bm[i0 + 1]; pos = ff; } else pos = i0;
    } else if (fa > 0.002 && validBm(sq.bm[i0 + 1])) {
      frame = sq.bm[i0 + 1]; fiDrawn = i0 + 1; pos = i0 + 1;
    } else {
      fiDrawn = nearestBmIdx(ch.seq, Math.round(ff));
      if (fiDrawn >= 0) { frame = sq.bm[fiDrawn]; pos = fiDrawn; }
    }
    if (c === ctx || !drawnInfo[ch.key]) drawnInfo[ch.key] = { ff: +ff.toFixed(3), alpha: frame2 ? +fa.toFixed(3) : 0, blended: !!frame2, shown: frame ? +pos.toFixed(3) : null };
    if (frame) lastGood[ch.seq] = 'f|' + ch.seq + '|' + fiDrawn;
    var scale = 1.0, ox = 0, oy = 0;
    if (!RM) {
      switch (ch.key) {
        case 'zeus': scale = 1.02 + t * 0.04; break;
        case 'athena': scale = 1.05 - t * 0.03; break;
        case 'poseidon': // the sea swells under you
          scale = 1.04 + t * 0.02;
          oy = Math.sin(now * 0.9) * H * (0.003 + seaLevel * 0.006);
          ox = Math.sin(now * 0.43) * W * 0.002;
          break;
        case 'medusa': scale = 1.0 + t * 0.025; break;
        case 'hecate': // a slow push toward the torchlit figure, with a faint sway in the mist
          scale = 1.03 + t * 0.03;
          ox = Math.sin(now * 0.31) * W * 0.0015;
          break;
        case 'styx': scale = 1.02 + t * 0.03; break;
        case 'cerberus': // heads lowering: a heavy, slow camera tremor that builds
          scale = 1.04 + t * 0.03;
          var amp = smooth(range(t, 0.35, 1)) * 3 * DPR;
          ox = Math.sin(now * 23) * amp * 0.6 + Math.sin(now * 7.1) * amp;
          oy = Math.cos(now * 19) * amp * 0.5;
          break;
        case 'hades': scale = 1.0 + smooth(range(p, BOUNDS[CI_LAST], BOUNDS[CI.web])) * 0.07; break;
        default: // realm-defined camera: [start scale, slope]; the last scene keeps easing in through the pull-back
          if (ch.cam) scale = ch.cam[0] + t * ch.cam[1];
          if (ci === CI_LAST && !IS_GREEK) scale = ch.cam[0] + smooth(range(p, BOUNDS[CI_LAST], BOUNDS[CI.web])) * 0.07;
      }
    }
    var xf = frame ? drawPlanned(c, frame, frame2, fa, scenePlan(ci, t, imgW(frame), imgH(frame), W, H, scale, ox, oy), W, H) : drawFallbackStill(c, ci, W, H, scale, t);
    if (xf && c === ctx && drawnInfo[ch.key]) { var bq = chBox(ch, t); drawnInfo[ch.key].xf = [xf.x / W, xf.y / H, xf.dw / W, xf.dh / H]; drawnInfo[ch.key].box = bq ? [bq.x0, bq.y0, bq.x1, bq.y1] : null; }   // QA: where the subject box landed (fractions of the viewport)
    if (ch.key === 'hecate' && xf) {
      drawCrossroadsGlow(c, W, H, now, t, xf);
    }
    if (ch.key === 'styx' && xf && c === ctx && frame) {
      styxXform = { x: xf.x / DPR, y: xf.y / DPR, s: xf.s / DPR, t: t };
    }
  }

  /* ---------- the Crossroads: Hecate stays exactly as in the footage (no cursor-follow) ---------- */
  var wLook = { x: 0, y: 0 }; // inert; kept only because the debug export references it

  // the Crossroads: two flickering torch-amber halos around the twin torches, a teal glow from the passage below
  // (and, once lit, stronger); plus a faint green glow low in the distance: the Styx waiting beyond
  function drawCrossroadsGlow(c, W, H, now, t, xf) {
    var lit = (state.hecate && state.hecate.L ? 1 : 0) + (state.hecate && state.hecate.R ? 1 : 0), open = state.hecate && state.hecate.open;
    var torches = [[0.47, 0.08, state.hecate && state.hecate.L], [0.735, 0.28, state.hecate && state.hecate.R]];
    c.save();
    c.globalCompositeOperation = 'screen';
    for (var ti = 0; ti < torches.length; ti++) {
      var tx = xf.x + torches[ti][0] * xf.dw, ty = xf.y + torches[ti][1] * xf.dh;
      var fl = 0.8 + 0.2 * Math.sin(now * (9 + ti * 2.3) + ti) + 0.08 * Math.sin(now * 23 + ti * 4);
      var rr = Math.max(W, H) * (torches[ti][2] ? 0.2 : 0.13) * fl;
      var ga = (torches[ti][2] ? 0.5 : 0.16) * fl;
      var tg = c.createRadialGradient(tx, ty, 0, tx, ty, rr);
      tg.addColorStop(0, 'rgba(255,190,90,' + ga.toFixed(3) + ')');
      tg.addColorStop(0.4, 'rgba(255,120,40,' + (ga * 0.35).toFixed(3) + ')');
      tg.addColorStop(1, 'rgba(255,100,30,0)');
      c.fillStyle = tg;
      c.fillRect(tx - rr, ty - rr, rr * 2, rr * 2);
    }
    // the passage under the crossroads arch glows teal, brighter once the key has turned
    var px = xf.x + 0.3 * xf.dw, py = xf.y + 0.71 * xf.dh, pr = Math.max(W * 0.14, xf.dw * 0.12);
    var pa = (0.08 + 0.1 * smooth(t) + (open ? 0.3 : 0.07 * lit)) * (0.85 + 0.15 * Math.sin(now * 1.3));
    var pg = c.createRadialGradient(px, py, 0, px, py, pr);
    pg.addColorStop(0, 'rgba(110,240,215,' + pa.toFixed(3) + ')');
    pg.addColorStop(1, 'rgba(40,160,150,0)');
    c.fillStyle = pg;
    c.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    c.restore();
    drawStyxGlow(c, W, H, now, t, xf);
  }
  function drawStyxGlow(c, W, H, now, t, xf) {
    var cx = clamp(xf.x + 0.84 * xf.dw, W * 0.22, W * 0.9);
    var cy = xf.y + 0.63 * xf.dh;
    var rx = Math.max(W * 0.3, xf.dw * 0.2);
    var a = (0.1 + 0.16 * smooth(t)) * (0.85 + 0.15 * Math.sin(now * 0.8));
    c.save();
    c.globalCompositeOperation = 'screen';
    c.translate(cx, cy); c.scale(1, 0.09);
    var g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, 'rgba(120,255,190,' + a.toFixed(3) + ')');
    g.addColorStop(0.35, 'rgba(60,210,150,' + (a * 0.5).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(30,140,100,0)');
    c.fillStyle = g;
    c.fillRect(-rx, -rx, rx * 2, rx * 2);
    c.scale(1, 4); // a wider, softer haze above the water
    var g2 = c.createRadialGradient(0, 0, 0, 0, 0, rx * 0.8);
    g2.addColorStop(0, 'rgba(70,220,160,' + (a * 0.35).toFixed(3) + ')');
    g2.addColorStop(1, 'rgba(70,220,160,0)');
    c.fillStyle = g2;
    c.fillRect(-rx, -rx, rx * 2, rx * 2);
    c.restore();
  }

  /* ---------- finale backdrop: the camera pulls back from the throne into the hall of threads ---------- */
  // one bounded chain of half-size copies of the Hades still (rebuilt only if the bitmap changes)
  var MED = { src: null, lv: [] };
  function medSource(bm, dw) {
    if (MED.src !== bm) {
      MED.lv.forEach(function (cv) { cv.width = cv.height = 0; });
      MED.lv = []; MED.src = bm;
      var w = bm.width, h = bm.height, prev = bm;
      while (w > 240) {
        w = Math.round(w / 2); h = Math.round(h / 2);
        var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        var g = cv.getContext('2d'); g.imageSmoothingQuality = 'low'; g.drawImage(prev, 0, 0, w, h);
        MED.lv.push(cv); prev = cv;
      }
    }
    var pick = bm;
    for (var i = 0; i < MED.lv.length; i++) if (MED.lv[i].width >= dw) pick = MED.lv[i];
    return pick;
  }
  var portalMed = null;
  var portalLift = null, portalLiftCtx = null;
  function drawPortalLift() {
    // threads polish: the scene canvas sits under the soft-light grade and the screened fx wash,
    // while the Hades node sits in the finale layer above them. Near the end of the pull the
    // finished medallion is redrawn on a canvas above those overlays, so the one-frame handoff
    // to the node does not jump in brightness or warmth.
    if (!portalLift) {
      portalLift = document.createElement('canvas');
      portalLift.id = 'portalLift';
      portalLift.setAttribute('aria-hidden', 'true');
      portalLift.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:11';
      sceneCanvas.parentNode.appendChild(portalLift);
      portalLiftCtx = portalLift.getContext('2d');
    }
    var w = Math.round(VW * DPR), h = Math.round(VH * DPR);
    if (portalLift.width !== w) portalLift.width = w;
    if (portalLift.height !== h) portalLift.height = h;
    var c = portalLiftCtx;
    if (portalLift._dirty) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, portalLift.width, portalLift.height); portalLift._dirty = false; }
    if (!portalMed || RM && false) return;
    var node = WEB_BY_ID[HUB];
    if (!node || !node.portrait || !node.portrait.complete || !node.portrait.naturalWidth) return;
    var lift = smooth(range(portalMed.pull, 0.9, 0.992));
    if (lift <= 0.002) return;
    var cx = portalMed.x, cy = portalMed.y, r = portalMed.r;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.save();
    c.globalAlpha = lift;
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip();
    c.drawImage(node.portrait, cx - r, cy - r, r * 2, r * 2);
    var vg = c.createRadialGradient(cx, cy - r * 0.16, 0, cx, cy - r * 0.16, r * 1.02);
    vg.addColorStop(0, 'rgba(5,5,7,0)');
    vg.addColorStop(0.55, 'rgba(5,5,7,0)');
    vg.addColorStop(1, 'rgba(5,5,7,.55)');
    c.fillStyle = vg;
    c.fillRect(cx - r, cy - r, r * 2, r * 2);
    c.restore();
    // node rings: 1.5px gold, 3.5px dark gap, 1px faint gold, soft glow
    c.save();
    c.globalAlpha = lift;
    c.strokeStyle = 'rgba(200,155,82,.7)';
    c.lineWidth = 1.5;
    c.shadowColor = 'rgba(200,155,82,.3)'; c.shadowBlur = 26;
    c.beginPath(); c.arc(cx, cy, r + 0.75, 0, Math.PI * 2); c.stroke();
    c.shadowBlur = 0;
    c.strokeStyle = 'rgba(5,5,7,.75)';
    c.lineWidth = 3.5;
    c.beginPath(); c.arc(cx, cy, r + 3.25, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(200,155,82,.25)';
    c.lineWidth = 1;
    c.beginPath(); c.arc(cx, cy, r + 5.5, 0, Math.PI * 2); c.stroke();
    c.restore();
    portalLift._dirty = true;
  }
  function drawWebBackdrop(c, p, W, H, now) {
    var pull = range(p, BOUNDS[CI.web] - WIPE / 2, PULL_END);
    var e = easeInOut(pull);
    var bg = stillBm(FATES_BG);
    var bx = RM ? 0 : -webPtr.x * 14 * DPR, by = RM ? 0 : -webPtr.y * 9 * DPR;
    if (bg) {
      c.save();
      // threads polish: the Fates chamber is fully there from the first frame the iris starts to close,
      // so the area outside the circle never reads as a second, full-screen Hades.
      c.globalAlpha = 0.25 + 0.75 * Math.max(e, smooth(range(pull, 0, 0.1)));
      drawCover(c, bg, W, H, 1.14 - 0.08 * e, 0.5, 0.42, bx, by);
      c.restore();
    } else {
      var hs = stillBm(HUB);
      if (hs) { c.save(); c.globalAlpha = 0.35; drawCover(c, hs, W, H, 1.1, 0.5, 0.5, bx, by); c.restore(); }
    }
    // darken toward the threads
    c.fillStyle = 'rgba(5,5,7,' + (0.38 * e).toFixed(3) + ')';
    c.fillRect(0, 0, W, H);
    portalMed = null;
    if (pull >= PULL_DONE) return;   // (not === 1: the scroll position is whole pixels, so the pull can stop a hair short of 1 and the hub would never hand over)

    // the throne shrinks into the Hades medallion
    var hadesFrame = nearestFrame(HUB, Math.round(chapterFrame(CI_LAST, p) * (FRAMES - 1)));   // 240 frames: the nearest is already sub-pixel smooth
    var hadesStill = stillBm(HUB);
    var src = hadesStill || hadesFrame;
    if (!src) return;
    var iw = imgW(src), ih = imgH(src);
    var node = WEB_BY_ID[HUB];
    // the start of the pull IS the last scene's framing (same plan as drawChapter: portrait subject crop, or legacy cover + focal)
    var P0 = scenePlan(CI_LAST, chapterFrame(CI_LAST, p), iw, ih, W, H, 1.07, 0, 0);
    var sCover = P0.s;
    var R = Math.max(1, (node.r || 40) * DPR);
    var sEnd = R / (node.fr * ih);
    var s = Math.exp(lerp(Math.log(sCover), Math.log(sEnd), e));
    // where the face sits at the start and where the node sits at the end
    var fx0 = P0.x + node.fx * iw * sCover;
    var fy0 = P0.y + node.fy * ih * sCover;
    // portrait subject crop with the zoomed-out band: draw the exact same composite first, then let it melt into the circle
    var compA = P0.fit && hadesFrame ? 1 - smooth(range(e, 0, 0.3)) : 0;
    if (compA > 0.002) { c.save(); c.globalAlpha = compA; drawPlanned(c, hadesFrame, null, 0, P0, W, H); c.restore(); }
    // threads polish: aim at the Hades node's drawn centre (sway + pointer parallax included),
    // so the portal lands exactly on the node it hands off to.
    var tx = (node.hx || (webRect.left + node.lx)) * DPR, ty = (node.hy || (webRect.top + node.ly)) * DPR;
    var Fx = lerp(fx0, tx, e), Fy = lerp(fy0, ty, e);
    var Rfull = Math.max(Math.hypot(Fx, Fy), Math.hypot(W - Fx, Fy), Math.hypot(Fx, H - Fy), Math.hypot(W - Fx, H - Fy));
    var clipR = lerp(Rfull, R, Math.pow(e, 0.6));
    var ix = Fx - node.fx * iw * s, iy = Fy - node.fy * ih * s;
    // once the image is smaller than the screen, keep the circle inside it (no hard image edges)
    var inside = Math.min(Fx - ix, ix + iw * s - Fx, Fy - iy, iy + ih * s - Fy);
    clipR = Math.max(R, Math.min(clipR, inside + (1 - smooth(range(e, 0.05, 0.4))) * Rfull));
    c.save();
    c.beginPath(); c.arc(Fx, Fy, clipR, 0, Math.PI * 2); c.clip();
    // Crash fix: the shrink is a continuous downscale (to ~3%). Drawing the 2560px still or the frames at
    // 'high' quality made the GPU decode cache rebuild scaled copies as the scale crossed each mip level.
    // The still is now drawn from a half-size chain built once per bitmap. The frames use bilinear and
    // stop drawing once they have faded out.
    c.imageSmoothingQuality = 'low';
    var fa = hadesFrame && hadesStill ? 1 - smooth(range(e, 0, 0.5)) : hadesStill ? 0 : 1;
    var ramp = P0.fit ? smooth(range(e, 0, 0.06)) : 1;   // portrait crop: the composite above is what shows at e=0; the circle fades in over it
    if (hadesFrame && fa > 0.004) { c.globalAlpha = fa * ramp; c.drawImage(hadesFrame, ix, iy, iw * s, ih * s); }
    if (hadesStill && fa < 0.996) { c.globalAlpha = (1 - fa) * ramp; c.drawImage(medSource(hadesStill, iw * s), ix, iy, iw * s, ih * s); }
    c.globalAlpha = 1;
    // threads polish: over the last part of the pull the circle takes on the node's own portrait
    // and its edge vignette, so the one-frame handoff to the DOM node does not change brightness.
    var toNode = node.portrait && node.portrait.complete && node.portrait.naturalWidth ? smooth(range(pull, 0.8, 0.985)) : 0;
    if (toNode > 0.002) {
      c.globalAlpha = toNode;
      c.drawImage(node.portrait, Fx - clipR, Fy - clipR, clipR * 2, clipR * 2);
      var vg = c.createRadialGradient(Fx, Fy - clipR * 0.16, 0, Fx, Fy - clipR * 0.16, clipR * 1.02);
      vg.addColorStop(0, 'rgba(5,5,7,0)');
      vg.addColorStop(0.55, 'rgba(5,5,7,0)');
      vg.addColorStop(1, 'rgba(5,5,7,.55)');
      c.fillStyle = vg;
      c.fillRect(Fx - clipR, Fy - clipR, clipR * 2, clipR * 2);
      c.globalAlpha = 1;
    }
    c.restore();
    // threads polish: remember the portal geometry so the medallion can be lifted above the
    // colour grade and the fx wash near the end, onto the same layer the DOM node lives on.
    portalMed = { x: Fx / DPR, y: Fy / DPR, r: clipR / DPR, pull: pull, toNode: toNode };
    // a gold ring tightens as the scene becomes a medallion
    if (e > 0.05) {
      c.save();
      var ringA = 0.8 * smooth(range(e, 0.05, 0.6));
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = 'rgba(233,201,135,' + (ringA * (1 - toNode)).toFixed(3) + ')';
      c.lineWidth = 2 * DPR;
      c.shadowColor = 'rgba(233,180,100,.9)'; c.shadowBlur = 24 * DPR;
      c.beginPath(); c.arc(Fx, Fy, clipR, 0, Math.PI * 2); c.stroke();
      c.restore();
      if (toNode > 0.002) {
        // the node's CSS ring: 1.5px rgba(200,155,82,.7) just outside the face, plus its soft glow
        c.save();
        c.globalAlpha = toNode;
        c.strokeStyle = 'rgba(200,155,82,.7)';
        c.lineWidth = 1.5 * DPR;
        c.shadowColor = 'rgba(200,155,82,.3)'; c.shadowBlur = 26 * DPR;
        c.beginPath(); c.arc(Fx, Fy, clipR + 0.75 * DPR, 0, Math.PI * 2); c.stroke();
        c.restore();
      }
    }
  }

  /* ---------- wipe masks (applied to the incoming buffer with destination-in) ---------- */
  function maskRadialAt(c, w, W, H, cx, cy) {
    var R = Math.max(Math.hypot(cx, cy), Math.hypot(W - cx, cy), Math.hypot(cx, H - cy), Math.hypot(W - cx, H - cy));
    var r = Math.max(1, easeInOut(w) * R * 1.18);
    var g = c.createRadialGradient(cx, cy, r * 0.72, cx, cy, r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    return { cx: cx, cy: cy, r: r };
  }
  function wavePoints(w, W, H) { // poseidon: the sea rises over the old world
    var level = lerp(H * 1.12, -H * 0.14, w);
    var amp = H * 0.04, pts = [];
    for (var i = 0; i <= 32; i++) {
      var x = W * i / 32;
      pts.push(x, level + Math.sin(x / W * Math.PI * 3 + w * 9) * amp + Math.sin(x / W * Math.PI * 7.3 - w * 6) * amp * 0.45);
    }
    return pts;
  }
  function maskWave(c, w, W, H) {
    var pts = wavePoints(w, W, H);
    c.fillStyle = '#000';
    c.beginPath(); c.moveTo(0, H);
    for (var i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.lineTo(W, H); c.closePath(); c.fill();
    return pts;
  }
  function maskDiagonal(c, w, W, H) { // athena: the spear-blade, diagonal
    var slant = H * 0.55;
    var d = lerp(-slant, W + slant * 0.2, w);
    c.fillStyle = '#000';
    c.beginPath();
    c.moveTo(0, 0); c.lineTo(d + slant, 0); c.lineTo(d, H); c.lineTo(0, H);
    c.closePath(); c.fill();
    return d;
  }
  function eyeGeom(w, W, H) { // medusa: an eye opening
    var cy = H * 0.4, half = easeInOut(w) * H * 1.25;
    return { cy: cy, half: half, x0: -W * 0.15, x1: W * 1.15, mx: W / 2 };
  }
  function eyePath(c, g, which) {
    if (which !== 'bot') { c.moveTo(g.x0, g.cy); c.quadraticCurveTo(g.mx, g.cy - g.half, g.x1, g.cy); }
    if (which === 'both') { c.quadraticCurveTo(g.mx, g.cy + g.half, g.x0, g.cy); }
    if (which === 'bot') { c.moveTo(g.x0, g.cy); c.quadraticCurveTo(g.mx, g.cy + g.half, g.x1, g.cy); }
  }
  function maskEye(c, w, W, H) {
    var g = eyeGeom(w, W, H);
    c.fillStyle = '#000';
    c.beginPath(); eyePath(c, g, 'both'); c.closePath(); c.fill();
    return g;
  }
  function maskMist(c, w, W, H) {  // styx: rolling mist sweep, left to right
    var feather = W * 0.35;
    var edge = lerp(-feather, W + feather, w);
    var g = c.createLinearGradient(edge - feather, 0, edge, 0);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    return edge;
  }
  // the Crossroads: a three-lobed iris of mist (one lobe per road) closes over the previous scene, with a soft ragged edge
  var frostJag = [];
  for (var fj = 0; fj < 72; fj++) frostJag.push(-0.04 + Math.random() * 0.08);
  function frostGeom(w, W, H) {
    var cx = W * 0.5, cy = H * 0.42;
    var far = Math.max(Math.hypot(cx, cy), Math.hypot(W - cx, H - cy), Math.hypot(cx, H - cy), Math.hypot(W - cx, cy));
    var r = (1 - w) * far * 1.14;
    var pts = [], n = frostJag.length;
    for (var i = 0; i < n; i++) {
      var ang = i / n * Math.PI * 2;
      var rr = r * (1 + (0.1 * Math.cos(ang * 3 - 1.2) + frostJag[i]) * (0.4 + 0.6 * (1 - w)));
      pts.push(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr * 0.82);
    }
    return { cx: cx, cy: cy, r: r, pts: pts };
  }
  function frostPath(c, g) {
    c.moveTo(g.pts[0], g.pts[1]);
    for (var i = 2; i < g.pts.length; i += 2) c.lineTo(g.pts[i], g.pts[i + 1]);
    c.closePath();
  }
  function maskFrost(c, w, W, H) { // keep everything OUTSIDE the shrinking jagged hole
    var g = frostGeom(w, W, H);
    c.fillStyle = '#000';
    c.beginPath();
    c.rect(0, 0, W, H);
    if (g.r > 0.5) frostPath(c, g);
    c.fill('evenodd');
    return g;
  }
  // Crossroads → Styx: torch sparks and crossroads mist are dragged into the Styx mist front and melt into it
  var snowSeeds = [];
  for (var sn = 0; sn < 120; sn++) snowSeeds.push([Math.random(), Math.random(), Math.random()]);

  var curtainSeeds = [];
  for (var cs = 0; cs < 28; cs++) curtainSeeds.push(Math.random());
  function maskCurtain(c, w, W, H) { // cerberus: vertical ash curtain, ragged strips falling
    var mw = mbuf.width, mh = mbuf.height;
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.clearRect(0, 0, mw, mh);
    mctx.setTransform(mw / W, 0, 0, mh / H, 0, 0);
    paintCurtain(mctx, w, W, H);
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(mbuf, 0, 0, W, H);
  }
  function curtainY(i, w, H) {
    var lag = curtainSeeds[i] * 0.35 + Math.sin(i * 0.9) * 0.05;
    return clamp((w - lag * 0.5) / (1 - 0.35 * 0.5 - 0.05), 0, 1) * 1.05;
  }
  function paintCurtain(c, w, W, H) {
    var n = curtainSeeds.length, sw = W / n, soft = H * 0.12;
    for (var i = 0; i < n; i++) {
      var y = lerp(-soft, H + soft, curtainY(i, w, H));
      var g = c.createLinearGradient(0, y - soft, 0, y);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(Math.floor(i * sw), 0, Math.ceil(sw) + 1, y);
    }
  }

  function edgeFx(ci, w, info, W, H) {
    var a = Math.sin(w * Math.PI); // peaks mid-wipe
    var key = CHAPTERS[ci].wipe || keyOf(ci);
    if (a <= 0.01 || !info && key !== 'cerberus') return;
    ctx.save();
    if (key === 'zeus' || key === 'hades') { // radial flare: gold-white portal light / ember bloom
      ctx.globalCompositeOperation = 'lighter';
      var r = info.r;
      var fl2 = CHAPTERS[ci].flare;
      var c0 = fl2 ? fl2[0] : key === 'zeus' ? '255,226,160' : '255,120,40', c1 = fl2 ? fl2[1] : key === 'zeus' ? '255,250,230' : '255,210,140';
      var rg = ctx.createRadialGradient(info.cx, info.cy, r * 0.6, info.cx, info.cy, r * 1.05);
      rg.addColorStop(0, 'rgba(' + c0 + ',0)');
      rg.addColorStop(0.75, 'rgba(' + c0 + ',' + (0.55 * a) + ')');
      rg.addColorStop(0.9, 'rgba(' + c1 + ',' + (0.7 * a) + ')');
      rg.addColorStop(1, 'rgba(' + c0 + ',0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    } else if (key === 'poseidon') { // foam crest
      var pts = info;
      ctx.globalCompositeOperation = 'lighter';
      ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
      for (var i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
      ctx.strokeStyle = 'rgba(220,240,250,' + (0.75 * a) + ')';
      ctx.lineWidth = 3 * DPR; ctx.shadowColor = 'rgba(190,230,255,.95)'; ctx.shadowBlur = 30 * DPR;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(160,210,230,' + (0.25 * a) + ')';
      ctx.lineWidth = 26 * DPR; ctx.shadowBlur = 0;
      ctx.stroke();
    } else if (key === 'athena') { // obsidian blade with a gold edge
      var d = info, slant = H * 0.55, band = 70 * DPR;
      ctx.fillStyle = 'rgba(4,4,6,' + (0.92 * a) + ')';
      ctx.beginPath();
      ctx.moveTo(d + slant - band * 0.2, 0); ctx.lineTo(d + slant + band, 0);
      ctx.lineTo(d + band, H); ctx.lineTo(d - band * 0.2, H); ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(233,201,135,' + (0.9 * a) + ')';
      ctx.lineWidth = 1.5 * DPR;
      ctx.shadowColor = 'rgba(233,201,135,.9)'; ctx.shadowBlur = 18 * DPR;
      ctx.beginPath(); ctx.moveTo(d + slant + band, 0); ctx.lineTo(d + band, H); ctx.stroke();
    } else if (key === 'medusa') { // the eye opens: amber lids
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(255,170,60,' + (0.85 * a) + ')';
      ctx.lineWidth = 2 * DPR; ctx.shadowColor = 'rgba(255,150,40,.95)'; ctx.shadowBlur = 26 * DPR;
      ctx.beginPath(); eyePath(ctx, info, 'top'); ctx.stroke();
      ctx.beginPath(); eyePath(ctx, info, 'bot'); ctx.stroke();
    } else if (key === 'hecate') { // the iris of mist: a teal haze on the advancing front with a torch-amber rim
      var fg = info;
      if (fg.r > 1) {
        var rim = ctx.createRadialGradient(fg.cx, fg.cy, fg.r * 0.85, fg.cx, fg.cy, fg.r * 1.45 + 40 * DPR);
        rim.addColorStop(0, 'rgba(90,220,200,0)');
        rim.addColorStop(0.3, 'rgba(110,210,195,' + (0.34 * a).toFixed(3) + ')');
        rim.addColorStop(1, 'rgba(40,130,130,0)');
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = rim;
        ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'lighter';
        ctx.beginPath(); frostPath(ctx, fg);
        ctx.strokeStyle = 'rgba(255,200,110,' + (0.8 * a).toFixed(3) + ')';
        ctx.lineWidth = 1.5 * DPR; ctx.shadowColor = 'rgba(255,150,50,.95)'; ctx.shadowBlur = 16 * DPR;
        ctx.stroke();
      }
    } else if (key === 'styx') { // mist (from the Crossroads: torch sparks are dragged into it and melt)
      ctx.globalCompositeOperation = 'screen';
      var edge = info, fw = W * 0.35, fromSnow = keyOf(ci - 1) === 'hecate';
      var g = ctx.createLinearGradient(edge - fw * 1.1, 0, edge + fw * 0.2, 0);
      g.addColorStop(0, 'rgba(150,175,185,0)');
      g.addColorStop(0.55, fromSnow ? 'rgba(170,215,205,' + (0.62 * a) + ')' : 'rgba(170,195,205,' + (0.55 * a) + ')');
      g.addColorStop(1, 'rgba(150,175,185,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      if (fromSnow) {
        var tnow = performance.now() / 1000, span = W * 0.5, flake = sprite('amber');
        ctx.globalCompositeOperation = 'source-over';
        for (var q = 0; q < snowSeeds.length; q++) {
          var sd = snowSeeds[q];
          var u = (sd[0] + tnow * (0.18 + sd[2] * 0.2)) % 1;   // 1 → 0: blown leftward into the front
          u = 1 - u;
          var x = edge - fw * 0.1 + u * span;
          if (x < -40 || x > W + 40) continue;
          var y = (sd[1] * 1.1 - 0.05) * H + Math.sin(tnow * 1.3 + q) * 12 * DPR + (1 - u) * H * 0.06;
          var melt = 1 - smooth(u / 0.45);                        // near the front the flakes melt into mist
          var al = a * (1 - smooth(range(u, 0.8, 1))) * (melt > 0.55 ? 0.6 : 0.85);
          if (al <= 0.01) continue;
          var sz = (2.4 + sd[2] * 3.5) * DPR * (1 + melt * 7);
          if (melt > 0.55) {
            ctx.globalAlpha = al * 0.5;
            ctx.drawImage(mistSprite, x - sz * 2, y - sz, sz * 4, sz * 2);
          } else {
            ctx.globalAlpha = al;
            ctx.drawImage(flake, x - sz, y - sz, sz * 2, sz * 2);
          }
        }
        ctx.globalAlpha = 1;
      }
    } else if (key === 'cerberus') { // ash curtain with ember hems
      var n = curtainSeeds.length, sw = W / n;
      for (var k = 0; k < n; k++) {
        var y2 = lerp(-H * 0.12, H * 1.12, curtainY(k, w, H));
        var gg = ctx.createLinearGradient(0, y2 - H * 0.18, 0, y2 + 6 * DPR);
        gg.addColorStop(0, 'rgba(20,16,14,0)');
        gg.addColorStop(0.7, 'rgba(26,22,20,' + (0.75 * a) + ')');
        gg.addColorStop(1, 'rgba(255,110,50,' + (0.5 * a) + ')');
        ctx.fillStyle = gg;
        ctx.fillRect(Math.floor(k * sw), y2 - H * 0.18, Math.ceil(sw) + 1, H * 0.18 + 6 * DPR);
      }
    }
    ctx.restore();
  }

  var currentChapter = 0, renderPrev = -1;
  function chapterReady(ci) {
    if (ci === 0) return true;
    if (isCh(ci, 'web')) return !!(stillBm(FATES_BG) || stillBm(HUB) || nearestFrame(HUB, FRAMES - 1));
    var ch = CHAPTERS[ci];
    return !!(SEQS[ch.seq] && (nearestFrame(ch.seq, 0) || validBm(ch.still && stillBm(ch.still))));
  }
  function markMissing(ci, p) {
    var key = CHAPTERS[ci].key;
    drawnInfo[key] = { ff: +(chapterFrame(ci, p) * (FRAMES - 1)).toFixed(3), alpha: 0, blended: false, shown: null };
  }
  function render(p) {
    var W = sceneCanvas.width, H = sceneCanvas.height;
    var ci = 0;
    for (var i = 1; i < NCH; i++) if (p >= BOUNDS[i] - WIPE / 2) ci = i;
    var wipeStart = BOUNDS[ci] - WIPE / 2;
    var w = ci > 0 ? range(p, wipeStart, wipeStart + WIPE) : 1;

    if (w >= 1 || ci === 0 || isCh(ci, 'web')) {
      if (!chapterReady(ci) && renderPrev >= 0) {
        // A fast jump can land on a chapter before any of its frames arrive. Hold the previous screen.
        if (ci >= 1 && ci <= LAST_SEQ) wantStill(CHAPTERS[ci].still);
        markMissing(ci, p);
        return;
      }
      drawChapter(ctx, ci, p, W, H);
      if (chapterReady(ci)) renderPrev = ci;
      return;
    }
    var outReady = chapterReady(ci - 1), inReady = chapterReady(ci);
    if (!outReady && !inReady && renderPrev >= 0) { markMissing(ci, p); return; }
    if (outReady) { drawChapter(ctx, ci - 1, p, W, H); renderPrev = ci - 1; }
    else { drawChapter(ctx, ci, p, W, H); renderPrev = ci; return; }
    if (!inReady) {
      markMissing(ci, p);
      if (CHAPTERS[ci].still) wantStill(CHAPTERS[ci].still);
      return; // keep showing the outgoing scene until the incoming one has a decoded frame
    }
    drawChapter(bctx, ci, p, W, H);      // incoming, in the buffer
    var key = keyOf(ci);
    var wkey = CHAPTERS[ci].wipe || key;   // which mask this chapter's wipe borrows (Greek: its own key)
    if (key === 'styx') {
      // keep the drop-target transform current while the styx frame is still in the buffer
      var fr = nearestFrame('styx', 0);
      if (fr) {
        var sp = scenePlan(CI.styx, 0, imgW(fr), imgH(fr), W, H, 1.02, 0, 0);
        styxXform = { x: sp.x / DPR, y: sp.y / DPR, s: sp.s / DPR, t: 0 };
      }
    }
    if (RM) {
      ctx.save(); ctx.globalAlpha = smooth(w); ctx.drawImage(buf, 0, 0); ctx.restore();
      return;
    }
    var info = null, ew = easeInOut(w);
    bctx.save();
    bctx.globalCompositeOperation = 'destination-in';
    // each wipe belongs to the INCOMING chapter (by key), wherever that chapter sits in the order
    if (wkey === 'zeus') {
      var gp = ci === CI_FIRST ? (gate.entryPt || { x: W * 0.15, y: H * 0.42 }) : { x: W * 0.5, y: H * 0.42 };
      info = maskRadialAt(bctx, w, W, H, gp.x, gp.y);
    }
    else if (wkey === 'athena') info = maskDiagonal(bctx, ew, W, H);
    else if (wkey === 'poseidon') info = maskWave(bctx, ew, W, H);
    else if (wkey === 'medusa') info = maskEye(bctx, w, W, H);
    else if (wkey === 'hecate') info = maskFrost(bctx, ew, W, H);
    else if (wkey === 'styx') info = maskMist(bctx, ew, W, H);
    else if (wkey === 'cerberus') maskCurtain(bctx, w, W, H);
    else info = maskRadialAt(bctx, w, W, H, W * 0.5, H * 0.42);
    bctx.restore();
    ctx.drawImage(buf, 0, 0);
    var linear = wkey === 'zeus' || wkey === 'medusa' || wkey === 'cerberus' || wkey === 'hades';
    edgeFx(ci, linear ? w : ew, info, W, H);
  }

  /* ------------------------------------------------------------------ *
   * Lighting grade (CSS soft-light) + fx wash target
   * ------------------------------------------------------------------ */
  var washTarget = hexToRgb('#6c7a8c'), washNow = washTarget.slice(), washA = 0.06, washANow = 0.06;
  function gradeFor(ci) {
    var g = BASE_GRADE[ci], key = keyOf(ci);
    if (HOOKS.grade) { var ho = HOOKS.grade(key, g); if (ho) return ho; }
    if (key === 'zeus' && state.zeus) return { c: '#a9c8ff', a: .44, wash: '#bcd4ff', wa: .14 };
    if (key === 'poseidon' && state.sea) return { c: SEA[state.sea].grade, a: SEA[state.sea].gradeA, wash: SEA[state.sea].grade, wa: .14 };
    if (key === 'athena' && state.aegis) return { c: AEGIS[state.aegis].grade, a: AEGIS[state.aegis].gradeA, wash: AEGIS[state.aegis].grade, wa: .14 };
    if (key === 'medusa' && state.gaze) return { c: GAZE[state.gaze].grade, a: GAZE[state.gaze].gradeA, wash: GAZE[state.gaze].grade, wa: .12 };
    if (key === 'hecate') {
      var hs = state.hecate;
      if (hs && hs.open) return { c: '#3fe0c5', a: .42, wash: '#3fe0c5', wa: .14 };
      if (hs && (hs.L || hs.R)) return { c: '#d68a36', a: .36, wash: '#ffb45a', wa: .12 };
      return { c: g.c, a: g.a, wash: '#4fb8ac', wa: .1 };
    }
    if (key === 'styx' && state.obol) return { c: '#3fe0c5', a: .46, wash: '#3fe0c5', wa: .16 };
    if (key === 'cerberus' && state.hound) return { c: HOUND[state.hound].grade, a: HOUND[state.hound].gradeA, wash: HOUND[state.hound].grade, wa: .14 };
    if (key === 'hades') {
      var v = verdict();
      return { c: v.grade, a: .36, wash: v.grade, wa: .1 };
    }
    return { c: g.c, a: g.a, wash: g.c, wa: .06 };
  }
  var HOOKS = { grade: null, mix: null, onChapter: null };   // realm modules (japanese-trials.js) plug in here
  var lastGradeKey = '';
  function applyGrade(ci) {
    var g = gradeFor(ci);
    var key = ci + g.c + g.a;
    if (key === lastGradeKey) return;
    lastGradeKey = key;
    gradeEl.style.setProperty('--grade', g.c);
    gradeEl.style.setProperty('--grade-a', g.a);
    washTarget = hexToRgb(g.wash);
    washA = g.wa;
  }
  function regrade() { lastGradeKey = ''; applyGrade(currentChapter); }

  /* ------------------------------------------------------------------ *
   * Ambient particle overlay + lightning
   * ------------------------------------------------------------------ */
  var PALETTE = {
    ember: [255, 120, 50], amber: [255, 180, 70], crimson: [255, 50, 30], steel: [170, 200, 230],
    gold: [240, 205, 130], teal: [90, 240, 210], pale: [200, 210, 220], ash: [150, 150, 155], storm: [190, 215, 255],
    snow: [232, 242, 255],
    // Japanese realm
    aurora: [110, 240, 180], frost: [185, 215, 232], violet: [140, 123, 224],
    petal: [246, 196, 204], kami: [255, 232, 168], vermil: [214, 70, 48], moon: [176, 198, 255], fox: [255, 168, 96], spirit: [160, 190, 230], maple: [226, 96, 56],
    // Egyptian realm
    sand: [232, 196, 130], lapis: [90, 140, 220]
  };
  var spriteCache = {};
  function sprite(key) {
    if (spriteCache[key]) return spriteCache[key];
    var s = document.createElement('canvas'); s.width = s.height = 64;
    var c = s.getContext('2d'), col = PALETTE[key] || PALETTE.ember;
    var g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.18, 'rgba(' + col.join(',') + ',0.95)');
    g.addColorStop(0.45, 'rgba(' + col.join(',') + ',0.25)');
    g.addColorStop(1, 'rgba(' + col.join(',') + ',0)');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    spriteCache[key] = s;
    return s;
  }
  var mistSprite = (function () {
    var s = document.createElement('canvas'); s.width = s.height = 256;
    var c = s.getContext('2d');
    var g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,.55)');
    g.addColorStop(0.5, 'rgba(255,255,255,.18)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 256, 256);
    return s;
  })();

  var MOBILE = window.innerWidth < 768;
  var CAP = RM ? 50 : (MOBILE ? 120 : 240);
  var particles = [];
  var PTYPES = ['ember', 'ash', 'mote', 'mist', 'snow', 'petal'];
  function chapterMix(ci) {
    var m, rm = RLM.mix && RLM.mix[keyOf(ci)];
    if (rm) { m = rm; if (HOOKS.mix) m = HOOKS.mix(keyOf(ci), m) || m; return m; }
    switch (keyOf(ci)) {
      case 'gate': m = { ember: 0.08, ash: 0.18, mote: 0.12, mist: 0.08, ec: 'ember', mc: 'pale', gc: 'gold' }; break;
      case 'zeus': m = { ember: 0.08, ash: 0.4, mote: state.zeus ? 0.22 : 0.05, mist: 0.05, ec: 'amber', mc: 'pale', gc: 'storm' }; break;
      case 'poseidon':
        var storm = state.sea === 'storm', calm = state.sea === 'calm';
        m = { ember: 0, ash: 0.05, mote: storm ? 0.5 : calm ? 0.14 : 0.28, mist: storm ? 0.14 : 0.1, ec: 'steel', mc: calm ? 'pale' : 'steel', gc: calm ? 'pale' : 'steel' }; break;
      case 'athena':
        var war = state.aegis === 'war';
        m = { ember: war ? 0.45 : 0.12, ash: 0.08, mote: state.aegis === 'wisdom' ? 0.45 : 0.3, mist: 0.04, ec: war ? 'amber' : 'ember', mc: 'pale', gc: state.aegis === 'wisdom' ? 'pale' : 'gold' }; break;
      case 'medusa': m = { ember: state.gaze === 'meet' ? 0.08 : 0.25, ash: state.gaze === 'meet' ? 0.5 : 0.25, mote: 0.06, mist: 0.08, ec: 'amber', mc: 'pale', gc: 'amber' }; break;
      case 'hecate': // crossroads mist, torch sparks rising, teal motes; the torches burn brighter once lit
        var hl = state.hecate ? (state.hecate.L ? 1 : 0) + (state.hecate.R ? 1 : 0) : 0;
        m = { ember: 0.14 + 0.16 * hl, ash: 0.04, mote: state.hecate && state.hecate.open ? 0.4 : 0.14, mist: 0.16, ec: 'amber', mc: 'teal', gc: 'teal' }; break;
      case 'styx': m = { ember: 0, ash: 0.12, mote: 0.25, mist: 0.1, ec: 'teal', mc: state.obol ? 'teal' : 'pale', gc: 'teal' }; break;
      case 'cerberus':
        var h = state.hound ? HOUND[state.hound] : null;
        var k = h ? h.intensity : 1;
        m = { ember: 0.55 * k, ash: 0.25, mote: 0, mist: 0.04, ec: h ? h.ember : 'ember', mc: 'pale' }; break;
      case 'hades': m = { ember: 0.6, ash: 0.3, mote: 0.06, mist: 0.05, ec: 'ember', mc: 'pale', gc: 'gold' }; break;
      default: m = { ember: 0.28, ash: 0.14, mote: 0.3, mist: 0.04, ec: 'ember', mc: 'pale', gc: 'gold' };
    }
    return m;
  }
  function spawn(type, mix, anywhere) {
    var W = VW, H = VH, p = { type: type, life: 0, x: Math.random() * W, y: 0, vx: 0, vy: 0, size: 1, seed: Math.random() * 100 };
    if (type === 'ember') {
      p.y = anywhere ? Math.random() * H : H + 10;
      p.vx = (Math.random() - 0.5) * 20; p.vy = -(25 + Math.random() * 70);
      p.size = 2 + Math.random() * 5; p.max = 4 + Math.random() * 6; p.color = mix.ec;
    } else if (type === 'ash') {
      p.y = anywhere ? Math.random() * H : -10;
      var rain = isCh(currentChapter, 'zeus');
      p.vx = rain ? -20 - Math.random() * 20 : 6 + Math.random() * 14;
      p.vy = rain ? 260 + Math.random() * 200 : 10 + Math.random() * 22;
      p.size = rain ? 0.7 + Math.random() * 0.6 : 0.8 + Math.random() * 1.8; p.max = rain ? 3 : 10 + Math.random() * 10; p.color = 'ash'; p.rain = rain;
    } else if (type === 'mote') {
      p.y = Math.random() * H;
      p.vx = (Math.random() - 0.5) * 6; p.vy = -(2 + Math.random() * 8);
      if (isCh(currentChapter, 'poseidon')) { p.vx = 30 + Math.random() * 60; p.vy = -(10 + Math.random() * 30); p.y = H * (0.4 + Math.random() * 0.6); }
      p.size = 1.5 + Math.random() * 3; p.max = 6 + Math.random() * 8; p.color = mix.gc || 'gold';
    } else if (type === 'petal') { // blossom / maple leaf: falls slow, tumbles
      p.x = anywhere ? Math.random() * W : rand(-W * 0.1, W * 1.1);
      p.y = anywhere ? Math.random() * H : -14;
      p.vx = -(8 + Math.random() * 26); p.vy = 22 + Math.random() * 38;
      p.size = 3 + Math.random() * 4; p.max = 12 + Math.random() * 8; p.color = mix.pc || 'petal'; p.spin = Math.random() * 6.28; p.spinV = (Math.random() - 0.5) * 3;
    } else if (type === 'snow') { // blizzard: driven diagonally on the wind; a few big, near flakes
      var near = Math.random() < 0.12;
      p.x = anywhere ? Math.random() * W : rand(-W * 0.45, W);
      p.y = anywhere ? Math.random() * H : -12;
      var kk = near ? 1.7 : 1;
      p.vx = (70 + Math.random() * 90) * kk; p.vy = (80 + Math.random() * 90) * kk;
      p.size = near ? 3.2 + Math.random() * 2.8 : 0.8 + Math.random() * 1.7; p.max = 9 + Math.random() * 6; p.color = 'snow'; p.near = near;
    } else { // mist
      p.x = anywhere ? Math.random() * W : -300;
      p.y = H * (0.45 + Math.random() * 0.55);
      p.vx = 8 + Math.random() * 16; p.vy = (Math.random() - 0.5) * 3;
      p.size = 260 + Math.random() * 380; p.max = 30 + Math.random() * 20; p.color = mix.mc;
    }
    particles.push(p);
  }
  function seedParticles() {
    var mix = chapterMix(currentChapter);
    PTYPES.forEach(function (t) {
      var n = Math.round((mix[t] || 0) * CAP);
      for (var i = 0; i < n; i++) spawn(t, mix, true);
    });
  }
  // Crossroads → Styx: the torch sparks melt away and the crossroads mist turns to river mist (see the 'melt' branch in tickFx).
  function snowToMist() {
    var made = 0, want = Math.round(0.1 * CAP);
    for (var i = 0; i < particles.length; i++) {
      var q = particles[i];
      if (q.type !== 'ember' && q.type !== 'mote' && q.type !== 'mist') continue;
      if (q.type === 'mist') { q.color = 'pale'; continue; }
      if (made < want && Math.random() < 0.3) {
        made++;
        q.type = 'mist'; q.life = 0; q.max = 18 + Math.random() * 14; q.color = 'pale';
        q.size = 220 + Math.random() * 320; q.vx = 10 + Math.random() * 14; q.vy = (Math.random() - 0.5) * 3;
        q.y = clamp(q.y, VH * 0.3, VH * 0.95);
      } else q.melt = 0.001;
    }
  }

  // lightning: jagged midpoint-displaced bolts with forks
  var bolts = [];
  function boltPath(x1, y1, x2, y2, disp, depth, out) {
    if (depth <= 0) { out.push(x2, y2); return; }
    var mx = (x1 + x2) / 2 + (Math.random() - 0.5) * disp;
    var my = (y1 + y2) / 2 + (Math.random() - 0.5) * disp * 0.35;
    boltPath(x1, y1, mx, my, disp / 2, depth - 1, out);
    boltPath(mx, my, x2, y2, disp / 2, depth - 1, out);
  }
  function spawnBolt(x1, y1, x2, y2, power) {
    var main = [x1, y1];
    boltPath(x1, y1, x2, y2, Math.hypot(x2 - x1, y2 - y1) * 0.32, 7, main);
    var forks = [];
    var nf = power > 0.6 ? 3 : 1;
    for (var f = 0; f < nf; f++) {
      var k = 2 * Math.floor(rand(0.2, 0.7) * (main.length / 2));
      var fx0 = main[k], fy0 = main[k + 1];
      var ang = Math.atan2(y2 - y1, x2 - x1) + rand(-0.9, 0.9);
      var len = Math.hypot(x2 - x1, y2 - y1) * rand(0.2, 0.4);
      var fp = [fx0, fy0];
      boltPath(fx0, fy0, fx0 + Math.cos(ang) * len, fy0 + Math.sin(ang) * len, len * 0.35, 5, fp);
      forks.push(fp);
    }
    bolts.push({ main: main, forks: forks, life: 0, max: 0.55 + power * 0.35, power: power });
  }
  function drawBolts(dt) {
    if (!bolts.length) return;
    var s = FXDPR;
    fx.save();
    fx.globalCompositeOperation = 'lighter';
    fx.lineCap = 'round'; fx.lineJoin = 'round';
    for (var i = bolts.length - 1; i >= 0; i--) {
      var b = bolts[i];
      b.life += dt;
      if (b.life > b.max) { bolts.splice(i, 1); continue; }
      var lt = b.life / b.max;
      // strobe: bright, dim, bright, fade
      var a = (lt < 0.12 ? 1 : lt < 0.22 ? 0.35 : lt < 0.34 ? 0.95 : 1 - (lt - 0.34) / 0.66) * (0.6 + 0.4 * b.power);
      var paths = [b.main].concat(b.forks);
      for (var j = 0; j < paths.length; j++) {
        var pts = paths[j], fork = j > 0;
        fx.beginPath(); fx.moveTo(pts[0] * s, pts[1] * s);
        for (var q = 2; q < pts.length; q += 2) fx.lineTo(pts[q] * s, pts[q + 1] * s);
        fx.strokeStyle = 'rgba(150,180,255,' + (0.18 * a) + ')';
        fx.lineWidth = (fork ? 8 : 18) * s * b.power;
        fx.stroke();
        fx.strokeStyle = 'rgba(200,220,255,' + (0.5 * a) + ')';
        fx.lineWidth = (fork ? 2.5 : 5) * s;
        fx.stroke();
        fx.strokeStyle = 'rgba(255,255,255,' + (0.95 * a) + ')';
        fx.lineWidth = (fork ? 1 : 1.8) * s;
        fx.stroke();
      }
    }
    fx.restore();
  }

  var scrollVel = 0;
  var lastFxT = performance.now();
  var ambientBoltT = 0;
  function tickFx(now) {
    var dt = Math.min(0.05, (now - lastFxT) / 1000);
    lastFxT = now;
    var W = fxCanvas.width, H = fxCanvas.height, s = FXDPR;
    fx.setTransform(1, 0, 0, 1, 0, 0);
    fx.clearRect(0, 0, W, H);

    // lighting wash (eases toward the trial-driven target)
    for (var k = 0; k < 3; k++) washNow[k] = lerp(washNow[k], washTarget[k], 0.03);
    washANow = lerp(washANow, washA, 0.03);
    var flick = isCh(currentChapter, 'cerberus') || isCh(currentChapter, 'hades') || (!IS_GREEK && currentChapter === CI_LAST)
      ? 0.75 + 0.25 * (Math.sin(now * 0.011) * 0.5 + Math.sin(now * 0.027 + 1.3) * 0.3 + Math.sin(now * 0.061) * 0.2)
      : 0.9 + 0.1 * Math.sin(now * 0.0015);
    var boost = isCh(currentChapter, 'zeus') ? charge.v * 0.25 : 0;
    var wg = fx.createRadialGradient(W * 0.5, H * 0.62, 0, W * 0.5, H * 0.62, Math.max(W, H) * 0.7);
    var rgb = Math.round(washNow[0]) + ',' + Math.round(washNow[1]) + ',' + Math.round(washNow[2]);
    wg.addColorStop(0, 'rgba(' + rgb + ',' + ((washANow + boost) * flick).toFixed(3) + ')');
    wg.addColorStop(1, 'rgba(' + rgb + ',0)');
    fx.fillStyle = wg;
    fx.fillRect(0, 0, W, H);

    // population control toward chapter mix
    var mix = chapterMix(currentChapter);
    var counts = { ember: 0, ash: 0, mote: 0, mist: 0, snow: 0, petal: 0 };
    for (var i = 0; i < particles.length; i++) if (!particles[i].melt) counts[particles[i].type]++;
    PTYPES.forEach(function (t) {
      var target = Math.round((mix[t] || 0) * CAP);
      var tries = t === 'snow' ? 3 : 1; // a blizzard fills in quickly
      for (var n = 0; n < tries; n++) if (counts[t] < target && Math.random() < 0.6) { spawn(t, mix, t === 'mote'); counts[t]++; }
    });
    var gust = 1 + 0.45 * Math.sin(now * 0.0005) + 0.2 * Math.sin(now * 0.0017);

    var push = clamp(scrollVel, -40, 40);
    var t = now / 1000;
    for (var j = particles.length - 1; j >= 0; j--) {
      var p = particles[j];
      p.life += dt;
      var target2 = Math.round((mix[p.type] || 0) * CAP);
      if (counts[p.type] > target2 && Math.random() < 0.02) { p.max = Math.min(p.max, p.life + 1); counts[p.type]--; }
      var wob = p.rain ? 0 : Math.sin(t * 1.7 + p.seed) * (p.type === 'ember' ? 18 : 6);
      if (p.melt) { // snow melting into the Styx mist: slows, swells, fades
        p.melt += dt;
        p.vx *= 0.96; p.vy *= 0.93; p.size += dt * 6;
        if (p.melt > 1.4) { particles.splice(j, 1); continue; }
      }
      p.x += (p.vx * (p.type === 'snow' && !p.melt ? gust : 1) + wob) * dt;
      p.y += (p.vy - push * (p.type === 'mist' ? 0.5 : 3)) * dt;
      var fade = Math.min(1, p.life / (p.rain ? 0.2 : 1.2)) * Math.min(1, (p.max - p.life) / (p.rain ? 0.3 : 1.5));
      if (p.melt) fade *= 1 - p.melt / 1.4;
      if (p.life > p.max || p.y < -60 || p.y > VH + 80 || p.x > VW + 400 || p.x < -500) {
        particles.splice(j, 1); continue;
      }
      if (fade <= 0) continue;
      if (p.type === 'mist') {
        fx.globalCompositeOperation = 'source-over';
        fx.globalAlpha = (p.color === 'teal' ? 0.14 : 0.09) * fade;
        var sz = p.size * s;
        fx.drawImage(mistSprite, p.x * s - sz / 2, p.y * s - sz / 2, sz, sz * 0.5);
      } else if (p.type === 'snow') {
        fx.globalCompositeOperation = 'source-over';
        fx.globalAlpha = clamp((p.near ? 0.38 : 0.82) * fade, 0, 1);
        var ds = p.size * s * 3;
        fx.drawImage(sprite('snow'), p.x * s - ds / 2, p.y * s - ds / 2, ds, ds);
      } else if (p.type === 'petal') {
        fx.globalCompositeOperation = 'source-over';
        fx.globalAlpha = clamp(0.8 * fade, 0, 1);
        var pc = PALETTE[p.color] || PALETTE.petal;
        p.spin += p.spinV * dt;
        fx.fillStyle = 'rgb(' + pc.join(',') + ')';
        fx.save(); fx.translate(p.x * s, p.y * s); fx.rotate(p.spin);
        fx.beginPath(); fx.ellipse(0, 0, p.size * s, p.size * s * (0.35 + 0.3 * Math.abs(Math.sin(t * 2 + p.seed))), 0, 0, 6.2832); fx.fill();
        fx.restore();
      } else if (p.type === 'ash') {
        fx.globalCompositeOperation = 'source-over';
        if (p.rain) {
          fx.globalAlpha = 0.28 * fade;
          fx.fillStyle = 'rgb(170,185,205)';
          fx.fillRect(p.x * s, p.y * s, 1 * s, 14 * s);
        } else {
          fx.globalAlpha = 0.5 * fade;
          fx.fillStyle = 'rgb(160,160,165)';
          fx.fillRect(p.x * s, p.y * s, p.size * s, p.size * s * 0.6);
        }
      } else {
        fx.globalCompositeOperation = 'lighter';
        var fl = p.type === 'ember' ? 0.6 + 0.4 * Math.sin(t * 13 + p.seed * 3) : 0.5 + 0.5 * Math.sin(t * 2 + p.seed);
        fx.globalAlpha = clamp(fade * fl, 0, 1);
        var d = p.size * s * (p.type === 'ember' ? 4 : 3);
        fx.drawImage(sprite(p.color), p.x * s - d / 2, p.y * s - d / 2, d, d);
      }
    }
    fx.globalAlpha = 1;
    fx.globalCompositeOperation = 'source-over';

    // distant lightning keeps Olympus alive (stronger once you have called the bolt)
    if (isCh(currentChapter, 'zeus') && !RM && !gate.locked) {
      ambientBoltT -= dt;
      if (ambientBoltT <= 0) {
        ambientBoltT = state.zeus ? rand(2.2, 4.5) : rand(4.5, 8);
        var bx = Math.random() < 0.5 ? rand(VW * 0.05, VW * 0.3) : rand(VW * 0.7, VW * 0.95);
        spawnBolt(bx, -20, bx + rand(-120, 120), VH * rand(0.35, 0.6), state.zeus ? 0.45 : 0.25);
      }
    }
    drawBolts(dt);
  }

  /* ------------------------------------------------------------------ *
   * Scroll engine: Lenis + ScrollTrigger (graceful native fallback)
   * ------------------------------------------------------------------ */
  var lenis = null;
  var st = null;
  if (HAS_LENIS && !RM) {
    try {
      lenis = new window.Lenis({ lerp: 0.075, smoothWheel: true, syncTouch: true, syncTouchLerp: 0.075, wheelMultiplier: 0.9, touchMultiplier: 1.3 });
    } catch (e) { lenis = null; }
  }
  if (HAS_ST) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    st = window.ScrollTrigger.create({
      trigger: '#track', start: 'top top', end: 'bottom bottom',
      onUpdate: function (self) { scrollVel = self.getVelocity() / 100; }
    });
    if (lenis) lenis.on('scroll', window.ScrollTrigger.update);
  }
  function maxScroll() { return Math.max(1, document.documentElement.scrollHeight - window.innerHeight); }
  function getProgress() { return clamp(window.scrollY / maxScroll(), 0, 1); }
  function prefetchFor(p) {
    var ci = chapterAt(p);
    if (CHAPTERS[ci].seq) enqueueChapter(ci, Math.round(chapterFrame(ci, p) * (FRAMES - 1)), true);
    if (ci >= CI_FIN) loadFinaleAssets();
    pump();
  }
  function scrollToProgress(p, instant) {
    nativeHoldY = null;
    if (!gate.locked && !gate.pendingLock && p > 0 && p < journeyTop()) p = journeyTop();
    else if (!gate.locked && !gate.pendingLock && p <= 0) p = journeyTop();
    if (typeof guide !== 'undefined' && guide) cancelGuide();
    if (typeof finLock !== 'undefined') releaseFinLock(true);
    var y = p * maxScroll();
    if (p >= PULL_END && typeof finishFinale === 'function') finishFinale(); // rail / "Skip to Episodes" land on the finished web
    decTargetP = instant ? null : p;
    prefetchFor(p);
    if (lenis) lenis.scrollTo(y, { duration: instant ? 0 : Math.min(3.2, 1.2 + Math.abs(getProgress() - p) * 3), immediate: !!instant, force: true, easing: function (t) { return 1 - Math.pow(1 - t, 4); } });
    else window.scrollTo({ top: y, behavior: instant || RM ? 'auto' : 'smooth' });
  }
  var JUMPS = [0];
  for (var jb = 1; jb < CI.web; jb++) JUMPS.push(BOUNDS[jb] + (BOUNDS[jb + 1] - BOUNDS[jb]) * 0.46);
  JUMPS.push(1);

  if (!st) {
    var lastY = window.scrollY;
    window.addEventListener('scroll', function () { scrollVel = (window.scrollY - lastY) * 0.6; lastY = window.scrollY; }, { passive: true });
  }

  /* ------------------------------------------------------------------ *
   * The Realm Gate: lock, choices, the work-in-progress message, entry
   * ------------------------------------------------------------------ */
  function lockGate() {
    gate.locked = true;
    gate.pendingLock = false;
    body.classList.add('gate-locked');
    if (lenis) lenis.stop();
    document.documentElement.style.overflow = 'hidden';
  }
  function unlockGate() {
    gate.locked = false;
    body.classList.remove('gate-locked');
    document.documentElement.style.overflow = '';
    if (lenis) lenis.start();
  }
  var hintEl = $('#gateHint');
  var nudgeT = 0;
  function nudgeGate() {
    var now = performance.now();
    if (now - nudgeT < 900 || gate.entering) return;
    nudgeT = now;
    hintEl.classList.remove('is-nudge'); void hintEl.offsetWidth; hintEl.classList.add('is-nudge');
    portalBtns[FLY].classList.remove('is-beckon'); void portalBtns[FLY].offsetWidth; portalBtns[FLY].classList.add('is-beckon');
  }
  window.addEventListener('wheel', function (e) {
    if (gate.pendingLock && e.deltaY > 0) gate.pendingLock = false;
    if (gate.locked && modal.hidden && forge.hidden) nudgeGate();
  }, { passive: true });
  window.addEventListener('touchmove', function () { if (gate.locked && modal.hidden && forge.hidden) nudgeGate(); }, { passive: true });

  function realmIndex(realm) { for (var i = 0; i < PORTALS.length; i++) if (PORTALS[i].realm === realm) return i; return -1; }
  portalBtns.forEach(function (b, i) {
    b.addEventListener('mouseenter', function () { gate.hover = i; warmIntent(b); if (i === FLY) prefetchZeus(); });
    b.addEventListener('mouseleave', function () { if (gate.hover === i) gate.hover = -1; });
    b.addEventListener('focus', function () {
      var kb = true;
      try { kb = b.matches(':focus-visible'); } catch (e) {}
      if (kb || gateCompact) gate.focus = i;
      warmIntent(b);
      if (i === FLY) prefetchZeus();
    });
    b.addEventListener('blur', function () { if (gate.focus === i) gate.focus = -1; });
    b.addEventListener('click', function () {
      audio.unlockSfx();
      var realm = b.getAttribute('data-realm');
      if (gateCompact) gate.focus = i;
      if (realm === RLM.id) enterRealm(JUMPS[1]);
      else if (window.ISM_REALMS[realm] && window.ISM_REALMS[realm].open) switchRealm(realm);
      else openForge(i);
    });
  });
  // the visitor's remembered realm: its gate glows softly, and "Continue to <Realm>" enters it in one click
  var contBtn = $('#gateContinue');
  function syncDefault() {
    var d = window.ISM_DEFAULT_REALM, ok = !!(d && window.ISM_REALMS[d] && window.ISM_REALMS[d].open);
    PORTALS.forEach(function (pt, i) {
      pt.rec = ok && pt.realm === d ? 1 : 0;
      if (portalBtns[i]) portalBtns[i].classList.toggle('is-default', !!pt.rec);
    });
    if (contBtn) {
      var show = ok && d === RLM.id;      // this page's engine is the remembered realm's: entering needs no reload
      contBtn.hidden = !show;
      if (show) { var nm = $('.gate__continue-name', contBtn); if (nm) nm.textContent = window.ISM_REALMS[d].name; }
    }
    needsRender = true;
  }
  window.ISM_DEFAULT_CHANGED = syncDefault;
  if (contBtn) contBtn.addEventListener('click', function () {
    audio.unlockSfx();
    if (!gate.entering && gate.locked) enterRealm(JUMPS[1]);
  });
  syncDefault();
  // hovering / focusing a gate is intent: that realm's first scenes start downloading (only them)
  function warmIntent(b) { var r = b.getAttribute('data-realm'); if (window.ISM_PRELOAD && window.ISM_REALMS[r] && window.ISM_REALMS[r].open) window.ISM_PRELOAD.warmRealm(r); }
  var zeusPrefetched = false;
  function prefetchZeus() {
    if (zeusPrefetched) return;
    var P = window.ISM_PRELOAD;
    if (P && P.active && !P.realmReady(RLM.id)) return;   // still downloading: the preloader owns those files; warmed when ready
    zeusPrefetched = true; warmJourney();
  }

  // work-in-progress realms
  var forge = $('#forge'), forgeClose = $('#forgeClose'), forgeLast = null;
  function openForge(i) {
    var pt = PORTALS[i];
    forgeLast = document.activeElement;
    $('#forgeRealm').textContent = pt.name;
    $('.forge__panel', forge).style.setProperty('--realm', 'rgb(' + pt.rgb.join(',') + ')');
    forge.hidden = false;
    forge.classList.remove('is-closing');
    pt.seal = 1;
    audio.sealed();
    shake();
    setTimeout(function () { forgeClose.focus(); }, 60);
  }
  function closeForge() {
    if (forge.hidden || forge.classList.contains('is-closing')) return;
    forge.classList.add('is-closing');
    setTimeout(function () {
      forge.hidden = true;
      forge.classList.remove('is-closing');
      if (forgeLast && forgeLast.focus) forgeLast.focus();
    }, 380);
  }
  $$('[data-forge-close]', forge).forEach(function (el) { el.addEventListener('click', closeForge); });
  $('.forge__panel', forge).addEventListener('click', function (e) {
    // the whole panel dismisses on click, except its TikTok link
    if (!e.target.closest('a')) closeForge();
  });

  // fly through this realm's portal, flare, and land in the journey
  var warp = $('#warp');
  // another open realm: flare under the portal light, then reload the page into that realm's config
  function switchRealm(id) {
    if (gate.entering || !window.ISM_REALMS[id] || !window.ISM_REALMS[id].open || id === RLM.id) return;
    var cfgTo = window.ISM_REALMS[id];
    gate.entering = true;
    if (!forge.hidden) forge.hidden = true;
    audio.unlockSfx();
    // the chosen realm's first scenes download behind the opening (they land in the persistent cache, which the realm's own
    // page then reads); if they aren't in yet when the opening ends, the progress ring waits for them on the end frame
    if (window.ISM_PRELOAD) window.ISM_PRELOAD.loadRealm(id);
    if (hasOpening(cfgTo)) {
      // play the target realm's opening right here: this page's current #scene (gate or journey) is the departing picture and
      // the target realm's exact landing frame (single image, preloaded by the opening) is what opens up underneath
      var land = landingFor(cfgTo);
      var ok = window.ISM_OPENINGS.play({
        realm: id, type: cfgTo.opening, scene: sceneCanvas, host: stage, after: sceneCanvas, audio: audio,
        landing: land, impact: impactPoint(id), compact: gateCompact, reduced: RM,
        awaitReady: function (cb) { awaitRealm(id, cb, true); },
        onImpact: function () { body.classList.add('is-entering'); },
        onLand: function (done, info) {
          if (window.ISM_REMEMBER_REALM) window.ISM_REMEMBER_REALM(id, true);
          var bestU = land.urls[land.fa >= 0.5 && land.urls[1] ? 1 : 0];
          var landData = '';
          try {
            var srcCv = $('.ism-open__gl') || $('.ism-open canvas');
            if (srcCv && srcCv.width > 0 && srcCv.height > 0) {
              var tw = Math.min(480, srcCv.width), th = Math.max(1, Math.round(tw * srcCv.height / srcCv.width));
              var tc = document.createElement('canvas'); tc.width = tw; tc.height = th;
              tc.getContext('2d').drawImage(srcCv, 0, 0, tw, th);
              landData = tc.toDataURL('image/jpeg', 0.72);
            }
          } catch (e) {}
          var extra = { opened: true, landP: land.p, landImg: bestU, landData: landData, landW: info && info.w || 1600, landH: info && info.h || 900, landS: land.scale, landF: land.focal, landBox: land.box, landBand: land.band, landPad: land.pad, landOff: land.off ? 1 : 0 };
          if (window.ISM_GO_REALM) window.ISM_GO_REALM(id, '', extra);
          else window.location.href = window.ISM_REALM_URL ? window.ISM_REALM_URL(id) : 'index.html?realm=' + id;
          // the page unloads: the overlay (= the landing frame) stays up until the new document paints the same frame
        }
      });
      if (ok) return;
    }
    body.classList.add('is-entering');
    audio.whoosh();
    var calm = RM;
    setTimeout(function () { warp.classList.add('is-on'); }, calm ? 0 : 250);
    setTimeout(function () { warp.classList.add('is-white'); }, calm ? 120 : 700);
    setTimeout(function () {
      awaitRealm(id, function () {
        if (window.ISM_REMEMBER_REALM) window.ISM_REMEMBER_REALM(id, true);
        if (window.ISM_GO_REALM) window.ISM_GO_REALM(id);
        else window.location.href = window.ISM_REALM_URL ? window.ISM_REALM_URL(id) : 'index.html?realm=' + id;
      });
    }, calm ? 260 : 1000);
  }

  /* ---- realm openings (openings.js): exact landing frame + where the opening strikes ---- */
  function hasOpening(cfg) { return !!(window.ISM_OPENINGS && cfg && cfg.opening && window.ISM_OPENINGS.has(cfg.opening) && window.gsap); }
  // The frame #scene shows when the visitor lands in a realm (enterRealm(JUMPS[1]) = restAt(1) = BOUNDS[1] + (BOUNDS[2] - BOUNDS[1]) * .46),
  // computed for ANY realm config from its own chapter spans, with this engine's chapterFrame / camera-scale rules.
  function landingFor(cfg, p0) {
    var same = cfg.id === RLM.id, p, t;
    if (same) {
      p = p0 != null ? p0 : (guidedOn() ? restAt(1) : JUMPS[1]);
      t = chapterFrame(1, p);
    } else {
      var sp = cfg.spans, sum = sp.reduce(function (a, b) { return a + b; }, 0), B = [0];
      sp.forEach(function (v, i) { B.push(i === sp.length - 1 ? 1 : B[i] + v / sum); });
      var wipe = 0.03 / sum;
      p = B[1] + (B[2] - B[1]) * 0.46;
      t = range(p, B[1] - wipe / 2, B[2] + wipe / 2);
    }
    var ch = cfg.chapters[1], ff = t * (FRAMES - 1), i0 = Math.floor(ff), fa = ff - i0;
    if (i0 >= FRAMES - 1) { i0 = FRAMES - 1; fa = 0; }
    var scale = 1;
    if (!RM) scale = ch.key === 'zeus' ? 1.02 + t * 0.04 : (ch.cam ? ch.cam[0] + t * ch.cam[1] : 1);
    var urls = [framePath(ch.seq, i0)];
    if (fa > 0.002 && i0 + 1 <= FRAMES - 1) urls.push(framePath(ch.seq, i0 + 1));
    // the subject crop for this exact frame, so openings.js bakes / realm-boot.js paints the SAME picture (ISM_FOCAL.plan on both sides)
    var fo = (cfg.focus && cfg.focus[ch.seq]) || ch.focus || null, bx = FOC ? FOC.frameBox(ch.seq, t, ch.still ? 'assets/desktop/scene-' + ch.still + '.webp' : null, fo) : null;
    return { realm: cfg.id, key: ch.key, p: p, t: t, ff: ff, i0: i0, fa: urls.length > 1 ? fa : 0, scale: scale, focal: ch.focal, urls: urls,
      box: bx ? [bx.x0, bx.y0, bx.x1, bx.y1, bx.cx, bx.cy] : null, band: fo && fo.band || null, pad: fo && fo.pad != null ? fo.pad : null, off: !!(fo && fo.off) };
  }
  // where the strike lands, in CSS px: the realm's portal while the gate is showing, else the middle of the screen
  function impactPoint(id) {
    if (gate.locked) {
      var i = realmIndex(id), b = i >= 0 ? portalBtns[i] : null;
      if (b) { var r = b.getBoundingClientRect(); if (r.width > 4) return { x: r.left + r.width / 2, y: r.top + r.height * 0.5 }; }
    }
    return { x: VW * 0.5, y: VH * 0.5 };
  }
  // calls cb once #scene really holds the realm's first scene (decoded), then after two painted frames
  function whenSceneShows(cb, maxMs) {
    var t0 = performance.now();
    (function poll() {
      if (chapterReady(1) || performance.now() - t0 > (maxMs || 4000)) {
        needsRender = true;
        requestAnimationFrame(function () { requestAnimationFrame(cb); });
      } else setTimeout(poll, 50);
    })();
  }

  /* ---- realm progress ring: shown over the flare only if a chosen realm's first scenes aren't stored when the transition ends ---- */
  var ringEl = null, ringTimer = 0;
  function ringBuild() {
    if (ringEl) return ringEl;
    var e = document.createElement('div');
    e.className = 'realm-ring';
    e.setAttribute('role', 'status');
    e.setAttribute('aria-live', 'polite');
    e.innerHTML = '<div class="realm-ring__inner">' +
      '<svg class="realm-ring__svg" viewBox="0 0 120 120" aria-hidden="true"><circle class="realm-ring__track" cx="60" cy="60" r="52"/><circle class="realm-ring__arc" cx="60" cy="60" r="52" pathLength="100"/></svg>' +
      '<span class="realm-ring__pct" id="realmRingPct">0%</span></div>' +
      '<p class="realm-ring__line" id="realmRingLine"></p><p class="realm-ring__mb" id="realmRingMb"></p>';
    document.body.appendChild(e);
    ringEl = e;
    return e;
  }
  function awaitRealm(id, done, over) {
    var P = window.ISM_PRELOAD;
    if (!P || !P.active || P.realmReady(id)) { done(); return; }
    var cfg = window.ISM_REALMS[id] || {}, pt = PORTALS[realmIndex(id)] || { rgb: [233, 201, 135] };
    var e = ringBuild();
    e.classList.toggle('realm-ring--over', !!over);   // over an opening's end frame: the picture stays visible behind the ring
    e.style.setProperty('--ring', 'rgb(' + pt.rgb.join(',') + ')');
    $('#realmRingLine').textContent = 'Opening the ' + (cfg.name || '') + ' realm';
    e.classList.add('is-on');
    var t0 = performance.now(), arc = $('.realm-ring__arc', e), pctEl = $('#realmRingPct'), mbEl = $('#realmRingMb');
    var shownP = 0, finished = false;
    function finish() {
      if (finished) return; finished = true;
      clearInterval(ringTimer);
      arc.style.strokeDashoffset = 0; pctEl.textContent = '100%';
      setTimeout(function () { e.classList.remove('is-on'); done(); }, RM ? 80 : 320);
    }
    ringTimer = setInterval(function () {
      var st = P.stats().realms[id] || {};
      var p = P.realmProgress(id);
      shownP = Math.max(shownP, p);
      arc.style.strokeDashoffset = (100 - shownP * 100).toFixed(1);
      pctEl.textContent = Math.floor(shownP * 100) + '%';
      if (st.firstBytes) mbEl.textContent = (Math.min(st.firstLoaded, st.firstBytes) / 1e6).toFixed(1) + ' / ' + (st.firstBytes / 1e6).toFixed(1) + ' MB';
      if (P.realmReady(id) || performance.now() - t0 > 120000) finish();   // never hold forever: a stalled network falls back to on-demand loading
    }, 120);
  }
  function enterRealm(targetP) {
    if (gate.entering) return;
    if (targetP == null) targetP = JUMPS[1];
    if (guidedOn() && targetP === JUMPS[1]) targetP = restAt(1);
    if (window.ISM_REMEMBER_REALM) window.ISM_REMEMBER_REALM(RLM.id, true);
    else try { localStorage.setItem('ism-realm', 'greek'); localStorage.setItem('ism-realm-active', '1'); } catch (e) {}
    gate.entering = true;
    gate.pendingLock = false;
    decTargetP = targetP; // decode the landing frames during the opening / fly-through
    prefetchFor(targetP);
    audio.unlockSfx();
    if (hasOpening(RLM)) {
      // data-driven realm opening (openings.js), played in place: the live gate frame breaks open onto the exact landing frame
      if (window.ISM_PRELOAD) window.ISM_PRELOAD.loadRealm(RLM.id, warmJourney); else warmJourney();
      var okOpen = window.ISM_OPENINGS.play({
        realm: RLM.id, type: RLM.opening, scene: sceneCanvas, host: stage, after: sceneCanvas, audio: audio,
        landing: landingFor(RLM, targetP), impact: impactPoint(RLM.id), compact: gateCompact, reduced: RM,
        awaitReady: function (cb) { awaitRealm(RLM.id, cb, true); },
        onImpact: function () { body.classList.add('is-entering'); },
        // still under the overlay: open the journey at the landing progress, so the hand-off is just the overlay clearing
        onLand: function (done) {
          if (RLM.pageTitle) document.title = RLM.pageTitle;
          unlockGate();
          scrollToProgress(targetP, true);
          if (!lenis) window.scrollTo(0, targetP * maxScroll());
          smoothP = targetP;
          gate.fly = 0; gate.flying = false;
          updateDom(targetP);
          render(targetP);
          whenSceneShows(function () { render(targetP); done(); });
        },
        onEnd: function () {
          body.classList.remove('is-entering');
          gate.entering = false;
          var first = $('.ch[data-key="' + ROLE.first + '"] .preview');
          if (document.activeElement && document.activeElement.classList.contains('portal') && first && chapterAt(targetP) === CI_FIRST) first.focus({ preventScroll: true });
        },
        onReveal: function () { applyGrade(CI_FIRST); }   // start the colour grade easing to the first scene while it is being revealed
      });
      if (okOpen) return;
    }
    body.classList.add('is-entering');
    audio.whoosh();
    var calm = RM;
    // this realm's first scenes load behind the fly-through; once they are stored the engine reads them from the cache
    if (window.ISM_PRELOAD) window.ISM_PRELOAD.loadRealm(RLM.id, warmJourney);
    else warmJourney();
    gate.flying = true;
    gate.flyStart = performance.now();
    gate.flyDur = calm ? 700 : 1500;
    var t1 = calm ? 200 : 850, t2 = calm ? 700 : 1950, t3 = calm ? 950 : 2300;
    setTimeout(function () { warp.classList.add('is-on'); }, t1);
    setTimeout(function () { warp.classList.add('is-white'); audio.chime(0); }, t2);
    setTimeout(function () { awaitRealm(RLM.id, openJourney); }, t3);
    function openJourney() {
      // under cover of the flare: open the journey and land on the target
      if (RLM.pageTitle) document.title = RLM.pageTitle;
      unlockGate();
      scrollToProgress(targetP, true);
      if (!lenis) window.scrollTo(0, targetP * maxScroll());
      smoothP = targetP;
      gate.fly = 0; gate.flying = false;
      updateDom(targetP);
      render(targetP);
      warp.classList.add('is-out');
      if (IS_GREEK && isCh(chapterAt(targetP), 'zeus') && !calm) {
        setTimeout(function () { spawnBolt(VW * 0.62, -20, VW * 0.5, VH * 0.6, 1); flash('rgba(190,215,255,.6)'); audio.thunder(); }, 380);
      }
      setTimeout(function () {
        warp.classList.remove('is-on', 'is-white', 'is-out');
        body.classList.remove('is-entering');
        gate.entering = false;
        var first = $('.ch[data-key="' + ROLE.first + '"] .preview');
        if (document.activeElement && document.activeElement.classList.contains('portal') && first && chapterAt(targetP) === CI_FIRST) first.focus({ preventScroll: true });
      }, calm ? 500 : 1250);
    }
  }

  function goGate() {
    if (gate.entering) return;
    if (!forge.hidden) closeForge();
    if (gate.locked) return;
    cancelGuide();
    releaseFinLock(true);
    if (window.ISM_REMEMBER_REALM) window.ISM_REMEMBER_REALM(RLM.id, false);
    else try { localStorage.setItem('ism-realm-active', '0'); } catch (e) {}
    if (window.ISM_GATE_TITLE) document.title = window.ISM_GATE_TITLE;
    try { if (/[?&]realm=/.test(location.search) && history.replaceState) history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
    if (cut.on) { cutClearTimers(); cut.on = false; cut.phase = 0; if (cut.el) cut.el.classList.remove('is-on', 'is-out'); body.classList.remove('v2-cutting'); }
    if (lenis) { lenis.start(); lenis.scrollTo(0, { immediate: true, force: true }); }
    window.scrollTo(0, 0);
    smoothP = 0; decTargetP = null;
    lockGate(); updateDom(0); needsRender = true;
  }
  // data-jump holds a chapter KEY ("styx"), resolved to its current index
  function jumpIndex(el) {
    if (el._ci != null) return el._ci;
    var v = el.getAttribute('data-jump');
    el._ci = /^[0-9]+$/.test(v) ? +v : (CI[v] != null ? CI[v] : 0);
    return el._ci;
  }
  function navTo(ci) {
    if (ci === 0) { goGate(); return; }
    var dest = guidedOn() ? restAt(ci) : JUMPS[ci];
    if (gate.locked) { enterRealm(dest); return; }
    smokeJump(dest);
  }

  /* ---- v2 smoke cut: chapter jumps billow ash over the stage, land instantly underneath, then clear.
     No intermediate chapter, lore or title is ever drawn; the destination title writes itself in as the smoke thins. */
  var CUT_IN = RM ? 170 : 440, CUT_WAIT = 600, CUT_OUT = RM ? 240 : 520;
  var cut = { on: false, phase: 0, p: 0, t: 0, timer: 0, raf: 0, el: null };
  function cutEl() {
    if (cut.el) return cut.el;
    var e = document.createElement('div');
    e.className = 'v2-smoke' + (RM ? ' is-rm' : '');
    e.setAttribute('aria-hidden', 'true');
    e.innerHTML = '<b></b><i></i><i></i><i></i><i></i><i></i><i></i><i></i>';
    stage.appendChild(e);
    cut.el = e; return e;
  }
  function cutFrameReady(p) {
    var ci = chapterAt(p), ch = CHAPTERS[ci];
    if (p >= PULL_END - 0.001 || ci >= CI.web) return !!(STILLS[FATES_BG] && STILLS[FATES_BG].bm) || !FATES_BG;
    if (!ch.seq || !SEQS[ch.seq]) return true;
    var j = nearestBmIdx(ch.seq, Math.round(chapterFrame(ci, p) * (FRAMES - 1)));
    return j >= 0 && Math.abs(j - Math.round(chapterFrame(ci, p) * (FRAMES - 1))) <= 1;
  }
  function cutClearTimers() { clearTimeout(cut.timer); cancelAnimationFrame(cut.raf); }
  function ciIsFinale(p) { return Math.abs(p - PULL_END) < 0.00001; }
  function smokeJump(p) {
    nativeHoldY = null;
    if (typeof guide !== 'undefined' && guide) cancelGuide();
    cut.finish = false;
    if (guidedOn() && p > 0) {
      // Normalize explicit chapter destinations to the corresponding rest point.
      var destCi = chapterAt(p);
      if (destCi >= 1 && (Math.abs(p - JUMPS[destCi]) < 0.00001)) p = restAt(destCi);
    }
    if (gate.locked || gate.entering) { scrollToProgress(p); return; }
    if (cut.on && cut.phase === 1) { cut.p = p; cutLand(); return; }   // already covered: just re-aim underneath
    if (typeof finLock !== 'undefined' && finLock !== null) releaseFinLock(true);   // the draw keeps running on its own clock
    cutClearTimers();
    var e = cutEl();
    cut.on = true; cut.phase = 0; cut.p = p;
    decTargetP = p; prefetchFor(p);                    // start decoding the destination while the smoke rises
    if (lenis) lenis.stop();
    body.classList.add('v2-cutting');
    if (window.ISMV2 && ISMV2.cutTitle) ISMV2.cutTitle(-1);
    e.classList.remove('is-out'); void e.offsetWidth; e.classList.add('is-on');
    cut.timer = setTimeout(cutLand, CUT_IN);
  }
  function cutLand() {
    cutClearTimers();
    cut.phase = 1;
    var p = cut.p;
    var playFinale = guidedOn() && !RM && ciIsFinale(p) && !cut.finish;
    var preFin = { s: fin.state, t: fin.t };
    scrollToProgress(p, true);
    // A guided jump to the finale plays it only if it has not started; a running or finished web is never restarted.
    if (playFinale && preFin.s !== 'done') { fin.state = preFin.s; fin.t = preFin.t; }
    if (!lenis) window.scrollTo(0, p * maxScroll());
    smoothP = p; decTargetP = p;
    var ci = chapterAt(p);
    if (window.ISMV2 && ISMV2.cutReset) ISMV2.cutReset();
    if (window.ISMV2 && ISMV2.cutTitle) ISMV2.cutTitle(ci, true);
    updateDom(p); needsRender = true;
    cut.t = performance.now();
    (function wait() {
      if (!cut.on || cut.phase !== 1) return;
      if (cutFrameReady(cut.p) || performance.now() - cut.t > CUT_WAIT) { cutClear(); return; }
      cut.raf = requestAnimationFrame(wait);
    })();
  }
  function cutClear() {
    cutClearTimers();
    cut.phase = 2;
    var e = cutEl();
    render(cut.p);
    e.classList.remove('is-on'); e.classList.add('is-out');
    if (window.ISMV2 && ISMV2.cutTitle) ISMV2.cutTitle(chapterAt(cut.p), false);
    if (lenis && !gate.locked && modal.hidden && forge.hidden && !wDrag && !(window.ISMGrimoire && ISMGrimoire.isOpen && ISMGrimoire.isOpen())) lenis.start();
    cut.timer = setTimeout(function () {
      cut.on = false; cut.phase = 0;
      e.classList.remove('is-out');
      body.classList.remove('v2-cutting');
    }, CUT_OUT);
  }

  /* ------------------------------------------------------------------ *
   * Per-frame DOM choreography
   * ------------------------------------------------------------------ */
  var lastP = -1;
  var revealedVerdict = false, revealedReel = false;
  function chapterLocal(ci, p) { return (p - BOUNDS[ci]) / (BOUNDS[ci + 1] - BOUNDS[ci]); }
  /* The finale web draws itself on a clock once the camera pull-back is done (not scrubbed by scroll).
   * fin.t runs 0..1 over FIN_DUR; any input, a jump to the finale, or reduced motion finishes it at once. */
  var FIN_DUR = 4800, PULL_DONE = 0.9985;
  var fin = { state: RM ? 'done' : 'idle', t: RM ? 1 : 0, start: 0 };
  function finishFinale() {
    fin.state = 'done'; fin.t = 1; needsRender = true;
    if (typeof finLock !== 'undefined') releaseFinLock(false);
    if (smoothP !== null) { updateDom(smoothP); lastP = smoothP; } // reel + caption, even if the scroll is standing still
  }
  /* ---- guided rest stops, finale glide and input lock ---- */
  if (typeof window.ISM_GUIDED !== 'boolean') {
    // Free scrolling is the default; guided rest stops are an opt-in setting.
    window.ISM_GUIDED = false;
    try { window.ISM_GUIDED = localStorage.getItem('ism-guided') === '1'; } catch (e) {}
  }
  var freeQuery = /(?:^|[?&])free=1(?:&|$)/.test(location.search);
  function guidedOn() { return window.ISM_GUIDED === true && !freeQuery; }
  function setGuided(on) {
    if (guide.on) cancelGuide();
    window.ISM_GUIDED = !!on;
    freeQuery = false;
    try { localStorage.setItem('ism-guided', on ? '1' : '0'); } catch (e) {}
    try {
      var u = new URL(location.href);
      if (u.searchParams.has('free')) { u.searchParams.delete('free'); history.replaceState(history.state, '', u.href); }
    } catch (e) {}
    guideGesture = false; guideAcc = 0; guideEnd = -10000;
    if (!gate.locked && !gate.entering && getProgress() < journeyTop()) {
      stopNow(journeyTop() * maxScroll()); smoothP = journeyTop(); updateDom(smoothP);
    }
    needsRender = true;
  }
  function restAt(ci) {
    if (ci >= CI.web) return PULL_END;
    ci = Math.max(1, ci);
    var local = ci === CI_LAST ? 0.52 : 0.46;
    return BOUNDS[ci] + (BOUNDS[ci + 1] - BOUNDS[ci]) * local;
  }
  function journeyTop() {
    return guidedOn() ? restAt(1) : BOUNDS[1] + (BOUNDS[2] - BOUNDS[1]) * 0.30;
  }
  var guide = { on: false, from: 0, to: 0, ci: 0, origin: 0, start: 0, dur: 0, kind: '' };
  var guideEnd = -10000, guideWheelT = -10000, guideWheelDir = 0, guideAcc = 0, guideGesture = false;
  var finLock = null;
  var touchGuide = null;
  function stopNow(y) {
    if (lenis) {
      lenis.scrollTo(y, { immediate: true, force: true });
      // Lenis skips a jump when its own target already matches, even if native scrolling moved the page.
      if (Math.abs(window.scrollY - Math.round(y)) > 1) {
        window.scrollTo(0, y);
        lenis.reset();
      }
    } else window.scrollTo(0, y);
  }
  function overlayOpen() {
    return !modal.hidden || !forge.hidden || body.classList.contains('ism-grim-open') ||
      !!(window.ISMGrimoire && ISMGrimoire.isOpen && ISMGrimoire.isOpen());
  }
  function closestEl(t, sel) {
    if (!t) return null;
    if (t.nodeType !== 1) t = t.parentElement;
    return t && t.closest ? t.closest(sel) : null;
  }
  function excluded(t) {
    return overlayOpen() || !!closestEl(t, '.ism-grim, .ism-nav__drawer, #modal, #forge, .reel__track, [data-lenis-prevent], input, textarea, select, [contenteditable="true"]');
  }
  function cancelGuide() {
    if (!guide || !guide.on) return;
    guide.on = false;
    guideEnd = performance.now();
    if (lenis) stopNow(window.scrollY);
    if (guide.fade) { guide.fade.remove(); guide.fade = null; }
  }
  function guideProgress(now) {
    var u = clamp((now - guide.start) / guide.dur, 0, 1);
    return guide.from + (guide.to - guide.from) * easeInOut(u);
  }
  function beginGuide(to, ci, kind) {
    var now = performance.now();
    nativeHoldY = null;
    var from = getProgress();
    var origin = guide.on ? guide.origin : chapterAt(from);
    guide.on = true; guide.from = from; guide.to = to; guide.ci = ci; guide.origin = origin;
    guide.start = now; guide.kind = kind || 'guided';
    var distance = Math.abs(to - from) / ((BOUNDS[2] - BOUNDS[1]));
    guide.dur = clamp(1600 + Math.max(0, distance - 1) * 400, 1600, 2400);
    if (kind === 'finale') guide.dur = 1600;
    decTargetP = null;
    if (RM) {
      var fade = document.createElement('div');
      fade.setAttribute('aria-hidden', 'true');
      fade.style.cssText = 'position:fixed;inset:0;background:#050507;opacity:0;z-index:80;pointer-events:none;transition:opacity .16s ease';
      document.body.appendChild(fade); guide.fade = fade;
      void fade.offsetWidth; fade.style.opacity = '1';
      guide.rmDone = false;
      decodeDestination(to);
      return;
    }
    guide.rmDone = false;
    if (lenis) lenis.scrollTo(to * maxScroll(), { duration: guide.dur / 1000, lerp: 0.075, lock: false, force: true, easing: easeInOut });
  }
  function decodeDestination(to) {
    planDecode(to, true);
  }
  function endGuide() {
    var g = guide;
    stopNow(g.to * maxScroll());
    smoothP = g.to;
    updateDom(smoothP);
    g.on = false; guideEnd = performance.now();
    needsRender = true;
    if (g.fade) {
      var f = g.fade; g.fade = null;
      render(smoothP);
      f.style.opacity = '0';
      setTimeout(function () { f.remove(); }, 220);
    }
  }
  function guideStep(dir) {
    var p = guide.on && !RM && performance.now() - lastUncancelable < 300 ? guideProgress(performance.now()) : (!guide.on && performance.now() - lastUncancelable < 50 ? controlledY / maxScroll() : getProgress());
    var candidates = [];
    for (var i = 1; i <= CI.web; i++) candidates.push(i);
    var dest = -1;
    if (guide.on) {
      if (guide.kind === 'finale' && dir < 0) { dest = CI_LAST; }
      else if (dir < 0 && guide.to > guide.from) {
        // Reverse a downward glide toward the rest point behind the current position.
        dest = -1;
        for (var j = candidates.length - 1; j >= 0; j--) {
          if (restAt(candidates[j]) <= p + 0.001) { dest = candidates[j]; break; }
        }
        if (dest < 0) dest = 1;
      } else return;
    } else if (dir < 0 && p > PULL_END + 0.0012) {
      // From anywhere in the completed finale, going back returns to Hades.
      dest = CI_LAST;
    } else if (dir > 0) {
      for (var a = 0; a < candidates.length; a++) if (restAt(candidates[a]) > p + 0.0012) { dest = candidates[a]; break; }
    } else {
      for (var b2 = candidates.length - 1; b2 >= 0; b2--) if (restAt(candidates[b2]) < p - 0.0012) { dest = candidates[b2]; break; }
    }
    if (dest < 0) return;
    beginGuide(restAt(dest), dest, dest === CI.web ? 'finale' : 'guided');
  }
  function acquireFinLock() {
    if (finLock !== null) return;
    var lp = getProgress();
    // Hold the settled finale start, unless the visitor dragged slightly beyond it.
    if (guide.on && guide.ci === CI.web) lp = PULL_END;
    else if (Math.abs(lp - PULL_END) < 0.003) lp = PULL_END;
    finLock = lp * maxScroll();
    stopNow(finLock);
  }
  function releaseFinLock(explicit) {
    if (finLock === null) return;
    var held = finLock;
    finLock = null;
    if (!explicit) {
      stopNow(held);
      controlledY = held;
      nativeHoldY = held;
      nativeHoldUntil = performance.now() + 300;
    } else nativeHoldY = null;
    if (!explicit) { finTail = true; guideEnd = performance.now(); guideGesture = true; guideWheelT = performance.now(); }
  }
  /* The lock only binds while the visitor is AT the finale. Scrolling up releases it (the draw keeps running on its
   * own clock); coming back down re-acquires it, without restarting, if the draw is still going. */
  var finUpT = -10000, finLeft = false;
  function finHeld() { return fin.state === 'running' && finLock !== null; }
  function finUpRelease() {
    finUpT = now_();
    finLeft = false;
    tap = null;
    releaseFinLock(true);
    freeCancel = true; finTail = false; nativeHoldY = null;
    guideGesture = false; guideAcc = 0; guideEnd = -10000;
  }
  function tickFinale(now, p) {
    if (fin.state === 'idle') {
      if (p >= PULL_END - 0.0005 && isCh(currentChapter, 'web') && !(guide.on && guide.ci === CI.web)) {
        fin.state = 'running'; fin.start = now; fin.t = 0; acquireFinLock();
      }
    } else if (fin.state === 'running') {
      fin.t = clamp((now - fin.start) / FIN_DUR, 0, 1);
      if (fin.t >= 1) { fin.state = 'done'; releaseFinLock(false); }
      else if (finLock === null) {
        // Away from the finale: the draw carries on untouched. Back at it: hold the lock again (never restart).
        if (p < PULL_END - 0.006) finLeft = true;
        if (p >= PULL_END - 0.0005 && isCh(currentChapter, 'web') && !guide.on && !cut.on &&
            (finLeft || now - finUpT > 600)) { acquireFinLock(); finLeft = false; }
      }
    }
  }
  function now_() { return performance.now(); }
  var tap = null;
  function finaleSkip(e) {
    if (!finHeld()) {   // only a deliberate skip on the finale itself; never from the scene it was left behind
      tap = null; return;
    }
    var interactive = closestEl(e.target, '.ism-settings, #reel, #modal');
    if (interactive) {
      // Keyboard activation of a reel card or the Follow link must use that control.
      if (e.type !== 'keydown' || e.key !== 'Escape' || closestEl(e.target, '#modal')) {
        tap = null; return;
      }
    }
    if (e.type === 'keydown') {
      if ((e.key === 'Escape' || e.key === 'Enter') && !overlayOpen()) {
        e.preventDefault(); e.stopPropagation(); finishFinale();
      }
      return;
    }
    if (e.type === 'pointerdown') {
      if (e.button !== 0) return;
      tap = { x: e.clientX, y: e.clientY, t: now_(), id: e.pointerId };
      return;
    }
    if (e.type === 'pointercancel') { tap = null; return; }
    if (e.type === 'pointerup' && tap) {
      var moved = Math.hypot(e.clientX - tap.x, e.clientY - tap.y);
      tap = null;
      if (moved < 12) finishFinale();
    }
  }
  ['pointerdown', 'pointerup', 'pointercancel', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, finaleSkip, { passive: false, capture: true });
  });
  // Chromium can deliver the remainder of a latched wheel gesture as non-cancelable events.
  // Restore the controlled position when that happens.
  var controlledY = 0, nativeHoldY = null, nativeHoldUntil = 0, lastUncancelable = -10000;
  function absorb(e) {
    if (e.type === 'wheel' && !e.cancelable && !guide.on) {
      var hold = finLock !== null ? finLock : nativeHoldY !== null ? nativeHoldY : controlledY;
      nativeHoldY = hold; nativeHoldUntil = performance.now() + 300;
      stopNow(hold);
    }
    if (e.cancelable) e.preventDefault();
    e.stopImmediatePropagation();
  }
  var freeDir = 0, freeCancel = false, finTail = false;
  window.addEventListener('pointerdown', function () {
    if (!finHeld()) nativeHoldY = null;
  }, { passive: true, capture: true });
  window.addEventListener('wheel', function (e) {
    if (e.ctrlKey) return;
    if (!e.cancelable && !gate.locked && !excluded(e.target)) lastUncancelable = performance.now();
    if (finHeld()) {
      if (overlayOpen()) return;
      if (closestEl(e.target, '#reelTrack') && (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey)) {
        e.stopImmediatePropagation(); return;
      }
      var fdy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
      if (fdy < -1 && Math.abs(e.deltaX) <= Math.abs(e.deltaY) && !e.shiftKey) {
        finUpRelease();          // scrolling up is always free: fall through to the normal handling below
      } else {
        guideWheelT = now_();
        absorb(e); return;       // downward input still cannot skip the draw
      }
    }
    if (gate.locked || gate.entering || gate.pendingLock || excluded(e.target)) return;
    if (cut.on) { if (guidedOn()) { guideGesture = true; guideAcc = 0; guideWheelT = now_(); absorb(e); } return; }
    var dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    var now = now_();
    freeDir = dy;
    if (finTail && fin.state !== 'running') {
      var tailGap = now_() - guideWheelT;
      guideWheelT = now_();
      if (tailGap < 300) { absorb(e); return; }
      finTail = false;
    }
    if (!guidedOn()) {
      if (guide.on) {
        absorb(e);
        if (dy < -2) { cancelGuide(); freeCancel = true; }
        return;
      }
      if (now - guideEnd < 300) { absorb(e); return; }
      // A downward gesture approaching the final boundary starts the automatic glide.
      var cur = getProgress(), start = BOUNDS[CI.web] - WIPE / 2;
      if (dy > 0 && cur < PULL_END - .001) {
        freeCancel = false;
        if (cur + dy * .9 / maxScroll() >= start) {
          absorb(e);
          beginGuide(PULL_END, CI.web, 'finale');
        }
      }
      return;
    }
    absorb(e);
    var dir = dy > 0 ? 1 : dy < 0 ? -1 : 0;
    var gap = now - guideWheelT;
    guideWheelT = now;
    if (!dir) return;
    if (guide.on) {
      if (dir < 0 && guide.to > guide.from) {
        guideAcc = guideAcc > 0 ? dy : guideAcc + dy;
        if (guideAcc <= -12) { guideAcc = 0; guideStep(-1); guideWheelDir = dir; }
      }
      return;
    }
    if (gap > 300) { guideGesture = false; guideAcc = 0; }
    if (now - guideEnd < 300 || guideGesture) return;
    guideAcc += dy;
    if (Math.abs(guideAcc) >= 8) {
      var d = guideAcc > 0 ? 1 : -1;
      guideAcc = 0; guideGesture = true; guideWheelDir = d;
      guideStep(d);
    }
  }, { passive: false, capture: true });

  var finaleReelTouch = null, finTouch = null;
  window.addEventListener('touchstart', function (e) {
    finTouch = null;
    finaleReelTouch = finHeld() && closestEl(e.target, '#reelTrack') && e.touches[0] ?
      { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    if (finHeld() && !overlayOpen()) {
      touchGuide = null;
      if (e.touches.length === 1) finTouch = { x: e.touches[0].clientX, y: e.touches[0].clientY, up: false, base: 0, y0: 0, lastY: e.touches[0].clientY, lastT: now_(), v: 0 };
      e.stopImmediatePropagation(); return;
    }
    if (!guidedOn() || gate.locked || gate.entering || excluded(e.target) || e.touches.length !== 1) { touchGuide = null; return; }
    // Keep trial dragging available.
    if (closestEl(e.target, '.aegis, .trident, .obol, #obol, #trident, [draggable="true"], .drop')) { touchGuide = null; return; }
    var t = e.touches[0];
    touchGuide = { x: t.clientX, y: t.clientY, used: guide.on || now_() - guideEnd < 300 };
    e.stopImmediatePropagation();
  }, { passive: false, capture: true });
  window.addEventListener('touchmove', function (e) {
    if (finTouch && finTouch.up) {
      // A swipe that began on the locked finale and went upward: we drive the scroll ourselves for this gesture.
      var ut = e.touches[0];
      if (ut) {
        var nt = now_(), dtm = nt - finTouch.lastT;
        if (dtm > 0) finTouch.v = finTouch.v * 0.6 + ((ut.clientY - finTouch.lastY) / dtm) * 0.4;
        finTouch.lastY = ut.clientY; finTouch.lastT = nt;
        if (!guidedOn()) stopNow(Math.max(0, finTouch.base - (ut.clientY - finTouch.y0)));
      }
      absorb(e); e.stopImmediatePropagation(); return;
    }
    if (finHeld() && !overlayOpen()) {
      var rt = e.touches[0];
      if (finaleReelTouch && rt && Math.abs(rt.clientX - finaleReelTouch.x) > Math.abs(rt.clientY - finaleReelTouch.y)) {
        e.stopImmediatePropagation(); return; // native horizontal scrolling in the episode reel
      }
      if (finTouch && rt && rt.clientY - finTouch.y > 10 && rt.clientY - finTouch.y > Math.abs(rt.clientX - finTouch.x)) {
        // finger travelling down = page scrolling up: release the lock right away
        finUpRelease();
        finTouch.up = true; finTouch.base = window.scrollY; finTouch.y0 = rt.clientY; finTouch.lastY = rt.clientY; finTouch.lastT = now_();
        if (guidedOn()) guideStep(-1);
        absorb(e); e.stopImmediatePropagation(); return;
      }
      absorb(e); return;
    }

    if (guide.on && !guidedOn() && touchGuide === null) return;
    if (!touchGuide) return;
    absorb(e);
    var t = e.touches[0]; if (!t) return;
    var dy = touchGuide.y - t.clientY, dx = touchGuide.x - t.clientX;
    if (guide.on && guide.to > guide.from && dy < -24 && Math.abs(dy) > Math.abs(dx)) {
      touchGuide.used = true; guideStep(-1);
    }
  }, { passive: false, capture: true });
  window.addEventListener('touchend', function (e) {
    if (finTouch) {
      var ft = finTouch; finTouch = null;
      if (ft.up) {
        e.stopImmediatePropagation();
        if (e.cancelable) e.preventDefault();   // a swipe is never a tap
        if (!guidedOn() && lenis && Math.abs(ft.v) > 0.05 && now_() - ft.lastT < 120) {
          var ty = Math.max(journeyTop() * maxScroll(), window.scrollY - ft.v * 320);
          lenis.scrollTo(ty, { duration: 0.9, lock: false, force: true, easing: function (t) { return 1 - Math.pow(1 - t, 3); } });
        }
        return;
      }
    }
    if (finHeld() && !overlayOpen()) { touchGuide = null; e.stopImmediatePropagation(); return; }
    if (!touchGuide) return;
    var t = e.changedTouches[0], stt = touchGuide; touchGuide = null;
    e.stopImmediatePropagation();
    if (!t || stt.used) return;
    var dy = stt.y - t.clientY, dx = stt.x - t.clientX;
    if (Math.abs(dy) >= 35 && Math.abs(dy) > Math.abs(dx) * 1.2) {
      guideStep(dy > 0 ? 1 : -1);
      // Prevent the browser from treating a swipe ending on a button as a tap.
      if (e.cancelable) e.preventDefault();
    }
  }, { passive: false, capture: true });
  window.addEventListener('touchcancel', function () { touchGuide = null; finTouch = null; }, { passive: true, capture: true });

  // Free-mode finale glide: an upward swipe cancels it.
  var freeTouchY = null;
  window.addEventListener('touchstart', function (e) { freeTouchY = e.touches[0] ? e.touches[0].clientY : null; }, { passive: true });
  window.addEventListener('touchmove', function (e) {
    if (!guidedOn() && guide.on && freeTouchY !== null && e.touches[0] && e.touches[0].clientY - freeTouchY > 12) {
      cancelGuide(); freeCancel = true;
    }
  }, { passive: true });

  window.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (gate.locked || gate.entering || gate.pendingLock || excluded(e.target)) return;
    var k = e.key;
    var down = k === 'ArrowDown' || k === 'PageDown' || k === ' ';
    var up = k === 'ArrowUp' || k === 'PageUp';
    if (k === ' ' && e.shiftKey) { down = false; up = true; }
    if (k === ' ' && closestEl(e.target, 'button, a, [role="button"], [role="slider"]')) return;
    if (finHeld()) {
      if (up || k === 'Home') finUpRelease();        // upward keys are free; handled below like any other scene
      else { if (down || k === ' ') absorb(e); return; }
    }
    if (k === 'Home') {
      absorb(e);
      if (guidedOn() || !RM) { if (guidedOn()) beginGuide(journeyTop(), 1, 'guided'); else scrollToProgress(journeyTop(), false); }
      else scrollToProgress(journeyTop(), true);
      return;
    }
    if (!guidedOn()) {
      if (guide.on && (up || down)) {
        absorb(e);
        if (up) { cancelGuide(); freeCancel = true; }
      } else if (down && getProgress() >= BOUNDS[CI_LAST] && getProgress() < PULL_END &&
                 getProgress() > BOUNDS[CI.web] - WIPE) {
        absorb(e); freeCancel = false; beginGuide(PULL_END, CI.web, 'finale');
      }
      return;
    }
    if (!down && !up) return;
    absorb(e);
    if (cut.on || e.repeat) return;
    if (guide.on) {
      if (up && guide.to > guide.from) guideStep(-1);
      return;
    }
    if (now_() - guideEnd < 300) return;
    guideStep(down ? 1 : -1);
  }, { passive: false, capture: true });

  function updateDom(p) {
    var ci = chapterAt(p);
    if (ci !== currentChapter) {
      currentChapter = ci;
      onChapterChange(ci);
    }

    var WEB_B = BOUNDS[CI.web];
    chEls.forEach(function (el, idx) {
      var lp = chapterLocal(idx, p);
      var o;
      if (idx === 0) o = 1 - range(p, 0.008, BOUNDS[1] - WIPE / 2);
      else if (idx === CI_LAST) o = range(lp, 0.1, 0.24) * (1 - range(p, WEB_B - WIPE / 2, WEB_B + 0.004));
      else if (isCh(idx, 'web')) o = range(p, WEB_B + 0.012, PULL_END);
      else o = range(lp, 0.08, 0.18) * (1 - range(lp, 0.9, 0.99));
      var os = o.toFixed(3);
      if (os !== el._o) { el.style.opacity = os; el._o = os; }
      var live = o > 0.02;
      if (live !== el.classList.contains('is-live')) el.classList.toggle('is-live', live);

      // word-by-word reveal
      var words = captionSets[idx];
      if (words && words.length && live) {
        // v2: the whole paragraph is readable as soon as the title has settled (title settles at lp ≈ 0.26)
        var a = idx === CI_LAST ? 0.1 : 0.08, b = idx === CI_LAST ? 0.22 : 0.2, r;
        if (isCh(idx, 'web')) r = Math.max(range(fin.t, 0.0, 0.25), range(p, WEB_B + 0.006, WEB_B + 0.026)) * words.length;
        else r = range(lp, a, b) * words.length;
        for (var w = 0; w < words.length; w++) {
          var on = w < r;
          if (on !== words[w].classList.contains('on')) words[w].classList.toggle('on', on);
        }
      }
    });

    // gate mist, styx mist (it starts rolling in as the Crossroads mist is swept into it)
    var SB = BOUNDS[CI_FOGA], CB = BOUNDS[CI_FOGB];
    var fogO = 0.5 * (1 - range(p, 0.005, BOUNDS[1])) + RLM.fogAmount * range(p, SB - 0.012, SB + 0.027) * (1 - range(p, CB - 0.027, CB));
    var fs = fogO.toFixed(3);
    if (fs !== fogEl._o) {
      fogEl.style.opacity = fs; fogEl._o = fs;
      // fully faded: take the three blurred, animated layers out of compositing altogether
      var fv = fogO > 0.0005 ? '' : 'hidden';
      if (fv !== fogEl._v) { fogEl.style.visibility = fv; fogEl._v = fv; }
    }

    stage.classList.toggle('in-finale', p > WEB_B - 0.009);
    stage.classList.toggle('at-gate', p < BOUNDS[1] - WIPE / 2);
    document.documentElement.classList.toggle('ism-at-gate', p < BOUNDS[1] - WIPE / 2);   // realm palettes apply only inside the journey, never on the Hall of Realms

    // drop target follows Charon's skiff
    var lpS = chapterLocal(CI.styx, p);
    var dropOn = isCh(ci, 'styx') && !state.obol && lpS > 0.16 && lpS < 0.92;
    dropEl.classList.toggle('is-on', dropOn);
    positionDrop();

    // verdict at Hades
    var lpH = IS_GREEK ? chapterLocal(CI.hades, p) : 0;
    if (lpH > 0.22 && lpH < 1.2 && !revealedVerdict) { revealedVerdict = true; inscribeVerdict(); }
    if (lpH < 0.05 && revealedVerdict) revealedVerdict = false;
    // reel in the finale
    var showReel = (fin.state === 'running' || fin.state === 'done') && p > WEB_B - WIPE;   // hidden again once scrolled back to the previous scene
    if (showReel && !revealedReel) { revealedReel = true; $('#reel').classList.add('is-in'); }
    if (!showReel && revealedReel) { revealedReel = false; $('#reel').classList.remove('is-in'); }

    // HUD
    var pb = 'scaleX(' + p.toFixed(4) + ')';
    if (pb !== progressBar._t) { progressBar.style.transform = pb; progressBar._t = pb; }
    var at = altitudeText(p);
    if (at !== hudDepth._t) { hudDepth.textContent = at; hudDepth._t = at; }
    skipBtn.classList.toggle('is-hidden', p > WEB_B + 0.035);
  }

  // Trial V — the Crossroads lives with the other trials (see TRIAL V — Hecate below).

  function altitudeText(p) {
    if (p < BOUNDS[1] - WIPE / 2) return 'Choose';
    if (p > BOUNDS[CI.web]) return 'All threads';
    // interpolate between chapter centres
    var pts = [];
    for (var i = 1; i <= LAST_SEQ; i++) pts.push([(BOUNDS[i] + BOUNDS[i + 1]) / 2, CHAPTERS[i].alt]);
    var alt = pts[0][1];
    if (p >= pts[pts.length - 1][0]) alt = pts[pts.length - 1][1];
    else for (var k = 0; k < pts.length - 1; k++) if (p >= pts[k][0] && p < pts[k + 1][0]) alt = lerp(pts[k][1], pts[k + 1][1], easeInOut(range(p, pts[k][0], pts[k + 1][0])));
    if (p < pts[0][0]) alt = pts[0][1];
    alt = Math.round(alt);
    return (alt > 0 ? '+' : alt < 0 ? '−' : '') + Math.abs(alt).toLocaleString('en-US') + ' m';
  }

  function positionDrop() {
    if (!styxXform) return;
    var t = styxXform.t || 0;
    var ix = 760 + 170 * t, iy = 700;
    var x = styxXform.x + ix * styxXform.s, y = styxXform.y + iy * styxXform.s;
    x = clamp(x, 70, VW - 70);
    y = clamp(y, 140, VH - 260);
    var dt = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
    if (dt !== dropEl._t) { dropEl.style.transform = dt; dropEl._t = dt; }
    dropEl._cx = x; dropEl._cy = y;
  }

  function loadThumbs(ci) {
    var el = chEls[ci];
    if (!el) return;
    $$('[data-thumb]', el).forEach(function (t) {
      if (t._set) return; t._set = true;
      t.style.backgroundImage = "url('" + t.getAttribute('data-thumb').replace('assets/desktop/', 'assets/thumbs/') + "')";
    });
  }

  function onChapterChange(ci) {
    var ch = CHAPTERS[ci];
    var prevKey = stage.getAttribute('data-key');
    hudNum.textContent = (ci < 10 ? '0' : '') + ci;
    hudName.textContent = ch.name;
    stage.setAttribute('data-ch', ci);
    stage.setAttribute('data-key', ch.key);
    railDots.forEach(function (d) {
      var i = jumpIndex(d);
      d.classList.toggle('is-active', i === ci); d.classList.toggle('is-done', i < ci);
      if (i === ci) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current');
    });
    if (ch.key === 'hecate' && prevKey !== 'hecate') { // the crossroads mist is already drifting when you arrive
      var nMist = Math.round(0.1 * CAP), mixW = chapterMix(ci);
      for (var sI = 0; sI < nMist; sI++) spawn(sI % 3 === 0 ? 'mist' : 'ember', mixW, true);
    }
    if (ch.key === 'styx' && prevKey === 'hecate') snowToMist();
    applyGrade(ci);
    if (HOOKS.onChapter) HOOKS.onChapter(ci, ch.key, prevKey);
    // loading priority: current chapter around the frame we're on, then the next one
    if (ch.seq) {
      var fi = ci === 0 ? 0 : Math.round(chapterFrame(ci, getProgress()) * (FRAMES - 1));
      enqueueChapter(ci, fi, true);
      if (!SEQS[ch.seq].ok[0] && ch.still) still(ch.still); // fallback still while frames arrive
    }
    // the gate looks ahead at nothing: a journey's files are only fetched once a realm has been chosen (warmJourney)
    var gateIdle = ci === 0 && !journeyOn();
    if (!gateIdle && ci + 1 < NCH) enqueueChapter(ci + 1, 0, false);
    if (!gateIdle && ci + 2 < NCH) enqueueFirst(ci + 2);
    if (ci >= CI_FIN) loadFinaleAssets();
    loadThumbs(ci); if (!gateIdle) loadThumbs(ci + 1);
    pump();
    audio.chapter(ci);
  }

  /* ------------------------------------------------------------------ *
   * FINALE — the Greek thread web
   * ------------------------------------------------------------------ */
  // the web's figures, threads and entrance timings come from the realm config (realms-data.js)
  // ch: the chapter (by key) a node returns to. x,y = desktop layout, mx,my = portrait layout.
  var WEB = RLM.web;
  var WEB_NODES = WEB.nodes;
  var TRUNK_R = WEB.trunkR, OPEN_L = WEB.openL, OPEN_L_DEST = WEB.openLDest;
  var WEB_BY_ID = {};
  WEB_NODES.forEach(function (n, i) { n.ci = CI[n.ch]; WEB_BY_ID[n.id] = n; n.ph = i * 1.7; n.appear = 0; n.lit = 0; n.lx = 0; n.ly = 0; n.r = 40; });
  var WEB_LINKS = WEB.links;
  // round-3 entrance: one gold thread draws first, then branches; each figure rides the curves outward;
  // the second ring branches off the first; the cross-bonds weave during the 3D turn. [child, from, t0, t1]
  var WEB_SLIDE = WEB.slide;
  var WEB_CROSS = WEB.cross;
  WEB_LINKS.forEach(function (L, i) { L.A = WEB_BY_ID[L.a]; L.B = WEB_BY_ID[L.b]; L.ph = i * 2.3; L.draw = 0; L.lit = 0; L.pts = []; for (var k = 0; k <= 28; k++) L.pts.push({ x: 0, y: 0 });
    L.dx = 0; L.dy = 0; L.vx = 0; L.vy = 0; L.gu = 0.5; L.gx = 0; L.gy = 0; L.hover = 0; L.tension = 0; L.flash = 0; L.landed = false; });
  WEB_NODES.forEach(function (n) { n.hx = n.hy = n.sx = n.sy = 0; });
  WEB_SLIDE.forEach(function (sd) {
    var n = WEB_BY_ID[sd[0]];
    var L = WEB_LINKS.filter(function (k) { return k.a === sd[1] && k.b === sd[0]; })[0];
    n.slide = sd; n.slideL = L; L.child = n;
  });
  WEB_LINKS.forEach(function (L) { if (!L.child) L.win = WEB_CROSS[L.a + '|' + L.b] || WEB_CROSS[L.b + '|' + L.a] || [0.7, 0.9]; });

  var webEl = $('#web'), webNodesEl = $('#webNodes'), webCanvas = $('#webCanvas'), finaleEl = $('.ch.finale');
  var wctx = webCanvas.getContext('2d');
  var webRect = { left: 0, top: 0, width: 1, height: 1 };
  var WDPR = 1, webCanvasAllocated = false;
  var webPtr = { x: 0, y: 0, tx: 0, ty: 0 };
    var GOLD = WEB.gold, GOLD_HI = WEB.goldHi, CRIM = WEB.crim, CRIM_HI = WEB.crimHi;

  function makeGlow(rgb) {
    var c = document.createElement('canvas'); c.width = c.height = 96;
    var g = c.getContext('2d');
    var gr = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    gr.addColorStop(0, 'rgba(255,248,230,1)');
    gr.addColorStop(0.18, 'rgba(' + rgb.join(',') + ',0.85)');
    gr.addColorStop(0.45, 'rgba(' + rgb.join(',') + ',0.22)');
    gr.addColorStop(1, 'rgba(' + rgb.join(',') + ',0)');
    g.fillStyle = gr; g.fillRect(0, 0, 96, 96);
    return c;
  }
  var SPR_GOLD = makeGlow(WEB.sprGold), SPR_CRIM = makeGlow(WEB.sprCrim);

  WEB_NODES.forEach(function (n) {
    var el = document.createElement('button');
    el.type = 'button';
    el.className = 'wnode';
    el.setAttribute('data-node', n.id);
    var toGrim = WEB.nodeOpens === 'grimoire';
    // no cursor label here: the filled 'Trace' disc used to cover the portrait under the pointer (click / tap reveals the ties)
    var label = n.ch === 'hades' ? 'the Throne of Hades' : CHAPTERS[n.ci].name;
    el.setAttribute('aria-label', n.name + ', ' + n.sub + ' \u2014 reveal their ties; press Enter to ' + (toGrim ? (RLM.finale && RLM.finale.nodeAction || 'open their Grimoire entry') : 'return to ' + label));
    el.innerHTML = '<span class="wnode__halo" aria-hidden="true"></span>' +
      '<span class="wnode__face" aria-hidden="true"></span>' +
      '<span class="wnode__label" aria-hidden="true"><b>' + n.name + '</b><small>' + n.sub + '</small></span>';
    // Selection model: hover (mouse / pen) > keyboard focus > tap / click pin. Touch never sets hover, and the compatibility
    // mouseenter / mouseleave / blur events that follow a tap therefore cannot clear a tapped selection.
    el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'touch') return; clearTimeout(webHoverT); webHoverId = n.id; });
    el.addEventListener('pointerleave', function (e) { if (e.pointerType === 'touch') return; clearTimeout(webHoverT); webHoverT = setTimeout(function () { if (webHoverId === n.id) webHoverId = null; }, 120); });
    el.addEventListener('focus', function () { if (el.matches && el.matches(':focus-visible')) webFocusId = n.id; });
    el.addEventListener('blur', function () {
      setTimeout(function () { var a = document.activeElement; if (a === webActEl || (a && a.classList && a.classList.contains('wnode'))) return; if (webFocusId === n.id) webFocusId = null; }, 0);
    });
    el.addEventListener('click', function (e) {
      if (e.detail === 0) { webActivate(n.id); return; }     // Enter / Space on a focused figure: the preserved action
      n.pluck = 1;
      webPinId = webPinId === n.id ? null : n.id;            // tap / click: reveal (another figure switches, the same one clears)
    });
    webNodesEl.appendChild(el);
    n.el = el;
    n.face = $('.wnode__face', el);
  });

  // These small portraits are independent of scene stills and are never evicted.
  function loadMedallion(n) {
    if (n.portrait || !n.face) return;
    var img = new Image();
    var tries = 0;
    n.portrait = img;
    img.decoding = 'async';
    img.alt = '';
    img.setAttribute('aria-hidden', 'true');
    img.draggable = false;
    img.className = 'wnode__portrait';
    img.onload = function () {
      n.painted = true;
      n.el.classList.add('is-ready');
      needsRender = true;
    };
    img.onerror = function () {
      if (tries++ < 2) setTimeout(function () { img.src = img.getAttribute('data-src') + '?retry=' + tries; }, 500 * tries);
      else {
        // Last-resort fallback to the scene still; only attach it if it exists.
        var rec = still(n.still, function (fallback) {
          if (!fallback) return;
          img.onerror = null;
          img.src = fallback.src;
          img.style.objectFit = 'none';
          // Keep the fallback crop consistent with the original medallion framing.
          img.onload = function () { positionFallbackPortrait(n); n.painted=true; n.el.classList.add('is-ready'); };
          positionFallbackPortrait(n);
        });
      }
    };
    img.setAttribute('data-src', 'assets/thumbs/node-' + n.id + '.webp');
    n.face.appendChild(img);
    img.src = img.getAttribute('data-src');
  }
  function positionFallbackPortrait(n) {
    var img=n.portrait, size=n.face.clientWidth;
    if (!img || !img.naturalWidth) return;
    var fullH=size/(2*n.fr), fullW=fullH*img.naturalWidth/img.naturalHeight;
    img.style.objectFit='fill'; img.style.width=fullW+'px'; img.style.height=fullH+'px';
    img.style.left=(size/2-n.fx*fullW)+'px'; img.style.top=(size/2-n.fy*fullH)+'px';
  }
  function paintMedallion(n, img) {
    loadMedallion(n);
  }

  /* ---- finale layout fit: the head sheds pieces (caption, legend, kicker, then reel size) until everything fits ---- */
  function fitFinale() {
    var hd = $('.finale__head');
    if (!hd || !finaleEl || !webEl) return;
    var cl = finaleEl.classList, T = ['fin-t1', 'fin-t2', 'fin-t3', 'fin-t4'], i;
    T.forEach(function (t) { cl.remove(t); });
    var mob = window.matchMedia('(max-width: 767px)').matches;
    function fits() {
      var wr = webEl.getBoundingClientRect();
      if (mob) return wr.height >= Math.min(300, VH * 0.36);
      return hd.getBoundingClientRect().bottom <= wr.bottom - 4;   // a clear gap above the reel
    }
    for (i = 0; i < T.length && !fits(); i++) cl.add(T[i]);
  }
  /* Box-based separation: every figure is its face square (+ its name plate on touch screens). Pushes overlapping
   * pairs apart and keeps them inside B. Used once for the layout and every frame for the riding / turning web. */
  var rxA = [0, 0, 0, 0], rxB = [0, 0, 0, 0];
  function faceBox(o, out) { out[0] = o.x - o.r; out[1] = o.y - o.r; out[2] = o.x + o.r; out[3] = o.y + o.r; return out; }
  function plateBox(o, out) { out[0] = o.x - o.lw / 2 - 2; out[1] = o.y + o.r + (o.pg || 1); out[2] = o.x + o.lw / 2 + 2; out[3] = o.y + o.r + (o.pg || 1) + o.lh + 2; return out; }
  function sepBoxes(a, ra, b, rb, gap, k, B) {
    var ox = Math.min(ra[2], rb[2]) - Math.max(ra[0], rb[0]) + gap, oy = Math.min(ra[3], rb[3]) - Math.max(ra[1], rb[1]) + gap;
    if (ox <= 0 || oy <= 0) return;
    var cxa = (ra[0] + ra[2]) / 2, cxb = (rb[0] + rb[2]) / 2, cya = (ra[1] + ra[3]) / 2, cyb = (rb[1] + rb[3]) / 2;
    var sx = cxa === cxb ? (k % 2 ? 1 : -1) : (cxa < cxb ? 1 : -1), sy = cya === cyb ? (k % 2 ? 1 : -1) : (cya < cyb ? 1 : -1);
    var vert = oy <= ox;
    if (B && vert) {   // vertical way out blocked by the top / bottom edge: go sideways instead
      var ya = a.y - sy * oy / 2, yb = b.y + sy * oy / 2;
      if (ya < B.t + a.r || yb < B.t + b.r || ya > B.b - a.r - (a.lw ? a.lh + (a.pg || 1) + 3 : 0) || yb > B.b - b.r - (b.lw ? b.lh + (b.pg || 1) + 3 : 0)) vert = false;
    }
    if (!vert) { a.x -= sx * ox / 2; b.x += sx * ox / 2; }
    else { a.y -= sy * oy / 2; b.y += sy * oy / 2; }
  }
  function relaxItems(it, B, iters, gap) {
    var n = it.length, k, i, j, a, b, hx, lo, hi;
    for (k = 0; k < iters; k++) {
      for (i = 0; i < n; i++) {
        a = it[i]; if (!a.on) continue;
        for (j = i + 1; j < n; j++) {
          b = it[j]; if (!b.on) continue;
          sepBoxes(a, faceBox(a, rxA), b, faceBox(b, rxB), gap, i + j, B);
          if (b.lw) sepBoxes(a, faceBox(a, rxA), b, plateBox(b, rxB), gap, i + j, B);
          if (a.lw) sepBoxes(a, plateBox(a, rxA), b, faceBox(b, rxB), gap, i + j, B);
          if (a.lw && b.lw) sepBoxes(a, plateBox(a, rxA), b, plateBox(b, rxB), gap, i + j, B);
        }
      }
      for (i = 0; i < n; i++) {
        a = it[i]; if (!a.on) continue;
        hx = Math.max(a.r, a.lw / 2 + 2);
        a.x = Math.max(B.l + hx, Math.min(B.r - hx, a.x));
        lo = B.t + a.r; hi = B.b - a.r - (a.lw ? a.lh + (a.pg || 1) + 3 : 0);
        a.y = Math.max(lo, Math.min(hi, a.y));
      }
      if (B.obs) for (i = 0; i < n; i++) {
        a = it[i]; if (!a.on) continue;
        for (j = 0; j < B.obs.length; j++) {
          hx = B.obs[j];
          rxB[0] = hx[0]; rxB[1] = hx[1]; rxB[2] = hx[2]; rxB[3] = hx[3];
          faceBox(a, rxA); obsPush(a, rxA, rxB);
          if (a.lw) { plateBox(a, rxA); obsPush(a, rxA, rxB); }
        }
        hx = Math.max(a.r, a.lw / 2 + 2);
        a.x = Math.max(B.l + hx, Math.min(B.r - hx, a.x));
        a.y = Math.max(B.t + a.r, Math.min(B.b - a.r - (a.lw ? a.lh + (a.pg || 1) + 3 : 0), a.y));
      }
    }
  }
  // push one figure fully clear of a fixed obstacle along the shorter way out
  function obsPush(a, ra, ob) {
    var ox = Math.min(ra[2], ob[2]) - Math.max(ra[0], ob[0]), oy = Math.min(ra[3], ob[3]) - Math.max(ra[1], ob[1]);
    if (ox <= 0 || oy <= 0) return;
    if (ox < oy) a.x += (ra[0] + ra[2]) / 2 < (ob[0] + ob[2]) / 2 ? -ox : ox;
    else a.y += (ra[1] + ra[3]) / 2 < (ob[1] + ob[3]) / 2 ? -oy : oy;
  }
  function relaxedClear(it, gap) {
    var i, j, a, b;
    for (i = 0; i < it.length; i++) {
      a = it[i]; if (!a.on) continue;
      for (j = i + 1; j < it.length; j++) {
        b = it[j]; if (!b.on) continue;
        faceBox(a, rxA); faceBox(b, rxB);
        if (Math.min(rxA[2], rxB[2]) - Math.max(rxA[0], rxB[0]) > gap && Math.min(rxA[3], rxB[3]) - Math.max(rxA[1], rxB[1]) > gap) return false;
        if (b.lw) { plateBox(b, rxB); if (Math.min(rxA[2], rxB[2]) - Math.max(rxA[0], rxB[0]) > gap && Math.min(rxA[3], rxB[3]) - Math.max(rxA[1], rxB[1]) > gap) return false; }
        if (a.lw) { plateBox(a, rxA); faceBox(b, rxB); if (Math.min(rxA[2], rxB[2]) - Math.max(rxA[0], rxB[0]) > gap && Math.min(rxA[3], rxB[3]) - Math.max(rxA[1], rxB[1]) > gap) return false; }
      }
    }
    return true;
  }
  /* ------------------------------------------------------------------ *
   * FINALE WEB — stable layout
   * The final positions of the figures are computed ONCE per real size change (resizeWeb -> layoutWeb) and are never
   * touched again while the web draws. Nothing is re-relaxed per frame: the figures ride continuous curves to
   * those fixed home positions and the camera swing is a smooth function of the clock, so nothing can jump.
   * ------------------------------------------------------------------ */
  var DOCK_H = 36, NODE_INFL = 1.12;
  var webLayoutCommits = 0, webLayoutWhy = '', webRectPrev = null;
  var webHead = null, roRect = null, webLayoutSig = '', webLayoutVer = 0, webRoSig = '';
  var CW = 1, CH = 1, cvL = 0, cvT = 0;   // the canvas's own CSS size + origin (see resizeWeb)
  var webTouch = window.matchMedia ? window.matchMedia('(hover: none)') : { matches: false };
  function measureReadout() {
    // readout plate (gauge value + its name) is an obstacle for figures and thread labels
    var roEl = document.querySelector('.rail__ro'), ru = null;
    if (roEl) {
      [roEl].concat([].slice.call(roEl.querySelectorAll('*'))).forEach(function (q) {
        var qr = q.getBoundingClientRect();
        if (qr.width < 2 || qr.height < 2 || getComputedStyle(q).display === 'none') return;
        ru = ru ? { left: Math.min(ru.left, qr.left), top: Math.min(ru.top, qr.top), right: Math.max(ru.right, qr.right), bottom: Math.max(ru.bottom, qr.bottom) } : { left: qr.left, top: qr.top, right: qr.right, bottom: qr.bottom };
      });
    }
    roRect = ru;
    // coarse (8px) so a 1px nudge of the readout (iOS address bar) does not re-lay the web
    webRoSig = ru ? [ru.left, ru.top, ru.right, ru.bottom].map(function (v) { return Math.round(v / 8) * 8; }).join(',') : '-';
  }
  function obsClear(items, obs) {
    var i, j, a, b;
    if (!obs) return true;
    for (i = 0; i < items.length; i++) {
      a = items[i];
      for (j = 0; j < obs.length; j++) {
        b = obs[j];
        faceBox(a, rxA);
        if (Math.min(rxA[2], b[2]) - Math.max(rxA[0], b[0]) > 0.5 && Math.min(rxA[3], b[3]) - Math.max(rxA[1], b[1]) > 0.5) return false;
        if (a.lw) { plateBox(a, rxA); if (Math.min(rxA[2], b[2]) - Math.max(rxA[0], b[0]) > 0.5 && Math.min(rxA[3], b[3]) - Math.max(rxA[1], b[1]) > 0.5) return false; }
      }
    }
    return true;
  }
  function resizeWeb() {
    fitFinale();
    WDPR = FXDPR;
    // The canvas draws in the CSS pixels of its OWN box. Its backing store follows that box and never innerWidth/innerHeight:
    // on iOS the address bar changes innerHeight while the 100vh stage does not, which stretched the threads away from the figures
    // (and every toolbar change re-laid the web). Crash fix kept: it is allocated once and only re-sized when that box really changes.
    var cr = webCanvas.getBoundingClientRect();
    CW = Math.max(1, Math.round(webCanvas.clientWidth || cr.width || VW)); CH = Math.max(1, Math.round(webCanvas.clientHeight || cr.height || VH));
    cvL = cr.left; cvT = cr.top;
    var webW = webCanvasAllocated ? Math.round(CW * WDPR) : 1;
    var webH = webCanvasAllocated ? Math.round(CH * WDPR) : 1;
    if (webCanvas.width !== webW) webCanvas.width = webW;
    if (webCanvas.height !== webH) webCanvas.height = webH;
    var r = webEl.getBoundingClientRect();
    measureReadout();
    var hd = $('.finale__head'), hr = hd ? hd.getBoundingClientRect() : null;
    var rect = { left: r.left, top: r.top, width: Math.max(1, r.width), height: Math.max(1, r.height) };
    var sig = [rect.left, rect.top, rect.width, rect.height].map(function (v) { return Math.round(v * 2) / 2; }).join(',') + '|' + webRoSig + '|' + (hr ? [hr.right, hr.bottom].map(Math.round).join(',') : '-') + '|' + (VW < 768 ? 'm' : 'd') + '|' + (webFontReady ? 'f' : '');
    webRectPrev = webRect; webRect = rect;
    webHead = hr ? [hr.left - 6, hr.top - 6, hr.right + 6, hr.bottom + 6] : null;
    if (sig === webLayoutSig) return;      // nothing real changed (an iOS address-bar tick, a re-fire): keep the layout exactly as it is
    webLayoutSig = sig; webLayoutCommits++; webLayoutWhy = sig;
    layoutWeb();
  }
  function layoutWeb() {
    var W = webRect.width, H = webRect.height, Hu = Math.max(60, H - DOCK_H);   // the bottom strip is reserved for the hint / action button
    WEB_NODES.forEach(function (n) { n.el.style.removeProperty('--nd'); });
    var nd0 = WEB_NODES[0].el.offsetWidth || 80;
    WEB_NODES.forEach(function (n) {
      var lab = n.el.querySelector('.wnode__label');
      n.lw = lab ? lab.offsetWidth : 0; n.lh = lab ? lab.offsetHeight : 0;
      n.pg = lab ? Math.max(2, lab.offsetTop - n.el.offsetWidth) : 6;
    });
    var cell = Math.sqrt(W * Hu / WEB_NODES.length);
    var ndMax = Math.max(34, Math.min(nd0, Math.round(cell * 0.5)));
    var obs = null;
    if (roRect) obs = [[roRect.left - webRect.left - 8, roRect.top - webRect.top - 8, roRect.right - webRect.left + 8, roRect.bottom - webRect.top + 8]];
    var tall = H > W * 0.9;   // portrait web: a taller, narrower layout
    var items = null, nd, ok = false, first = !WEB_NODES[0]._laid, old = WEB_NODES.map(function (n) { return [n.lx, n.ly]; });
    for (nd = ndMax; ; nd = Math.floor(nd * 0.94)) {
      nd = Math.max(34, nd);
      var pad = nd / 2 + 4;
      items = [];
      WEB_NODES.forEach(function (n) {
        var rr = nd / 2 * NODE_INFL, x = tall ? n.mx : n.x, y = tall ? n.my : n.y;
        var px = Math.max(pad, n.lw / 2 + 4), plateH = n.lh + n.pg + 3;
        items.push({
          x: clamp(pad + x * (W - pad * 2), px, W - px),
          y: clamp(pad + y * (Hu - pad * 2 - plateH), rr + 2, Hu - rr - 2 - plateH),
          r: rr, lw: n.lw, lh: n.lh, pg: n.pg, on: true
        });
      });
      relaxItems(items, { l: 0, t: 0, r: W, b: Hu, obs: obs }, 80, 10);
      ok = relaxedClear(items, 2) && obsClear(items, obs);
      if (ok || nd <= 34) {
        // the layout must also leave room for every figure's labels: if any figure's full set cannot be placed
        // cleanly, shrink the portraits a little and solve again
        WEB_NODES.forEach(function (n, i) { n.lx = items[i].x; n.ly = items[i].y; n.r = nd / 2; });
        webLayoutVer++;
        var plansOk = WEB_NODES.every(function (n) { return getPlan(n.id).ok; });
        if ((ok && plansOk) || nd <= 34) break;
      }
    }
    WEB_NODES.forEach(function (n, i) {
      var nx = items[i].x, ny = items[i].y, ox = old[i][0], oy = old[i][1];
      // a genuine re-layout (resize / rotation) eases from the old spot on screen instead of snapping (web box moves included)
      if (!first && n.appear > 0.05) {
        var pr = webRectPrev || webRect;
        n.ex = (n.ex || 0) + (pr.left + ox) - (webRect.left + nx); n.ey = (n.ey || 0) + (pr.top + oy) - (webRect.top + ny);
      }
      n.lx = nx; n.ly = ny; n.r = nd / 2; n._laid = true;
    });
    if (nd < nd0) WEB_NODES.forEach(function (n) { n.el.style.setProperty('--nd', nd + 'px'); });
    WEB_NODES.forEach(function (n) {
      if (finaleRequested) loadMedallion(n);
      if (n.portrait && n.portrait.style.objectFit === 'fill') positionFallbackPortrait(n);
    });
    // a link with `clear: [bow, bow, ...]` tries these bows (after its own) and keeps the first whose thread stays clear of every other
    // figure's portrait and name, so a long thread never runs behind a name (the layout differs per viewport, so one bow cannot fit all)
    WEB_LINKS.forEach(function (L) {
      if (!L.clear) return;
      if (L.bow0 === undefined) L.bow0 = L.bow;
      var cands = [L.bow0].concat(L.clear), pick = L.bow0, best = -1e9, k;
      for (k = 0; k < cands.length; k++) {
        var sc = threadClearance(L, cands[k]);
        if (sc >= 9) { pick = cands[k]; break; }
        if (sc > best) { best = sc; pick = cands[k]; }
      }
      L.bow = pick;
    });
    webLayoutVer++;
    WEB_LINKS.forEach(function (L) { L.lab = -1; });
  }
  function threadClearance(L, bow) {
    var A = L.A, B = L.B, ax = A.lx, ay = A.ly, bx = B.lx, by = B.ly, dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    var nx = -dy / len, ny = dx / len, b = bow * len;
    var c1x = ax + dx * 0.33 + nx * b, c1y = ay + dy * 0.33 + ny * b, c2x = ax + dx * 0.67 + nx * b * 0.85, c2y = ay + dy * 0.67 + ny * b * 0.85;
    var m = 1e9;
    for (var i = 0; i <= 40; i++) {
      var u = i / 40, iu = 1 - u;
      var x = iu * iu * iu * ax + 3 * iu * iu * u * c1x + 3 * iu * u * u * c2x + u * u * u * bx, y = iu * iu * iu * ay + 3 * iu * iu * u * c1y + 3 * iu * u * u * c2y + u * u * u * by;
      for (var j = 0; j < WEB_NODES.length; j++) {
        var n = WEB_NODES[j]; if (n === A || n === B) continue;
        m = Math.min(m, Math.hypot(x - n.lx, y - n.ly) - n.r);
        var l = n.lx - n.lw / 2, t = n.ly + n.r + n.pg;   // the name plate under the portrait
        m = Math.min(m, Math.hypot(Math.max(l - x, 0, x - (l + n.lw)), Math.max(t - y, 0, y - (t + n.lh))));
      }
    }
    return m;
  }
  // re-fit when the reel or the head change size after load (fonts, Japanese reel build, wrapped buttons)
  (function () {
    if (!window.ResizeObserver) return;
    var raf = 0;
    var ro = new ResizeObserver(function () {
      if (raf) return;
      raf = requestAnimationFrame(function () { raf = 0; resizeWeb(); });
    });
    var hd0 = $('.finale__head'), rl0 = $('#reel');
    if (hd0) ro.observe(hd0); if (rl0) ro.observe(rl0); ro.observe(webEl); ro.observe(webCanvas);
  })();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { webFontReady = true; webLayoutSig = ''; resizeWeb(); }, function () {});

  /* ------------------------------------------------------------------ *
   * FINALE WEB — tap / hover to reveal a figure's ties
   * By default the web shows only the coloured threads. The selected figure's threads light up, everything else dims,
   * and the labels of EVERY thread of that figure appear as DOM pills (#webLabels, above the figures) in clear space.
   * Label placement is planned once per (figure, layout) from the fixed layout, so it is stable and never jitters.
   * ------------------------------------------------------------------ */
  var webLabelsEl = $('#webLabels'), webHintEl = $('#webHint'), webActEl = $('#webAct'), webSrEl = $('#webSr');
  var WEB_TO_GRIM = WEB.nodeOpens === 'grimoire', SVGNS = 'http://www.w3.org/2000/svg';
  webActEl.setAttribute('data-cursor', WEB_TO_GRIM ? 'Open' : 'Return');
  var webHoverId = null, webFocusId = null, webPinId = null, webHoverT = 0, webActId = null, webSelPrev = null, webLabVer = -1;
  var webLeads = document.createElementNS(SVGNS, 'svg');
  webLeads.setAttribute('class', 'web__leads'); webLeads.setAttribute('aria-hidden', 'true');
  webLabelsEl.appendChild(webLeads);
  WEB_LINKS.forEach(function (L) {
    var el = document.createElement('span');
    el.className = 'thread-label thread-label--' + (L.kind === 'gold' ? 'gold' : 'crimson');
    el.textContent = L.label;
    webLabelsEl.appendChild(el);
    var ln = document.createElementNS(SVGNS, 'line');
    ln.setAttribute('class', 'web__lead web__lead--' + (L.kind === 'gold' ? 'gold' : 'crimson'));
    webLeads.appendChild(ln);
    L.lel = el; L.lead = ln; L.tgt = null; L.cur = null; L.vis = false; L.showAt = 0;
  });
  var webMeasureEl = document.createElement('span');
  webMeasureEl.className = 'thread-label'; webMeasureEl.setAttribute('aria-hidden', 'true'); webLabelsEl.appendChild(webMeasureEl);
  var LAB_U = [0.5, 0.4, 0.6, 0.31, 0.69, 0.23, 0.77, 0.16, 0.84, 0.1, 0.9];
  var webCalm = 0, webHintOn = false, webPlans = {}, webPlanVer = -1, webPlanFor = null, webFrame = 0;

  function labelVariants(L) {
    // measured on a hidden twin, never on the visible pill (measuring must not disturb a label that is on screen)
    var el = webMeasureEl, out = [], w0, h0, ww;
    el.classList.remove('is-wrap'); el.style.width = ''; el.textContent = L.label;
    w0 = el.offsetWidth; h0 = el.offsetHeight;
    out.push({ txt: L.label, wrap: 0, w: w0, h: h0, pen: 0 });
    if (/\s/.test(L.label) && w0 > 60) {
      ww = Math.ceil(w0 * 0.58) + 6;
      el.classList.add('is-wrap'); el.style.width = ww + 'px';
      out.push({ txt: L.label, wrap: ww, w: ww, h: el.offsetHeight, pen: 22 });
      el.classList.remove('is-wrap'); el.style.width = '';
    }
    if (L.short && L.short !== L.label) {
      el.textContent = L.short;
      out.push({ txt: L.short, wrap: 0, w: el.offsetWidth, h: el.offsetHeight, pen: 40 });
    }
    el.textContent = L.label;
    return out;
  }
  function staticCurve(L) {
    if (L.spV === webLayoutVer) return;
    var A = L.A, B = L.B, ax = A.lx, ay = A.ly, bx = B.lx, by = B.ly, dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    var nx = -dy / len, ny = dx / len, b = L.bow * len;
    var c1x = ax + dx * 0.33 + nx * b, c1y = ay + dy * 0.33 + ny * b, c2x = ax + dx * 0.67 + nx * b * 0.85, c2y = ay + dy * 0.67 + ny * b * 0.85;
    L.sp = [];
    for (var i = 0; i <= 40; i++) {
      var u = i / 40, iu = 1 - u;
      L.sp.push({ x: iu * iu * iu * ax + 3 * iu * iu * u * c1x + 3 * iu * u * u * c2x + u * u * u * bx, y: iu * iu * iu * ay + 3 * iu * iu * u * c1y + 3 * iu * u * u * c2y + u * u * u * by });
    }
    L.spV = webLayoutVer;
  }
  function staticAt(L, u, out) {
    var f = clamp(u, 0, 1) * 40, i = Math.min(39, Math.floor(f)), r = f - i, a = L.sp[i], b = L.sp[i + 1];
    var tx = b.x - a.x, ty = b.y - a.y, tl = Math.hypot(tx, ty) || 1;
    out.x = a.x + tx * r; out.y = a.y + ty * r; out.tx = tx / tl; out.ty = ty / tl;
    return out;
  }
  function webObstacles(margin) {
    var W = webRect.width, H = webRect.height, o = { W: W, H: H, circ: [], rect: [] }, ox = webRect.left, oy = webRect.top;
    WEB_NODES.forEach(function (n) {
      var R = n.r * 1.2 + margin;   // the figure's bounding square (portrait + hover / lit scale + drift), not just its disc
      o.rect.push([n.lx - R, n.ly - R, n.lx + R, n.ly + R]);
      if (n.lw) o.rect.push([n.lx - n.lw / 2 * 1.06 - margin, n.ly + n.r + n.pg - margin, n.lx + n.lw / 2 * 1.06 + margin, n.ly + (n.r + n.pg + n.lh) * 1.06 + margin]);
    });
    if (roRect) o.rect.push([roRect.left - ox - margin, roRect.top - oy - margin, roRect.right - ox + margin, roRect.bottom - oy + margin]);
    if (webHead) o.rect.push([webHead[0] - ox, webHead[1] - oy, webHead[2] - ox, webHead[3] - oy]);
    o.rect.push([0, H - DOCK_H - 2, W, H + 2]);   // the hint / action strip
    return o;
  }
  function labFits(o, cx, cy, w, h) {
    var l = cx - w / 2, t = cy - h / 2, r = l + w, b = t + h, i, q;
    if (l < 8 || t < 6 || r > o.W - 8 || b > o.H - 6) return false;   // clear of the web's edge (drift stays inside it)
    for (i = 0; i < o.circ.length; i++) {
      q = o.circ[i];
      var px = Math.max(l, Math.min(q[0], r)), py = Math.max(t, Math.min(q[1], b));
      if ((px - q[0]) * (px - q[0]) + (py - q[1]) * (py - q[1]) < q[2] * q[2]) return false;
    }
    for (i = 0; i < o.rect.length; i++) {
      q = o.rect[i];
      if (Math.min(r, q[2]) - Math.max(l, q[0]) > 0 && Math.min(b, q[3]) - Math.max(t, q[1]) > 0) return false;
    }
    return true;
  }
  function labHit(a, b, gap) {
    return Math.min(a.cx + a.w / 2, b.cx + b.w / 2) - Math.max(a.cx - a.w / 2, b.cx - b.w / 2) + gap > 0 &&
           Math.min(a.cy + a.h / 2, b.cy + b.h / 2) - Math.max(a.cy - a.h / 2, b.cy - b.h / 2) + gap > 0;
  }
  function buildPlan(id, margin, grid) {
    var links = WEB_LINKS.filter(function (L) { return L.a === id || L.b === id; });
    var obs = webObstacles(margin), P = { x: 0, y: 0, tx: 1, ty: 0 }, cands = [];
    links.forEach(function (L) {
      staticCurve(L);
      var list = [], vars = labelVariants(L);
      vars.forEach(function (v) {
        LAB_U.forEach(function (u) {
          staticAt(L, u, P);
          var nx = -P.ty, ny = P.tx, half = (Math.abs(nx) * v.w + Math.abs(ny) * v.h) / 2;
          [0, half + 3, -(half + 3), half + 14, -(half + 14), half + 30, -(half + 30), half + 52, -(half + 52)].forEach(function (d) {
            var cx = P.x + nx * d, cy = P.y + ny * d;
            if (!labFits(obs, cx, cy, v.w, v.h)) return;
            var lead = Math.abs(d) > half + 6;
            list.push({ L: L, v: v, u: u, cx: cx, cy: cy, w: v.w, h: v.h, ox: cx - P.x, oy: cy - P.y, lead: lead, cost: v.pen + Math.abs(d) * 0.5 + (lead ? 16 : 0) + Math.abs(u - 0.5) * 45 });
          });
        });
      });
      // tier 2: any clear spot in the web, tied back to the thread by a leader line (kept behind the labels that sit on their own thread)
      list.sort(function (a, b) { return a.cost - b.cost; });
      list = list.slice(0, 120);
      var gl = [];
      if (grid) vars.forEach(function (v) {
        for (var gy = 6 + v.h / 2; gy < obs.H - 5; gy += 7) for (var gx = 8 + v.w / 2; gx < obs.W - 7; gx += 7) {
          if (!labFits(obs, gx, gy, v.w, v.h)) continue;
          var bu = 0.5, bd = 1e9;
          for (var k = 0; k <= 40; k++) { var dd = Math.hypot(L.sp[k].x - gx, L.sp[k].y - gy); if (dd < bd) { bd = dd; bu = k / 40; } }
          staticAt(L, bu, P);
          gl.push({ L: L, v: v, u: bu, cx: gx, cy: gy, w: v.w, h: v.h, ox: gx - P.x, oy: gy - P.y, lead: true, cost: 120 + v.pen + bd });
        }
      });
      gl.sort(function (a, b) { return a.cost - b.cost; });
      list = list.concat(gl.slice(0, 260));
      list.sort(function (a, b) { return a.cost - b.cost; });
      cands.push(list.slice(0, 260));
    });
    var order = cands.map(function (c, i) { return i; }).sort(function (a, b) { return cands[a].length - cands[b].length; });
    var chosen = [], steps = 0;
    function rec(k) {
      if (k === order.length) return true;
      var i = order[k], list = cands[i], j, q, ok;
      for (j = 0; j < list.length && steps++ < 20000; j++) {
        ok = true;
        for (q = 0; q < k; q++) if (labHit(list[j], chosen[order[q]], 5)) { ok = false; break; }
        if (!ok) continue;
        chosen[i] = list[j];
        if (rec(k + 1)) return true;
      }
      return false;
    }
    var ok = rec(0);
    return { id: id, ok: ok, margin: margin, items: ok ? chosen.slice() : null, links: links };
  }
  function getPlan(id) {
    if (webPlanVer !== webLayoutVer) { webPlans = {}; webPlanVer = webLayoutVer; }
    if (webPlans[id]) return webPlans[id];
    var plan = null, tiers = [[8, 0], [5, 0], [8, 1], [5, 1], [2, 0], [2, 1]];
    for (var i = 0; i < tiers.length && !(plan && plan.ok); i++) plan = buildPlan(id, tiers[i][0], tiers[i][1]);
    if (!plan.ok) {
      // last resort (reported by __trials.webState): place each label on its own best clear spot, even if two of them touch
      var it = [];
      plan.links.forEach(function (L) { var p1 = buildPlan1(L, 2); if (p1) it.push(p1); });
      plan.items = it;
    }
    webPlans[id] = plan;
    return plan;
  }
  function buildPlan1(L, margin) {
    var obs = webObstacles(margin), P = { x: 0, y: 0, tx: 1, ty: 0 }, best = null;
    staticCurve(L);
    labelVariants(L).forEach(function (v) {
      for (var gy = 4 + v.h / 2; gy < obs.H - 3; gy += 6) for (var gx = 4 + v.w / 2; gx < obs.W - 3; gx += 6) {
        if (!labFits(obs, gx, gy, v.w, v.h)) continue;
        var bu = 0.5, bd = 1e9;
        for (var k = 0; k <= 40; k++) { var dd = Math.hypot(L.sp[k].x - gx, L.sp[k].y - gy); if (dd < bd) { bd = dd; bu = k / 40; } }
        var c = bd + v.pen;
        if (!best || c < best.cost) { staticAt(L, bu, P); best = { L: L, v: v, u: bu, cx: gx, cy: gy, w: v.w, h: v.h, ox: gx - P.x, oy: gy - P.y, lead: true, cost: c }; }
      }
    });
    return best;
  }

  function webSelNow() {
    if (!(fin.state === 'done' || RM)) return null;
    return webHoverId || webFocusId || webPinId || null;
  }
  function webResetSel() {
    clearTimeout(webHoverT);
    webHoverId = webFocusId = webPinId = null;
  }
  function applyPlan(plan) {
    var i, L;
    for (i = 0; i < WEB_LINKS.length; i++) WEB_LINKS[i].tgt = null;
    if (!plan || !plan.items) return;
    plan.items.forEach(function (it) {
      L = it.L; L.tgt = it;
      if (L.vis && L.cur && (L.cur.txt !== it.v.txt || L.cur.wrap !== it.v.wrap)) {
        // a different wording / size of the same label: drop it out instantly, then fade the new one in (no teleporting pill)
        L.lel.classList.add('is-snap'); L.lel.classList.remove('is-on'); L.lead.classList.remove('is-on');
        L.vis = false; L.cur = null; L.showAt = webFrame + 2;
      }
    });
  }
  function updateWebLabels(dt, sel) {
    var i, L, t, k = RM ? 1 : 1 - Math.exp(-dt * 14), P = tmpPt;
    if (sel !== webSelPrev || webLabVer !== webLayoutVer) {
      webSelPrev = sel; webLabVer = webLayoutVer;
      applyPlan(sel ? getPlan(sel) : null);
      updateWebUi(sel);
    }
    for (i = 0; i < WEB_LINKS.length; i++) {
      L = WEB_LINKS[i]; t = L.tgt;
      if (!t) {
        if (L.vis) { L.vis = false; L.cur = null; L.lel.classList.remove('is-on'); L.lead.classList.remove('is-on'); }
        continue;
      }
      if (webFrame < L.showAt) continue;
      if (!L.cur) {
        L.cur = { u: t.u, ox: t.ox, oy: t.oy, txt: t.v.txt, wrap: t.v.wrap };
        L.lel.textContent = t.v.txt; L.lel.classList.toggle('is-wrap', !!t.v.wrap); L.lel.style.width = t.v.wrap ? t.v.wrap + 'px' : '';
        L.lel.classList.remove('is-snap');
      } else { L.cur.u += (t.u - L.cur.u) * k; L.cur.ox += (t.ox - L.cur.ox) * k; L.cur.oy += (t.oy - L.cur.oy) * k; }
      linkPt(L, L.cur.u, P);
      var ax = P.x - webRect.left, ay = P.y - webRect.top, cx = ax + L.cur.ox, cy = ay + L.cur.oy;
      L.lel.style.transform = 'translate3d(' + (cx - t.w / 2).toFixed(1) + 'px,' + (cy - t.h / 2).toFixed(1) + 'px,0)';
      if (!L.vis) { L.vis = true; L.lel.classList.add('is-on'); }
      if (t.lead) {
        var qx = clamp(ax, cx - t.w / 2, cx + t.w / 2), qy = clamp(ay, cy - t.h / 2, cy + t.h / 2);
        if (Math.hypot(qx - ax, qy - ay) > 3) {
          L.lead.setAttribute('x1', ax.toFixed(1)); L.lead.setAttribute('y1', ay.toFixed(1)); L.lead.setAttribute('x2', qx.toFixed(1)); L.lead.setAttribute('y2', qy.toFixed(1));
          L.lead.classList.add('is-on');
        } else L.lead.classList.remove('is-on');
      } else L.lead.classList.remove('is-on');
    }
  }
  function updateWebUi(sel) {
    var n = sel ? WEB_BY_ID[sel] : null;
    if (n) {
      webActId = sel;
      webActEl.textContent = WEB_TO_GRIM ? 'Open in Grimoire' : 'Return to chapter';
      webActEl.setAttribute('aria-label', WEB_TO_GRIM ? 'Open ' + n.name + ' in the Grimoire' : 'Return to ' + n.name + '’s chapter');
      var ties = WEB_LINKS.filter(function (L) { return L.a === sel || L.b === sel; }).map(function (L) { return L.label + ' with ' + (L.a === sel ? L.B : L.A).name; });
      webSrEl.textContent = n.name + ', ' + n.sub + '. Ties: ' + ties.join('; ') + '.';
    } else webSrEl.textContent = '';
    webActEl.classList.toggle('is-on', !!n);
  }
  function webActivate(id) {
    var n = WEB_BY_ID[id]; if (!n) return;
    audio.unlockSfx(); audio.choice(1.2);
    n.pluck = 1;
    if (WEB_TO_GRIM && window.ISMGrimoire && ISMGrimoire.openEntry) { webPinId = id; ISMGrimoire.openEntry(n.entry || n.id); }   // Japanese: that figure's Grimoire entry (kept selected, so focus can return to the button)
    else smokeJump(JUMPS[n.ci]);                                                                                                   // Greek: back to that figure's chapter
  }
  webActEl.addEventListener('click', function () { if (webActId) webActivate(webActId); });
  webActEl.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch' && webActId) { clearTimeout(webHoverT); webHoverId = webActId; } });
  webActEl.addEventListener('pointerleave', function (e) { if (e.pointerType === 'touch') return; clearTimeout(webHoverT); webHoverT = setTimeout(function () { webHoverId = null; }, 160); });
  webActEl.addEventListener('focus', function () { if (webActId) webFocusId = webActId; });
  webActEl.addEventListener('blur', function () {
    setTimeout(function () { var a = document.activeElement; if (a === webActEl || (a && a.classList && a.classList.contains('wnode'))) return; webFocusId = null; }, 0);
  });
  // Tapping empty space clears a tap selection. A scrolling swipe (or a thread drag) is never a tap.
  var webTapDown = null;
  document.addEventListener('pointerdown', function (e) { webTapDown = { x: e.clientX, y: e.clientY }; }, true);
  document.addEventListener('click', function (e) {
    if (!webPinId || document.body.classList.contains('ism-grim-open')) return;
    if (webTapDown && Math.hypot(e.clientX - webTapDown.x, e.clientY - webTapDown.y) > 10) return;
    if (e.target && e.target.closest && e.target.closest('.wnode, .web__act')) return;
    webPinId = null;
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || document.body.classList.contains('ism-grim-open')) return;
    if (!(webPinId || webFocusId || webHoverId)) return;
    webResetSel();
  });

  function computeLink(L, t) {
    var A = L.A, B = L.B;
    var ax = A.hx, ay = A.hy, bx = B.hx, by = B.hy;   // the curve is laid between the figures' home positions
    var dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    var nx = -dy / len, ny = dx / len;
    var sway = RM ? 0 : Math.sin(t * 0.8 + L.ph) * len * 0.012 + Math.sin(t * 1.9 + L.ph * 2) * 1.2;
    var pluck = (A.pluck || 0) + (B.pluck || 0);
    var b = L.bow * len + sway + Math.sin(t * 30) * pluck * 10;
    var c1x = ax + dx * 0.33 + nx * b, c1y = ay + dy * 0.33 + ny * b;
    var c2x = ax + dx * 0.67 + nx * b * 0.85, c2y = ay + dy * 0.67 + ny * b * 0.85;
    var n = L.pts.length - 1, gu = L.gu;
    for (var i = 0; i <= n; i++) {
      var u = i / n, iu = 1 - u;
      // round-3 harp string: the plucked point carries the displacement, easing to zero at both knots
      var w = u < gu ? u / gu : (1 - u) / (1 - gu); w = Math.sin(clamp(w, 0, 1) * Math.PI / 2);
      L.pts[i].x = iu * iu * iu * ax + 3 * iu * iu * u * c1x + 3 * iu * u * u * c2x + u * u * u * bx + L.dx * w;
      L.pts[i].y = iu * iu * iu * ay + 3 * iu * iu * u * c1y + 3 * iu * u * u * c2y + u * u * u * by + L.dy * w;
    }
    var ig = 1 - gu;
    L.gx = ig * ig * ig * ax + 3 * ig * ig * gu * c1x + 3 * ig * gu * gu * c2x + gu * gu * gu * bx;
    L.gy = ig * ig * ig * ay + 3 * ig * ig * gu * c1y + 3 * ig * gu * gu * c2y + gu * gu * gu * by;
    L.len = len;
  }
  function linkPt(L, u, out) {
    var n = L.pts.length - 1, f = clamp(u, 0, 1) * n, i = Math.floor(f);
    if (i >= n) { out.x = L.pts[n].x; out.y = L.pts[n].y; return out; }
    var r = f - i, a = L.pts[i], b = L.pts[i + 1];
    out.x = a.x + (b.x - a.x) * r; out.y = a.y + (b.y - a.y) * r;
    return out;
  }
  var rgba = function (c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + clamp(a, 0, 1).toFixed(3) + ')'; };
  var webPulses = [], pulseAcc = 0, tmpPt = { x: 0, y: 0 };
  var webFontReady = false;
  if (document.fonts && document.fonts.load) document.fonts.load('600 11px Cinzel').then(function () { webFontReady = true; }, function () {});

  /* ---- round-3 "Weaver's Threads" interaction: hover glow, pluck / drag like a harp string, ember bursts ---- */
  var wDrag = null, wHoverL = null, webThrHover = false, wPx = { x: -1e4, y: -1e4, on: false }, webSparks = [], WSNAP = 96, WSTRETCH = 170;
  function nearestLink(x, y, maxD) {
    var best = null, bestD = maxD * maxD, bestU = 0.5;
    for (var i = 0; i < WEB_LINKS.length; i++) {
      var L = WEB_LINKS[i]; if (L.draw < 0.98) continue;
      var pts = L.pts, n = pts.length - 1;
      for (var j = 0; j < n; j++) {
        var a = pts[j], b = pts[j + 1], vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy || 1;
        var tt = clamp(((x - a.x) * vx + (y - a.y) * vy) / l2, 0, 1), px = a.x + vx * tt - x, py = a.y + vy * tt - y, d2 = px * px + py * py;
        if (d2 < bestD) { bestD = d2; best = L; bestU = (j + tt) / n; }
      }
    }
    return best ? { L: best, u: clamp(bestU, 0.1, 0.9) } : null;
  }
  function webBurst(x, y, count, crim) {
    for (var i = 0; i < count && webSparks.length < 64; i++) {
      var a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 160;
      webSparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: 0, max: 0.5 + Math.random() * 0.6, s: 6 + Math.random() * 10, crim: !!crim });
    }
  }
  function webPhysics(dt) {
    for (var i = 0; i < WEB_LINKS.length; i++) {
      var L = WEB_LINKS[i];
      if (wDrag && wDrag.L === L) {
        var tx = wPx.x - L.gx, ty = wPx.y - L.gy, d = Math.hypot(tx, ty);
        var f = d > 0 ? (WSTRETCH * (1 - Math.exp(-d / WSTRETCH))) / d : 0;
        var ndx = tx * f, ndy = ty * f;
        L.vx = (ndx - L.dx) / Math.max(dt, 0.001) * 0.4; L.vy = (ndy - L.dy) / Math.max(dt, 0.001) * 0.4;
        L.dx = ndx; L.dy = ndy;
        L.tension = clamp(Math.hypot(ndx, ndy) / WSNAP, 0, 1);
        if (L.tension >= 1) {           // past the threshold the string snaps back and the bond lights up
          linkPt(L, L.gu, tmpPt); webBurst(tmpPt.x, tmpPt.y, 24, L.kind !== 'gold');
          L.flash = 1; endWebDrag();
        }
        continue;
      }
      var tdx = 0, tdy = 0;
      if (wHoverL === L && !wDrag && !RM) { var hx = wPx.x - L.gx, hy = wPx.y - L.gy; if (Math.hypot(hx, hy) < 60) { tdx = hx * 0.22; tdy = hy * 0.22; } }
      var ax = -520 * (L.dx - tdx) - 6.5 * L.vx, ay = -520 * (L.dy - tdy) - 6.5 * L.vy;
      L.vx += ax * dt; L.vy += ay * dt; L.dx += L.vx * dt; L.dy += L.vy * dt;
      L.tension *= 0.9; L.flash *= 0.94;
      if (Math.abs(L.dx) < 0.01 && Math.abs(L.vx) < 0.01) { L.dx = 0; L.vx = 0; }
      if (Math.abs(L.dy) < 0.01 && Math.abs(L.vy) < 0.01) { L.dy = 0; L.vy = 0; }
    }
  }
  function endWebDrag() {
    if (!wDrag) return;
    wDrag = null;
    if (lenis && !gate.locked && modal.hidden) lenis.start();
    if (typeof cursorEl !== 'undefined' && cursorEl) cursorEl.classList.remove('is-drag');
  }
  function webInteractive() { return stage.classList.contains('in-finale') && fin.state !== 'running' && !document.body.classList.contains('ism-grim-open'); }
  stage.addEventListener('pointermove', function (e) {
    wPx.x = e.clientX; wPx.y = e.clientY; wPx.on = e.pointerType === 'mouse';
  }, { passive: true });
  stage.addEventListener('pointerleave', function () { wPx.on = false; wHoverL = null; });
  stage.addEventListener('pointerdown', function (e) {
    if (!webInteractive() || e.button > 0 || (e.target.closest && e.target.closest('.wnode, .reel, a, button'))) return;
    var hit = nearestLink(e.clientX, e.clientY, e.pointerType === 'mouse' ? 16 : 26);
    if (!hit) return;
    wPx.x = e.clientX; wPx.y = e.clientY;
    hit.L.gu = hit.u; wDrag = { L: hit.L };
    if (lenis) lenis.stop();
    if (typeof cursorEl !== 'undefined' && cursorEl) cursorEl.classList.add('is-drag');
  });
  window.addEventListener('pointerup', function () {
    if (!wDrag) return;
    var L = wDrag.L; if (Math.hypot(L.dx, L.dy) > 6) { linkPt(L, L.gu, tmpPt); webBurst(tmpPt.x, tmpPt.y, 8, L.kind !== 'gold'); }
    L.vx = 0; L.vy = 0; endWebDrag();
  });
  window.addEventListener('pointercancel', endWebDrag);

  /* ---- round-3 nd-5 "Weaver's Threads" 3D: hand-rolled perspective projection ----
     During the auto-draw the whole constellation turns once in 3D perspective (yaw through a full
     turn, with a pitch and roll swing) while the crimson cross-links weave in, then settles facing
     front and stays locked there for readability, with only a subtle idle sway and pointer tilt.
     Reduced motion: no rotation. Pure maths per frame; nothing is allocated or re-created. */
  var WEB_SWING = 0.55;
  var webCam = { rx: 0, ry: 0, rz: 0, F: 3.2, cx: 0, cy: 0, R: 1, on: false };
  var webProjOut = { x: 0, y: 0, k: 1, z: 0 };
  function webProject(X, Y, Z, out) {
    var c = Math.cos(webCam.ry), s = Math.sin(webCam.ry);
    var x1 = X * c + Z * s, z1 = -X * s + Z * c;
    c = Math.cos(webCam.rx); s = Math.sin(webCam.rx);
    var y1 = Y * c - z1 * s, z2 = Y * s + z1 * c;
    c = Math.cos(webCam.rz); s = Math.sin(webCam.rz);
    var x2 = x1 * c - y1 * s, y2 = x1 * s + y1 * c;
    var k = webCam.F / (webCam.F + z2);
    out.x = webCam.cx + x2 * k * webCam.R;
    out.y = webCam.cy + y2 * k * webCam.R;
    out.k = k; out.z = z2;
    return out;
  }
  function webEase(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function webDepthAlpha(k) { return clamp(0.38 + (k - 0.76) / 0.24 * 0.62, 0.32, 1.15); }
  function updateWebCam(t) {
    var C = webCam;
    C.cx = webRect.left + webRect.width / 2;
    C.cy = webRect.top + webRect.height / 2;
    C.R = Math.max(webRect.width, webRect.height) * 0.5;
    if (RM) { C.rx = C.ry = C.rz = 0; C.on = false; return; }
    if (fin.state === 'running') {
      var e = webEase(range(fin.t, 0.42, 1));
      // a swing out and back (not a full revolution): a flat constellation turned through 90 degrees collapses into a line and every
      // portrait lands on top of every other. The swing keeps the depth and the parallax and stays overlap-free, and it is a smooth
      // function of the clock, so the web cannot jump.
      C.ry = Math.sin(e * Math.PI * 2) * WEB_SWING + webPtr.x * 0.06 * e;
      C.rx = Math.sin(e * Math.PI) * 0.3 - webPtr.y * 0.05 * e;
      C.rz = Math.sin(e * Math.PI * 2) * 0.05;
    } else if (fin.state === 'done') {
      // locked facing front: gentle idle sway + slight pointer tilt
      C.ry = Math.sin(t * 0.21) * 0.035 + webPtr.x * 0.07;
      C.rx = Math.sin(t * 0.16 + 1.3) * 0.02 - webPtr.y * 0.045;
      C.rz = Math.sin(t * 0.13) * 0.008;
    } else { C.rx = C.ry = C.rz = 0; }
    C.on = Math.abs(C.rx) + Math.abs(C.ry) + Math.abs(C.rz) > 0.0005;
  }

  /* ---- round-3 nd-5 chapter 1: a single blazing gold thread from the spindle, splitting into trunks ---- */
  function makeOpenThread(bow, ph) {
    var th = { A: { x: 0, y: 0 }, B: { x: 0, y: 0 }, pts: [], bow: bow, ph: ph, draw: 0, alpha: 0, width: 1.9, landed: false };
    for (var i = 0; i <= 30; i++) th.pts.push({ x: 0, y: 0 });
    return th;
  }
  var openRoot = makeOpenThread(-0.22, 0.4), openL = makeOpenThread(0.02, 1.6), openR = makeOpenThread(-0.02, 2.8);
  var openThreads = [openRoot, openL, openR];
  var openHub = { x: 0, y: 0 }, openProj = { x: 0, y: 0, k: 1, z: 0 };
  function openProject(x, y, out) {
    if (webCam.on) { webProject((x - webCam.cx) / webCam.R, (y - webCam.cy) / webCam.R, 0, openProj); out.x = openProj.x; out.y = openProj.y; }
    else { out.x = x; out.y = y; }
    return out;
  }
  // nd-5 computeThread: cubic curve with the same gentle sway
  function computeOpenThread(th, t) {
    var A = th.A, B = th.B, dx = B.x - A.x, dy = B.y - A.y, len = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = -dy / len, ny = dx / len;
    var sway = RM ? 0 : Math.sin(t * 0.8 + th.ph) * len * 0.012 + Math.sin(t * 1.9 + th.ph * 2) * 1.2;
    var b = th.bow * len + sway;
    var c1x = A.x + dx * 0.33 + nx * b, c1y = A.y + dy * 0.33 + ny * b;
    var c2x = A.x + dx * 0.67 + nx * b * 0.85, c2y = A.y + dy * 0.67 + ny * b * 0.85;
    var n = th.pts.length - 1;
    for (var i = 0; i <= n; i++) {
      var u = i / n, iu = 1 - u;
      th.pts[i].x = iu * iu * iu * A.x + 3 * iu * iu * u * c1x + 3 * iu * u * u * c2x + u * u * u * B.x;
      th.pts[i].y = iu * iu * iu * A.y + 3 * iu * iu * u * c1y + 3 * iu * u * u * c2y + u * u * u * B.y;
    }
  }
  function openOut(x) { x = clamp(x, 0, 1); return 1 - Math.pow(1 - x, 3); }
  function layoutOpening(t) {
    if (RM || fin.state !== 'running') {
      for (var z = 0; z < openThreads.length; z++) {
        openThreads[z].draw = 0; openThreads[z].alpha = 0;
        if (fin.state === 'idle') openThreads[z].landed = false;
      }
      return;
    }
    var f = fin.t, W = webRect.width, H = webRect.height;
    var split = smooth(range(f, 0.16, 0.29));
    var ch1Glow = 1 + 0.6 * smooth(range(f, 0.02, 0.10)) * (1 - split);
    var rotDim = 1 - 0.32 * Math.sin(Math.PI * smooth(range(f, 0.42, 0.95)));
    openProject(webRect.left + W * 0.48, webRect.top + H * 0.43, openHub);
    openProject(webRect.left + W * 0.30, webRect.top + H * 0.02, openRoot.A);
    openRoot.B.x = openHub.x; openRoot.B.y = openHub.y;
    openRoot.draw = openOut(range(f, 0, 0.075));
    openRoot.alpha = (1 - smooth(range(f, 0.55, 0.82))) * ch1Glow;
    openRoot.width = 2.1;

    var prime = openOut(range(f, 0.065, 0.17));
    for (var k = 1; k <= 2; k++) {
      var th = openThreads[k], left = k === 1;
      var dest = left ? WEB_BY_ID[OPEN_L_DEST] : WEB_BY_ID[HUB];
      th.A.x = openHub.x; th.A.y = openHub.y;
      openProject(webRect.left + W * (left ? -0.03 : 1.03), webRect.top + H * (left ? 0.46 : 0.39), th.B);
      th.B.x = clamp(th.B.x, 8, CW - 8);
      th.B.x = lerp(th.B.x, dest.hx, split); th.B.y = lerp(th.B.y, dest.hy, split);
      th.draw = prime;
      th.alpha = ch1Glow * lerp(1, 0.9, split) * rotDim * (1 - smooth(range(f, 0.68, 0.96)));
      th.width = lerp(2.1, 1.5, split);
      th.bow = left ? lerp(0.02, 0.10, split) : lerp(-0.02, -0.10, split);
    }
    for (var i = 0; i < openThreads.length; i++) {
      var o = openThreads[i];
      computeOpenThread(o, t);
      if (o.draw >= 0.999 && !o.landed) { o.landed = true; webBurst(o.B.x, o.B.y, 12, false); }
    }
  }
  // progress along a figure's own labelled branch; first-ring figures reach it along the opening thread
  function branchAlong(n, along) {
    if (TRUNK_R.indexOf(n.id) >= 0) { var bx = clamp((along - 0.45) / 0.55, 0, 1); return bx * bx; }
    return along;
  }
  function drawOpening(c, t, small) {
    if (RM || fin.state !== 'running') return;
    var f = fin.t, wv = small ? 0.75 : 1;
    for (var i = 0; i < openThreads.length; i++) {
      var th = openThreads[i];
      if (th.draw <= 0.001 || th.alpha <= 0.01) continue;
      var n = th.pts.length - 1, end = th.draw * n, m = Math.floor(end), fr = end - m, pts = th.pts;
      c.beginPath(); c.moveTo(pts[0].x, pts[0].y);
      for (var j = 1; j <= m && j <= n; j++) c.lineTo(pts[j].x, pts[j].y);
      var hx = pts[Math.min(m, n)].x, hy = pts[Math.min(m, n)].y;
      if (fr > 0 && m < n) { hx = pts[m].x + (pts[m + 1].x - pts[m].x) * fr; hy = pts[m].y + (pts[m + 1].y - pts[m].y) * fr; c.lineTo(hx, hy); }
      var a = th.alpha;
      c.strokeStyle = rgba(GOLD, a * 0.09); c.lineWidth = th.width * 10 * wv; c.stroke();
      c.strokeStyle = rgba(GOLD, a * 0.32); c.lineWidth = th.width * 3.4 * wv; c.stroke();
      c.strokeStyle = rgba(GOLD_HI, a * 0.95); c.lineWidth = Math.max(0.8, th.width * 1.05 * wv); c.stroke();
      if (th.draw < 0.999) {
        var sz = (small ? 48 : 76) * (0.85 + 0.15 * Math.sin(t * 20));
        c.globalAlpha = clamp(a, 0, 1);
        c.drawImage(SPR_GOLD, hx - sz / 2, hy - sz / 2, sz, sz);
        c.drawImage(SPR_GOLD, hx - sz / 5, hy - sz / 5, sz * 0.4, sz * 0.4);
        c.globalAlpha = 1;
      }
    }
    var sc = small ? 0.7 : 1;
    var spA = clamp(f / 0.025, 0, 1) * (1 - smooth(range(f, 0.55, 0.82)));
    if (spA > 0.01) {
      var ss = (70 + Math.sin(t * 2.2) * 8) * sc;
      c.globalAlpha = spA * 0.9;
      c.drawImage(SPR_GOLD, openRoot.A.x - ss / 2, openRoot.A.y - ss / 2, ss, ss);
    }
    var hubA = clamp(range(f, 0.04, 0.08), 0, 1) * (1 - smooth(range(f, 0.68, 0.96)));
    if (hubA > 0.01) {
      var hs = (54 + Math.sin(t * 3) * 6) * sc * (1 + 0.6 * smooth(range(f, 0.06, 0.12)) * (1 - smooth(range(f, 0.16, 0.29))));
      c.globalAlpha = hubA;
      c.drawImage(SPR_GOLD, openHub.x - hs / 2, openHub.y - hs / 2, hs, hs);
    }
    c.globalAlpha = 1;
  }

  function tickWeb(now, p, dt) {
    var o = parseFloat(finaleEl.style.opacity || 0);
    var pull = range(p, BOUNDS[CI.web] - WIPE / 2, PULL_END);
    var active = pull > 0 && isCh(currentChapter, 'web');
    if (!active) {
      // Crash fix: the canvas used to be shrunk to 1x1 here and re-allocated on the next frame in the finale,
      // so a slow scroll around the boundary re-created its backing store over and over. It is now
      // allocated once and only cleared when the finale is left.
      if (webSelPrev !== null || webLabVer !== -1 || webPinId || webFocusId || webHoverId) { webResetSel(); webSelPrev = null; webLabVer = -1; WEB_LINKS.forEach(function (L) { L.tgt = null; L.vis = false; L.cur = null; L.lel.classList.remove('is-on'); L.lead.classList.remove('is-on'); }); webActEl.classList.remove('is-on'); webHintEl.classList.remove('is-on'); webSrEl.textContent = ''; }
      if (webCanvas._dirty) { wctx.setTransform(1, 0, 0, 1, 0, 0); wctx.clearRect(0, 0, webCanvas.width, webCanvas.height); webCanvas._dirty = false; webPulses.length = 0; pulseAcc = 0; webSparks.length = 0; var settled = fin.state === 'done' || RM; WEB_LINKS.forEach(function (L) { L.landed = settled; L.dx = L.dy = L.vx = L.vy = 0; }); if (settled) WEB_NODES.forEach(function (n) { n.arrived = true; n.arrT = 0; }); }
      return;
    }
    if (!webCanvasAllocated) {
      webCanvasAllocated = true;
      resizeWeb();
      loadFinaleAssets();
    }
    webCanvas._dirty = true;
    var t = now / 1000;
    var fp = fin.t * 0.75; // old scroll-scrubbed timeline units: the last thread finishes at 0.72
    // pointer parallax (smoothed)
    webPtr.x += (webPtr.tx - webPtr.x) * 0.06;
    webPtr.y += (webPtr.ty - webPtr.y) * 0.06;
    webCalm += ((webSelNow() ? 1 : 0) - webCalm) * (RM ? 1 : 0.12);
    var par = RM ? 0 : (VW < 768 ? 6 : 16) * (1 - 0.7 * webCalm);   // while a figure is revealed the drift relaxes, so its labels keep their clearance

    webFrame++;
    var sel = webSelNow();
    var lit = {};
    if (sel) { lit[sel] = 1; WEB_LINKS.forEach(function (L) { if (L.a === sel || L.b === sel) { lit[L.a] = 1; lit[L.b] = 1; } }); }
    // the readout can settle into place after the web was first laid out: re-lay once, never while the web is drawing
    if (fin.state !== 'running' && webFrame % 20 === 0) { measureReadout(); if (webLayoutSig.indexOf('|' + webRoSig + '|') < 0) resizeWeb(); }

    updateWebCam(t);
    // in a short web the perspective zoom is capped so the figures still fit without touching
    var scCap = clamp((webRect.height - 20) / (3.3 * 2 * (WEB_NODES[0].r || 40)), 0.72, 1.4);
    WEB_NODES.forEach(function (n) {
      if (!n.slide) {
        var target = smooth(range(pull, 0.94, 1));
        n.appear += (target - n.appear) * (RM ? 0.5 : 0.18);
        // threads polish: the Hades node stays hidden while the portal circle is drawn and appears
        // at full size and opacity on the first frame the portal is gone. Never both.
        if (n.id === HUB) { target = pull >= PULL_DONE ? 1 : 0; n.appear = target; }
        if (Math.abs(target - n.appear) < 0.002) n.appear = target;
      }
      var litT = sel ? (lit[n.id] ? 1 : -0.6) : 0;
      n.lit = RM ? litT : n.lit + (litT - n.lit) * 0.15;
      if (n.ex || n.ey) { var ed = Math.exp(-dt * 9); n.ex *= ed; n.ey *= ed; if (Math.abs(n.ex) < 0.05) n.ex = 0; if (Math.abs(n.ey) < 0.05) n.ey = 0; }
      n.pluck = (n.pluck || 0) * 0.92;
      var sway = RM ? 0 : Math.sin(t * 0.7 + n.ph) * 3 * (1 - 0.7 * webCalm);
      var fx = webRect.left + n.lx + (n.ex || 0) + webPtr.x * par * n.d;
      var fy = webRect.top + n.ly + (n.ey || 0) + webPtr.y * par * n.d * 0.7 + sway;
      if (webCam.on) {
        // depth: each figure sits at its own z (parallax depth d), in units of the web radius
        webProject((fx - webCam.cx) / webCam.R, (fy - webCam.cy) / webCam.R, (0.72 - n.d) * 0.9 * Math.min(1, Math.abs(Math.sin(webCam.ry)) * 2.2 + Math.abs(webCam.rx) * 1.5), webProjOut); // flat when facing front, so the settled web keeps its layout
        n.hx = webProjOut.x; n.hy = webProjOut.y; n.pk = webProjOut.k;
      } else { n.hx = fx; n.hy = fy; n.pk = 1; }
    });
    // lay every thread between the home positions, then ride the arriving figures along them
    for (var cl = 0; cl < WEB_LINKS.length; cl++) computeLink(WEB_LINKS[cl], t);
    layoutOpening(t);
    WEB_NODES.forEach(function (n) {
      var sc;
      if (n.slide) {
        var m = range(fin.t, n.slide[2], n.slide[3]), along = m * m * (3 - 2 * m);
        n.slideM = m;
        if (m >= 1) { n.sx = n.hx; n.sy = n.hy; }
        else if (n.id === OPEN_L && fin.state === 'running') { linkPt(openL, along, tmpPt); n.sx = tmpPt.x; n.sy = tmpPt.y; }
        else if (TRUNK_R.indexOf(n.id) >= 0 && fin.state === 'running') {
          // nd-5: first ride the opening trunk, then branch off onto the figure's own curve. Both legs ease to a stop at the hub and the two
          // are cross-faded, so the hand-off has no corner (it used to change direction and speed abruptly at along = .45).
          var xt = clamp(along / 0.45, 0, 1);
          linkPt(openR, 1 - (1 - xt) * (1 - xt), tmpPt);
          var bl = smooth(xt);
          var tx = tmpPt.x + (n.slideL.pts[0].x - openR.B.x) * bl, ty = tmpPt.y + (n.slideL.pts[0].y - openR.B.y) * bl;
          linkPt(n.slideL, branchAlong(n, along), tmpPt);
          var wb = smooth(range(along, 0.3, 0.62));
          n.sx = tx + (tmpPt.x - tx) * wb; n.sy = ty + (tmpPt.y - ty) * wb;
        }
        else { linkPt(n.slideL, branchAlong(n, along), tmpPt); n.sx = tmpPt.x; n.sy = tmpPt.y; }
        if (m >= 1 && !n.arrived) { n.arrived = true; n.arrT = now; if (!RM && fin.state === 'running') webBurst(n.sx, n.sy, 14, false); }
        if (m < 1) n.arrived = false;
        n._ramp = clamp(m / 0.16, 0, 1);
        sc = (0.42 + 0.58 * (1 - Math.pow(1 - m, 3))) * (1 + Math.max(0, n.lit) * 0.06);
        sc *= lerp(1, n.pk, m);
      } else {
        n.sx = n.hx; n.sy = n.hy;
        sc = (0.6 + 0.4 * n.appear) * (1 + Math.max(0, n.lit) * 0.06) * n.pk;
      }
      sc = Math.min(sc, scCap);
      n._sc = sc;
    });
    // (no per-frame separation: the layout is solved once in layoutWeb, so nothing here can push a figure around)
    // A figure riding its thread only materialises as it clears the figures that are already established (its parent, the ones that arrived,
    // the ones that set out before it), so portraits never visibly pile on each other during the draw. The thread's glowing needle-head
    // carries the journey meanwhile. Both the distances and the fade are continuous, so nothing pops.
    WEB_NODES.forEach(function (n) {
      if (!n.slide) return;
      if (n.slideM >= 1) { n.appear = 1; return; }
      var cl = 1, rn = n.r * n._sc;
      WEB_NODES.forEach(function (o) {
        if (o === n || o.appear < 0.02) return;
        if (o.slide && !(o.slideM >= 1 || o.slide[2] < n.slide[2])) return;
        var rr = rn + o.r * o._sc, c = smooth(clamp((Math.hypot(n.sx - o.sx, n.sy - o.sy) - rr * 0.9) / (rr * 0.14), 0, 1));   // invisible until the discs touch; full well inside the resting gap of the layout
        cl = Math.min(cl, 1 - clamp(o.appear * 2, 0, 1) * (1 - c));
      });
      n.appear = Math.min(n._ramp, cl);
    });
    var turnN = Math.min(1, Math.abs(Math.sin(webCam.ry)) * 2.2 + Math.abs(webCam.rx) * 1.5);
    WEB_NODES.forEach(function (n) {
      var sc = n._sc;
      var nolab = !(RM || fin.state === 'done' || fin.t >= 0.97) || (n.slide ? (n.slideM || 0) < 1 : n.appear < 0.95);
      if (nolab !== n._nl) { n.el.classList.toggle('is-nolabel', nolab); n._nl = nolab; }
      if (webCam.on || n._zc) { var zs = webCam.on ? String(Math.round(100 + n.pk * 100)) : ''; if (zs !== n._z) { n.el.style.zIndex = zs; n._z = zs; } n._zc = webCam.on; }
      var tf = 'translate3d(' + (n.sx - webRect.left - n.r).toFixed(1) + 'px,' + (n.sy - webRect.top - n.r).toFixed(1) + 'px,0) scale(' + sc.toFixed(3) + ')';
      if (tf !== n._tf) { n.el.style.transform = tf; n._tf = tf; }
      var op = n.appear.toFixed(3);
      if (op !== n._op) { n.el.style.opacity = op; n._op = op; n.el.classList.toggle('is-hidden', n.appear < 0.05); }
      var dim = !!sel && !lit[n.id];
      if (dim !== n._dim) { n.el.classList.toggle('is-dim', dim); n._dim = dim; }
      var on = !!sel && sel === n.id;
      if (on !== n._on) { n.el.classList.toggle('is-lit', on); n._on = on; }
    });

    var canPlay = webInteractive();
    if (!canPlay && wDrag) endWebDrag();
    if (canPlay && wPx.on && !wDrag) {
      var hh = nearestLink(wPx.x, wPx.y, 16); var nl = hh ? hh.L : null;
      if (nl && nl !== wHoverL) nl.gu = hh.u;
      wHoverL = nl;
    } else if (!wDrag) wHoverL = null;
    webPhysics(Math.min(dt, 1 / 30));
    var thrOn = !!(wHoverL || wDrag);
    if (thrOn !== webThrHover) { webThrHover = thrOn; stage.classList.toggle('web-thread-hover', thrOn); if (typeof cursorEl !== 'undefined' && cursorEl) cursorEl.classList.toggle('is-hover', thrOn); }

    var c = wctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, webCanvas.width, webCanvas.height);
    c.setTransform(WDPR, 0, 0, WDPR, -cvL * WDPR, -cvT * WDPR);
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round'; c.lineJoin = 'round';
    var small = VW < 768;
    drawOpening(c, t, small);
    for (var i = 0; i < WEB_LINKS.length; i++) {
      var L = WEB_LINKS[i];
      var d;
      if (L.child) { var mm = range(fin.t, L.child.slide[2], L.child.slide[3]); d = branchAlong(L.child, mm * mm * (3 - 2 * mm)); }
      else d = smooth(range(fin.t, L.win[0], L.win[1]));
      L.draw = d;
      var isLit = sel && (L.a === sel || L.b === sel);
      var litT2 = isLit ? 1 : sel ? -1 : 0;
      L.lit = RM ? litT2 : L.lit + (litT2 - L.lit) * 0.12;
      if (d <= 0.001) continue;
      var hvT = (wHoverL === L || (wDrag && wDrag.L === L)) ? 1 : 0;
      L.hover += (hvT - L.hover) * 0.2;
      var base = L.kind === 'gold' ? GOLD : CRIM, hi = L.kind === 'gold' ? GOLD_HI : CRIM_HI;
      if (L.tension > 0.02 && L.kind === 'gold') base = [Math.round(lerp(base[0], 214, L.tension)), Math.round(lerp(base[1], 70, L.tension)), Math.round(lerp(base[2], 44, L.tension))];
      var a = L.lit < 0 ? 0.85 * (1 + L.lit * 0.86) + L.flash * 0.5 : clamp(0.85 + L.lit * 0.6 + L.flash * 0.5, 0.18, 1.4);   // unrelated threads fall to ~12%
      var n = L.pts.length - 1, end = d * n, m = Math.floor(end), f = end - m;
      c.beginPath();
      c.moveTo(L.pts[0].x, L.pts[0].y);
      for (var j = 1; j <= m && j <= n; j++) c.lineTo(L.pts[j].x, L.pts[j].y);
      var hx = L.pts[Math.min(m, n)].x, hy = L.pts[Math.min(m, n)].y;
      if (f > 0 && m < n) { hx = L.pts[m].x + (L.pts[m + 1].x - L.pts[m].x) * f; hy = L.pts[m].y + (L.pts[m + 1].y - L.pts[m].y) * f; c.lineTo(hx, hy); }
      var boost = 1 + Math.max(0, L.lit) * 1.2 + L.hover * 0.8 + L.flash * 1.2;
      var wv = small ? 0.7 : 1;
      if (webCam.on) { var kk = ((L.A.pk || 1) + (L.B.pk || 1)) / 2; wv *= kk; a *= webDepthAlpha(kk); }
      c.strokeStyle = rgba(base, a * 0.08 * boost); c.lineWidth = (12 + Math.max(0, L.lit) * 8 + L.hover * 6 + L.flash * 8) * wv; c.stroke();
      c.strokeStyle = rgba(base, a * 0.28 * boost); c.lineWidth = (4 + Math.max(0, L.lit) * 2 + L.hover * 1.5) * wv; c.stroke();
      c.strokeStyle = rgba(hi, a * 0.9); c.lineWidth = Math.max(0.8, 1.4 * wv); c.stroke();
      if (d < 0.999) { // the needle-head of a thread being woven (a riding figure carries a larger glow around it)
        var sz = (L.child ? L.child.r * 2.6 : 40) * (0.8 + 0.2 * Math.sin(t * 20));
        c.globalAlpha = 1;
        c.drawImage(L.kind === 'gold' ? SPR_GOLD : SPR_CRIM, hx - sz / 2, hy - sz / 2, sz, sz);
        L.landed = false;
      } else if (!L.landed) { L.landed = true; if (!RM) webBurst(hx, hy, 12, L.kind !== 'gold'); }  // the needle reaches the figure
    }
    // arrival halo: a ring opens around each figure as it lands
    for (var hn = 0; hn < WEB_NODES.length; hn++) {
      var N = WEB_NODES[hn]; if (!N.arrT || RM) continue;
      var ha = (now - N.arrT) / 750; if (ha >= 1) { N.arrT = 0; continue; }
      var he = 1 - Math.pow(1 - ha, 3);
      c.globalAlpha = (1 - ha) * 0.9;
      c.strokeStyle = 'rgba(240,212,154,1)'; c.lineWidth = 2.2 * (1 - ha) + 0.6;
      c.beginPath(); c.arc(N.sx, N.sy, N.r * (1.02 + 0.75 * he), 0, Math.PI * 2); c.stroke();
    }
    c.globalAlpha = 1;
    // pulses run along finished threads — the web breathes
    pulseAcc += dt * (RM ? 1.5 : 5);
    var guard = 0;
    while (pulseAcc > 1 && guard++ < 4) {
      pulseAcc -= 1;
      var Lp = WEB_LINKS[Math.floor(Math.random() * WEB_LINKS.length)];
      if (Lp.draw > 0.98 && webPulses.length < 30) webPulses.push({ L: Lp, t: 0, sp: rand(160, 320) / Math.max(80, Lp.len || 200), dir: Math.random() < 0.5 ? 1 : -1, s: rand(12, 22) });
    }
    WEB_LINKS.forEach(function (L2) { if (L2.lit > 0.4 && Math.random() < dt * 4 && webPulses.length < 50) webPulses.push({ L: L2, t: 0, sp: rand(260, 420) / Math.max(80, L2.len || 200), dir: 1, s: rand(16, 26) }); });
    for (var q = webPulses.length - 1; q >= 0; q--) {
      var pu = webPulses[q];
      pu.t += pu.sp * dt;
      if (pu.t >= 1 || pu.L.draw < 0.98) { webPulses.splice(q, 1); continue; }
      linkPt(pu.L, pu.dir > 0 ? pu.t : 1 - pu.t, tmpPt);
      c.globalAlpha = clamp(Math.sin(pu.t * Math.PI) * (0.6 + Math.max(0, pu.L.lit) * 0.4) * (pu.L.lit < 0 ? 1 + pu.L.lit * 0.85 : 1), 0, 1);
      c.drawImage(pu.L.kind === 'gold' ? SPR_GOLD : SPR_CRIM, tmpPt.x - pu.s / 2, tmpPt.y - pu.s / 2, pu.s, pu.s);
    }
    for (var sq = webSparks.length - 1; sq >= 0; sq--) {
      var sp = webSparks[sq];
      sp.life += dt; if (sp.life >= sp.max) { webSparks.splice(sq, 1); continue; }
      sp.vx *= 0.94; sp.vy = sp.vy * 0.94 + 60 * dt; sp.x += sp.vx * dt; sp.y += sp.vy * dt;
      var sl = 1 - sp.life / sp.max, ss = sp.s * (0.4 + 0.6 * sl);
      c.globalAlpha = sl;
      c.drawImage(sp.crim ? SPR_CRIM : SPR_GOLD, sp.x - ss / 2, sp.y - ss / 2, ss, ss);
    }
    c.globalAlpha = 1;

    c.globalCompositeOperation = 'source-over';
    // thread labels are DOM pills (#webLabels), shown only for the selected figure
    updateWebLabels(dt, sel);
    var hintOn = (fin.state === 'done' || RM) && !sel;
    if (hintOn !== webHintOn) { webHintOn = hintOn; webHintEl.classList.toggle('is-on', hintOn); }
    var hintTxt = webTouch.matches ? 'Tap a god to reveal their ties' : 'Hover over a god to reveal their ties';
    if (webHintEl.textContent !== hintTxt) webHintEl.textContent = hintTxt;
  }
  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
    c.lineTo(x + r, y + h); c.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5); c.closePath();
  }
  stage.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    webPtr.tx = clamp((e.clientX / VW) * 2 - 1, -1, 1);
    webPtr.ty = clamp((e.clientY / VH) * 2 - 1, -1, 1);
  }, { passive: true });

  /* ------------------------------------------------------------------ *
   * Main loop
   * ------------------------------------------------------------------ */
  var smoothP = null, lastFrameT = 0;
  function frame(timeMs) {
    var now = performance.now();
    if (lenis && !HAS_GSAP) lenis.raf(timeMs);
    if (nativeHoldY !== null) {
      if (guide.on || cut.on || gate.locked || now > nativeHoldUntil) nativeHoldY = null;
      else if (Math.abs(window.scrollY - nativeHoldY) > 1) stopNow(nativeHoldY);
    }
    if (guide.on && lenis && !RM && now - lastUncancelable < 300) {
      window.scrollTo(0, guideProgress(now) * maxScroll());
    }
    if (guide.on) {
      if (RM) {
        if (now - guide.start >= 180 && !guide.rmDone) {
          guide.rmDone = true;
          stopNow(guide.to * maxScroll()); smoothP = guide.to; updateDom(smoothP); render(smoothP);
        }
        if (now - guide.start >= 260 && (cutFrameReady(guide.to) || now - guide.start >= 1000)) endGuide();
      } else {
        if (!lenis) {
          var gp = guideProgress(now);
          window.scrollTo(0, gp * maxScroll());
          smoothP = gp;
        }
        if (now - guide.start >= guide.dur + 30) endGuide();
      }
    }
    if (fin.state === 'running' && finLock !== null && !cut.on) {
      if (Math.abs(window.scrollY - finLock) > 1) stopNow(finLock);
    }
    var target = getProgress();
    if (!gate.locked && !gate.entering && !gate.pendingLock && target < journeyTop() - 0.0001) {
      target = journeyTop();
      stopNow(target * maxScroll());
      if (smoothP === null || smoothP < target) smoothP = target;
      needsRender = true;
    }
    // Free scrolling still glides automatically through the final Hades portal.
    if (!guidedOn() && !guide.on && !gate.locked && !gate.entering && !gate.pendingLock && !cut.on &&
        !freeCancel && freeDir > 0 &&
        target >= BOUNDS[CI.web] - WIPE / 2 && target < PULL_END - .001) {
      beginGuide(PULL_END, CI.web, 'finale');
      target = getProgress();
    }
    if (target < BOUNDS[CI.web] - WIPE) freeCancel = false;
    var dt = lastFrameT ? Math.min(0.05, Math.max(0.001, (now - lastFrameT) / 1000)) : 1 / 60;
    lastFrameT = now;
    if (smoothP === null) smoothP = target;
    // inertia: trail the scroll and keep gliding after it stops (~0.075 per 60fps frame)
    var k = 1 - Math.pow(1 - (RM ? 0.3 : 0.075), dt * 60);
    smoothP += (target - smoothP) * k;
    if (Math.abs(target - smoothP) < 0.00002) smoothP = target;
    else needsRender = true;
    var p = smoothP;
    var changed = Math.abs(p - lastP) > 0.00002 || Math.abs(target - smoothP) >= 0.00002;
    // the finale clock runs on time, not scroll: keep the DOM (reel, caption) in sync while it weaves
    if (!changed && fin.state === 'running' && p > BOUNDS[CI.web] - WIPE) { updateDom(p); needsRender = true; }
    if (changed) { updateDom(p); lastMoveT = now; }
    planDecode(p);

    // gate: return-to-gate lock, fly-through, hover glow, compact pan
    if (gate.pendingLock && p < 0.003 && target < 0.002) lockGate();
    // nothing gets past the gate until Greek is chosen (guards programmatic / find-in-page scrolls)
    if (gate.locked && !gate.entering && !gate.pendingLock && window.scrollY > 2) {
      if (lenis) lenis.scrollTo(0, { immediate: true, force: true }); else window.scrollTo(0, 0);
      smoothP = 0; target = 0; p = 0; changed = true; updateDom(0);
    }
    if (gate.flying) gate.fly = easeInOut((now - gate.flyStart) / gate.flyDur) * 0.999 + 0.001;
    var gateAnim = false;
    if (currentChapter === 0 || (p < BOUNDS[1] + WIPE)) {
      for (var i = 0; i < PORTALS.length; i++) {
        var pt = PORTALS[i];
        var want = (gate.hover === i || gate.focus === i) && !gate.entering ? 1 : 0;
        if (gate.entering && i === FLY) want = 1;
        pt.hover += (want - pt.hover) * 0.12;
        pt.seal *= 0.965;
        if (pt.seal < 0.01) pt.seal = 0;
        if (Math.abs(want - pt.hover) > 0.003 || pt.seal > 0) gateAnim = true;
      }
      if (gateCompact) {
        var f = gate.focus >= 0 ? gate.focus : gate.hover;
        var uT = gate.entering ? PORTALS[FLY].u : f >= 0 ? PORTALS[f].u : 0.5 + (RM ? 0 : 0.36 * Math.sin(now / 1000 * 0.11));
        gate.u += (uT - gate.u) * (RM ? 0.3 : 0.05);
      }
    }

    var curKey = keyOf(currentChapter);
    gvSync(p);
    var animated = !RM && (curKey === 'gate' || (gateVisible(p) && gvUsable()) || curKey === 'poseidon' || curKey === 'hecate' ||
      (curKey === 'cerberus' && chapterFrame(CI.cerberus, p) > 0.35));
    if (curKey === 'web' && !RM && (Math.abs(webPtr.tx - webPtr.x) > 0.002 || Math.abs(webPtr.ty - webPtr.y) > 0.002)) animated = true;
    if (changed || needsRender || animated || gate.flying || gateAnim) {
      render(p);
      needsRender = false;
      if (curKey === 'styx') positionDrop();
      if (currentChapter === 0) placePortals();
    }
    lastP = p;
    scrollVel *= 0.9;
    if (typeof reelPreview !== 'undefined' && reelPreview && (!finaleEl.classList.contains('is-live') || document.body.classList.contains('ism-grim-open'))) stopReelPreview();
    tickCharge(now);
    tickSea();
    tickFx(now);
    tickFinale(now, p);
    tickWeb(now, p, dt);
    drawPortalLift();
    controlledY = nativeHoldY !== null ? nativeHoldY : finLock !== null ? finLock : window.scrollY;
    if (!HAS_GSAP) requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------ *
   * TRIAL I — Zeus: call the lightning (press & hold)
   * ------------------------------------------------------------------ */
  var chargeBtn = $('#chargeBtn'), chargeFill = $('#chargeFill'), boltHint = $('#boltHint'), boltIns = $('#boltInscription');
  var trialBolt = $('#trialBolt');
  var CIRC = 2 * Math.PI * 44;
  chargeFill.style.strokeDasharray = CIRC.toFixed(1);
  chargeFill.style.strokeDashoffset = CIRC.toFixed(1);
  var charge = { on: false, v: 0, start: 0, from: 0 };
  function startCharge() {
    if (charge.on) return;
    audio.unlockSfx();
    charge.on = true; charge.start = performance.now(); charge.from = charge.v;
    trialBolt.classList.add('is-charging');
    audio.charge(true);
  }
  function releaseCharge() {
    if (!charge.on) return;
    charge.on = false;
    trialBolt.classList.remove('is-charging');
    audio.charge(false);
    if (charge.v < 1) boltHint.textContent = 'Not enough — hold until the ring closes';
  }
  function tickCharge(now) {
    if (charge.on) {
      charge.v = Math.min(1, charge.from + (now - charge.start) / 1100);
      if (charge.v >= 1) { charge.on = false; trialBolt.classList.remove('is-charging'); audio.charge(false); strike(); }
    } else if (charge.v > 0) {
      charge.v = Math.max(0, charge.v - 0.035);
    }
    var off = (CIRC * (1 - charge.v)).toFixed(1);
    if (off !== chargeFill._o) { chargeFill.style.strokeDashoffset = off; chargeFill._o = off; trialBolt.style.setProperty('--charge', charge.v.toFixed(3)); }
  }
  function strike() {
    charge.v = 0;
    var first = !state.zeus;
    state.zeus = 'struck';
    // a great bolt from the storm, two lesser ones
    spawnBolt(VW * rand(0.38, 0.6), -30, VW * rand(0.42, 0.55), VH * rand(0.55, 0.7), 1);
    setTimeout(function () { spawnBolt(VW * rand(0.05, 0.3), -30, VW * rand(0.15, 0.35), VH * 0.6, 0.6); }, 120);
    setTimeout(function () { spawnBolt(VW * rand(0.7, 0.95), -30, VW * rand(0.65, 0.85), VH * 0.55, 0.6); }, 220);
    flash('rgba(200,220,255,.85)');
    shake();
    burst('storm', 80);
    audio.thunder();
    trialBolt.classList.add('is-struck');
    boltHint.textContent = first ? 'The bolt answers you. Hold again to strike again.' : 'Again the sky splits.';
    boltIns.textContent = '“Only the worthy hold the thunder.” Olympus burns white — and for a heartbeat, the storm obeys you.';
    boltIns.classList.remove('is-new'); void boltIns.offsetWidth; boltIns.classList.add('is-new');
    regrade();
    if (first) { setTrack('zeus', 'Called', '#bcd4ff'); refreshVerdict(); }
  }
  chargeBtn.addEventListener('pointerdown', function (e) { e.preventDefault(); try { chargeBtn.setPointerCapture(e.pointerId); } catch (er) {} startCharge(); });
  chargeBtn.addEventListener('pointerup', releaseCharge);
  chargeBtn.addEventListener('pointercancel', releaseCharge);
  chargeBtn.addEventListener('lostpointercapture', releaseCharge);
  chargeBtn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  chargeBtn.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) startCharge(); }
  });
  chargeBtn.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); releaseCharge(); } });

  /* ------------------------------------------------------------------ *
   * TRIAL II — Poseidon: drag the trident to raise or calm the sea
   * ------------------------------------------------------------------ */
  var trident = $('#trident'), tridentThumb = $('#tridentThumb'), tridentFill = $('#tridentFill');
  var seaBtns = $$('[data-sea]'), seaIns = $('#seaInscription'), trialSea = $('#trialSea');
  var sea = { v: 0.4, dragging: false };
  var seaLevel = 0.4;
  function setSeaValue(v) {
    sea.v = clamp(v, 0, 1);
    var pct = Math.round(sea.v * 100);
    trident.setAttribute('aria-valuenow', pct);
    trident.setAttribute('aria-valuetext', sea.v > 0.75 ? 'Storm' : sea.v < 0.25 ? 'Calm' : 'Restless sea');
    trident.style.setProperty('--v', sea.v.toFixed(3));
  }
  function seaFromPointer(e) {
    var r = $('.trident__track', trident).getBoundingClientRect();
    setSeaValue(1 - (e.clientY - r.top) / r.height);
  }
  trident.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    audio.unlockSfx();
    sea.dragging = true;
    try { trident.setPointerCapture(e.pointerId); } catch (er) {}
    trialSea.classList.add('is-dragging');
    if (lenis) lenis.stop();
    seaFromPointer(e);
  });
  trident.addEventListener('pointermove', function (e) { if (sea.dragging) seaFromPointer(e); });
  function endSeaDrag() {
    if (!sea.dragging) return;
    sea.dragging = false;
    trialSea.classList.remove('is-dragging');
    if (lenis && !gate.locked && modal.hidden) lenis.start();
    commitSea();
  }
  trident.addEventListener('pointerup', endSeaDrag);
  trident.addEventListener('pointercancel', endSeaDrag);
  trident.addEventListener('keydown', function (e) {
    var step = { ArrowUp: 0.1, ArrowRight: 0.1, PageUp: 0.25, ArrowDown: -0.1, ArrowLeft: -0.1, PageDown: -0.25 }[e.key];
    if (e.key === 'Home') { e.preventDefault(); e.stopPropagation(); setSeaValue(0); commitSea(); return; }
    if (e.key === 'End') { e.preventDefault(); e.stopPropagation(); setSeaValue(1); commitSea(); return; }
    if (step == null) return;
    e.preventDefault();
    setSeaValue(sea.v + step);
    commitSea(true);
  });
  function commitSea(quiet) {
    if (sea.v >= 0.75) setSea('storm');
    else if (sea.v <= 0.25) setSea('calm');
    else if (!quiet) seaIns.textContent = 'Further — lift the trident to the storm, or lay it down to calm the deep.';
  }
  seaBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.getAttribute('data-sea');
      setSeaValue(k === 'storm' ? 1 : 0);
      setSea(k);
    });
  });
  function setSea(k) {
    if (state.sea === k) return;
    audio.unlockSfx();
    state.sea = k;
    seaBtns.forEach(function (o) { o.setAttribute('aria-pressed', o.getAttribute('data-sea') === k ? 'true' : 'false'); });
    var s = SEA[k];
    seaIns.textContent = s.inscription;
    seaIns.classList.remove('is-new'); void seaIns.offsetWidth; seaIns.classList.add('is-new');
    tideEl.classList.toggle('is-storm', k === 'storm');
    tideEl.classList.toggle('is-calm', k === 'calm');
    regrade();
    flash(k === 'storm' ? 'rgba(80,200,230,.55)' : 'rgba(200,220,235,.4)');
    if (k === 'storm') { shake(); spawnBolt(VW * 0.7, -20, VW * 0.66, VH * 0.4, 0.55); }
    burst(k === 'storm' ? 'steel' : 'pale', k === 'storm' ? 90 : 40);
    audio.sea(k === 'storm');
    setTrack('sea', s.label, s.track);
    refreshVerdict();
  }
  function tickSea() {
    seaLevel += (sea.v - seaLevel) * 0.06;
    var h = (6 + seaLevel * 40).toFixed(2);
    if (h !== tideEl._h) { tideEl.style.setProperty('--tide', h + '%'); tideEl._h = h; }
  }
  setSeaValue(0.4);

  /* ------------------------------------------------------------------ *
   * TRIAL III — Athena: wisdom or war (the aegis rises)
   * ------------------------------------------------------------------ */
  var aegisBtns = $$('[data-aegis]'), aegisEl = $('#aegis'), aegisIns = $('#aegisInscription');
  aegisBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.getAttribute('data-aegis');
      audio.unlockSfx();
      state.aegis = k;
      aegisBtns.forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
      var a = AEGIS[k];
      aegisEl.classList.remove('is-wisdom', 'is-war', 'is-raised'); void aegisEl.offsetWidth;
      aegisEl.classList.add('is-raised', k === 'war' ? 'is-war' : 'is-wisdom');
      aegisIns.textContent = a.inscription;
      aegisIns.classList.remove('is-new'); void aegisIns.offsetWidth; aegisIns.classList.add('is-new');
      regrade();
      flash(k === 'war' ? 'rgba(255,170,60,.6)' : 'rgba(190,210,240,.5)');
      if (k === 'war') shake();
      burst(k === 'war' ? 'amber' : 'pale', k === 'war' ? 80 : 50);
      audio.choice(k === 'war' ? 0.6 : 1.5);
      if (k === 'wisdom') audio.chime(0);
      setTrack('aegis', a.label, a.track);
      refreshVerdict();
    });
  });

  /* ------------------------------------------------------------------ *
   * TRIAL IV — Medusa: meet her gaze, or avert your eyes
   * ------------------------------------------------------------------ */
  var gazeBtns = $$('[data-gaze]'), gazeIns = $('#gazeInscription');
  gazeBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.getAttribute('data-gaze');
      audio.unlockSfx();
      state.gaze = k;
      gazeBtns.forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
      var g = GAZE[k];
      gazeIns.textContent = g.inscription;
      gazeIns.classList.remove('is-new'); void gazeIns.offsetWidth; gazeIns.classList.add('is-new');
      regrade();
      if (k === 'meet') {
        flash('rgba(255,160,40,.7)');
        petrifyEl.classList.remove('is-on'); void petrifyEl.offsetWidth; petrifyEl.classList.add('is-on', 'is-marked');
        stage.classList.remove('is-stone'); void stage.offsetWidth; stage.classList.add('is-stone');
        setTimeout(function () { stage.classList.remove('is-stone'); }, 2600);
        shake();
        burst('ash', 60);
        audio.stone();
      } else {
        petrifyEl.classList.remove('is-on', 'is-marked');
        stage.classList.remove('is-averted'); void stage.offsetWidth; stage.classList.add('is-averted');
        setTimeout(function () { stage.classList.remove('is-averted'); }, 1800);
        burst('amber', 30);
        audio.hiss();
      }
      setTrack('gaze', g.label, g.track);
      refreshVerdict();
    });
  });

  /* ------------------------------------------------------------------ *
   * TRIAL V — Hecate: light the twin torches, then turn the iron key at the crossroads
   * ------------------------------------------------------------------ */
  var HECATE = {
    start: 'Two dark torches, an iron key. The threshold waits for light.',
    one: 'A torch catches. Black hounds lift their heads; the second brand is still cold.',
    both: 'Twin flames. The hooded goddess turns toward you — and the iron key swings free.',
    locked: 'The lock will not turn in the dark. Light both torches first.',
    open: 'The key turns. Three roads open onto one, and the threshold swings wide toward the dead.'
  };
  var hecBtns = $$('[data-hec]'), hecIns = $('#hecateInscription'), hecTrial = $('#trialHecate');
  function hecSay(txt) {
    hecIns.textContent = txt;
    hecIns.classList.remove('is-new'); void hecIns.offsetWidth; hecIns.classList.add('is-new');
  }
  hecBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.getAttribute('data-hec'), h = state.hecate;
      audio.unlockSfx();
      if (h && h.open) return;
      if (k === 'key') {
        if (!h || !h.L || !h.R) {
          hecTrial.classList.remove('is-nudged'); void hecTrial.offsetWidth; hecTrial.classList.add('is-nudged');
          hecSay(HECATE.locked); audio.hiss();
          return;
        }
        h.open = true;
        b.setAttribute('aria-pressed', 'true');
        hecTrial.classList.add('is-unlocked');
        hecSay(HECATE.open);
        stage.classList.remove('is-hecate-lit', 'is-hecate-open'); void stage.offsetWidth; stage.classList.add('is-hecate-open');
        setTimeout(function () { stage.classList.remove('is-hecate-open'); }, 2600);
        flash('rgba(95,224,207,.5)'); shake(); burst('teal', 50); audio.lock(); audio.chime(0);
        setTrack('hecate', 'Unlocked', '#5fe0cf');
      } else {
        state.hecate = h = h || { L: false, R: false, open: false };
        var side = k === 'torchL' ? 'L' : 'R';
        if (h[side]) return;
        h[side] = true;
        b.setAttribute('aria-pressed', 'true');
        flash('rgba(255,160,50,.5)'); burst('amber', 36); audio.ignite();
        stage.classList.remove('is-hecate-lit'); void stage.offsetWidth; stage.classList.add('is-hecate-lit');
        setTimeout(function () { stage.classList.remove('is-hecate-lit'); }, 1900);
        if (h.L && h.R) {
          $('[data-hec="key"]').removeAttribute('aria-disabled');
          hecSay(HECATE.both);
        } else hecSay(HECATE.one);
        setTrack('hecate', 'Torchlit', '#f0bd62');
      }
      regrade();
      refreshVerdict();
    });
  });

  /* ------------------------------------------------------------------ *
   * TRIAL VI — the Obol
   * ------------------------------------------------------------------ */
  var obol = $('#obol'), tossBtn = $('#tossObol'), obolHint = $('#obolHint'), obolBadge = $('#obolBadge');
  var trialObol = $('#trialObol');
  var drag = null;

  function coinCenter() { var r = obol.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  function overTarget(x, y) {
    if (dropEl._cx == null) return false;
    return Math.hypot(x - dropEl._cx, y - dropEl._cy) < 95;
  }
  obol.addEventListener('pointerdown', function (e) {
    if (state.obol) return;
    e.preventDefault();
    var c = coinCenter();
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: c.x - e.clientX, oy: c.y - e.clientY, moved: false };
    obol.setPointerCapture(e.pointerId);
    obol.classList.add('is-dragging');
    cursorEl.classList.add('is-drag');
    if (lenis) lenis.stop();
    audio.unlockSfx();
  });
  obol.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    obol.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0) rotate(' + (dx * 0.2) + 'deg) scale(1.12)';
    dropEl.classList.toggle('is-hot', overTarget(e.clientX + drag.ox, e.clientY + drag.oy));
  });
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var hit = overTarget(e.clientX + drag.ox, e.clientY + drag.oy) && dropEl.classList.contains('is-on');
    var moved = drag.moved;
    drag = null;
    obol.classList.remove('is-dragging');
    cursorEl.classList.remove('is-drag');
    dropEl.classList.remove('is-hot');
    if (lenis && !gate.locked) lenis.start();
    if (hit) { sinkCoin(); }
    else if (!moved) { tossCoin(); }     // a simple click/tap tosses it
    else {
      obol.style.transition = 'transform .7s cubic-bezier(.34,1.56,.64,1)';
      obol.style.transform = '';
      setTimeout(function () { obol.style.transition = ''; }, 720);
      obolHint.textContent = 'Closer — over the skiff';
    }
  }
  obol.addEventListener('pointerup', endDrag);
  obol.addEventListener('pointercancel', endDrag);
  obol.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tossCoin(); } });
  obol.addEventListener('click', function (e) { if (e.detail === 0) tossCoin(); }); // keyboard-generated clicks
  tossBtn.addEventListener('click', tossCoin);

  function tossCoin() {
    if (state.obol || obol.classList.contains('is-flying')) return;
    audio.unlockSfx();
    if (dropEl._cx == null) positionDrop();
    var c = coinCenter();
    var tx = (dropEl._cx != null ? dropEl._cx : VW / 2) - c.x;
    var ty = (dropEl._cy != null ? dropEl._cy : VH / 2) - c.y;
    var base = obol.style.transform && obol.style.transform.match(/translate3d\(([-\d.]+)px,\s*([-\d.]+)px/);
    var bx = base ? parseFloat(base[1]) : 0, by = base ? parseFloat(base[2]) : 0;
    tx += bx; ty += by;
    obol.classList.add('is-flying');
    if (obol.animate && !RM) {
      var anim = obol.animate([
        { transform: 'translate3d(' + bx + 'px,' + by + 'px,0) rotateY(0deg) scale(1)' },
        { transform: 'translate3d(' + (tx * 0.5) + 'px,' + (ty * 0.5 - 160) + 'px,0) rotateY(900deg) scale(1.3)', offset: 0.5 },
        { transform: 'translate3d(' + tx + 'px,' + ty + 'px,0) rotateY(1800deg) scale(.9)' }
      ], { duration: 900, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'forwards' });
      audio.whoosh();
      anim.onfinish = function () { obol.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0) scale(.9)'; anim.cancel(); sinkCoin(); };
    } else {
      obol.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0)';
      sinkCoin();
    }
  }

  function sinkCoin() {
    obol.classList.add('is-flying');
    var cur = obol.style.transform || '';
    if (obol.animate && !RM) {
      var a = obol.animate([
        { transform: cur, opacity: 1, filter: 'brightness(1)' },
        { transform: cur + ' scale(.2)', opacity: 0, filter: 'brightness(3)' }
      ], { duration: 520, easing: 'ease-in', fill: 'forwards' });
      a.onfinish = passageGranted;
    } else passageGranted();
  }

  function passageGranted() {
    if (state.obol) return;
    state.obol = true;
    audio.coin();
    setTimeout(function () { audio.chime(0); }, 220);
    trialObol.classList.add('is-paid');
    obolBadge.hidden = false;
    loadThumbs(CI.styx);
    dropEl.classList.remove('is-on');
    var stamp = $('#stamp');
    stamp.classList.remove('is-on'); void stamp.offsetWidth; stamp.classList.add('is-on');
    flash('rgba(63,224,197,.6)');
    shake();
    regrade();
    burst('teal', 70);
    setTrack('obol', 'Paid', '#3fe0c5');
    refreshVerdict();
  }
  obolBadge.addEventListener('click', function () { openEpisode('styx'); });

  /* ------------------------------------------------------------------ *
   * TRIAL VI — the Hound
   * ------------------------------------------------------------------ */
  var houndBtns = $$('[data-hound]');
  var houndIns = $('#houndInscription'), houndFeat = $('#houndFeature');
  houndBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.getAttribute('data-hound');
      audio.unlockSfx();
      state.hound = k;
      houndBtns.forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
      var h = HOUND[k];
      houndIns.textContent = h.inscription;
      houndIns.classList.remove('is-new'); void houndIns.offsetWidth; houndIns.classList.add('is-new');
      var ep = EPISODES[h.feature];
      $('#houndFeatureThumb').style.backgroundImage = "url('" + ep.poster + "')";
      $('#houndFeatureTitle').textContent = ep.title + ' ▸';
      houndFeat.hidden = false;
      houndFeat.setAttribute('data-ep', h.feature);
      regrade();
      flash(k === 'chains' ? 'rgba(150,180,220,.45)' : k === 'honey' ? 'rgba(242,167,59,.5)' : 'rgba(255,50,20,.6)');
      if (k === 'defiant') shake();
      burst(h.ember, k === 'defiant' ? 90 : 45);
      audio.choice(k === 'defiant' ? 0.6 : k === 'chains' ? 0.8 : 1.2);
      if (k === 'chains') audio.chains();
      setTrack('hound', h.label, h.track);
      refreshVerdict();
    });
  });
  houndFeat.addEventListener('click', function () { openEpisode(houndFeat.getAttribute('data-ep')); });

  // episode previews in each god chapter
  $$('.preview[data-ep]').forEach(function (b) {
    b.addEventListener('click', function () { openEpisode(b.getAttribute('data-ep')); });
  });

  /* ------------------------------------------------------------------ *
   * Shared trial feedback
   * ------------------------------------------------------------------ */
  function flash(col) {
    flashEl.style.setProperty('--flash', col);
    flashEl.classList.remove('is-on'); void flashEl.offsetWidth; flashEl.classList.add('is-on');
  }
  function shake() {
    if (RM) return;
    stage.classList.remove('is-shaking'); void stage.offsetWidth; stage.classList.add('is-shaking');
    setTimeout(function () { stage.classList.remove('is-shaking'); }, 600);
  }
  function burst(color, n) {
    n = RM ? Math.round(n / 4) : n;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 240;
      particles.push({
        type: 'ember', life: 0, max: 1.5 + Math.random() * 2.5, seed: Math.random() * 100,
        x: VW / 2 + (Math.random() - 0.5) * 120, y: VH * 0.55 + (Math.random() - 0.5) * 80,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, size: 1.5 + Math.random() * 3.5, color: PALETTE[color] ? color : 'ember'
      });
    }
  }
  function setTrack(key, label, color) {
    var item = $('[data-track="' + key + '"]');
    item.classList.add('is-done');
    item.style.setProperty('--track-c', color);
    $('b', item).textContent = label;
    var nm = $('.tracker__t', item).firstChild.textContent;
    item.setAttribute('aria-label', 'Trial ' + $('.tracker__n', item).textContent + ', ' + nm + ': ' + label);
    item.classList.remove('is-pulse'); void item.offsetWidth; item.classList.add('is-pulse');
  }

  /* ------------------------------------------------------------------ *
   * Verdict + curated reel
   * ------------------------------------------------------------------ */
  function verdict() {
    var s = state;
    var might = (s.zeus ? 1 : 0) + (s.sea === 'storm' ? 1 : 0) + (s.aegis === 'war' ? 1 : 0) + (s.gaze === 'meet' ? 1 : 0) + (s.hound === 'defiant' ? 1 : 0) + (s.hound === 'chains' ? 0.5 : 0);
    var wis = (s.sea === 'calm' ? 1 : 0) + (s.aegis === 'wisdom' ? 1 : 0) + (s.gaze === 'avert' ? 1 : 0) + (s.hound === 'honey' ? 1 : 0) + (s.obol ? 1 : 0) + (s.hecate && s.hecate.open ? 1 : 0);
    var none = !s.zeus && !s.sea && !s.aegis && !s.gaze && !s.obol && !s.hound && !(s.hecate && s.hecate.open);
    if (none) return { name: 'Unbound Wanderer', line: 'You called no storm, paid no toll, faced no god. The dead cannot hold what they never weighed — walk on, nameless and free.', grade: '#8a96a3', feature: 'hades' };
    if (might >= 3 && might > wis) return { name: 'Heir of the Thunderbolt', line: 'Storm, spear and stare — you met every god with force. Hades rises from his throne for you, and his brother’s lightning answers in the distance.', grade: '#a9c8ff', feature: 'zeus' };
    if (wis >= 3 && wis > might) return { name: 'Favoured of Athena', line: 'You stilled, you yielded, you paid what was owed. The grey-eyed goddess has been watching — even the unseen king nods to such a mind.', grade: '#c2d4f2', feature: 'athena' };
    if (s.hound === 'chains') return { name: 'Tamer of Tartarus', line: 'As Heracles before you, you dragged the hound to heel. Hades grants you the leash of the gate.', grade: '#7f9bb8', feature: 'cerberus' };
    if (s.gaze === 'meet') return { name: 'The Stone-Touched', line: 'You looked into the Gorgon’s eyes and walked away. Some of you is still stone — the part that will never again be afraid.', grade: '#cfc8b8', feature: 'medusa' };
    if (s.sea === 'storm') return { name: 'Child of the Deep', line: 'You raised the sea over the old temples. Poseidon remembers whoever made his waves taller.', grade: '#3fc4dd', feature: 'poseidon' };
    if (s.obol) return { name: "The Boatman's Kin", line: 'Your obol rang on the skiff’s planks. The ferryman remembers every coin — a seat on the black water is always yours.', grade: '#3fe0c5', feature: 'styx' };
    if (s.hound === 'defiant') return { name: 'Defier of the Gate', line: 'No bribe, no bond — only nerve. The hound remembers the soul who would not kneel.', grade: '#e05a2b', feature: 'cerberus' };
    if (s.hound === 'honey') return { name: 'Honeyed Shade', line: 'You lulled three heads to sleep and slipped through the gate like smoke. Cunning is also a kind of courage.', grade: '#f2a73b', feature: 'cerberus' };
    if (s.hecate && s.hecate.open) return { name: 'Keyholder of the Crossroads', line: 'You lit her twin torches and turned the iron key. Hecate keeps the threshold — and she will know your step at every road that meets.', grade: '#5fe0cf', feature: 'hades' };
    if (s.zeus) return { name: 'Spark of Olympus', line: 'You held the thunder once. It left a light in you the underworld cannot put out.', grade: '#bcd4ff', feature: 'zeus' };
    if (s.sea === 'calm') return { name: 'Stiller of Waves', line: 'Where others raised the storm, you laid the trident down. The drowned temples breathe again because of you.', grade: '#bcd6e6', feature: 'poseidon' };
    return { name: 'Owl-Eyed Wanderer', line: 'You chose the quiet road through every trial. The owl on Athena’s shoulder turns its head to follow you.', grade: '#c2d4f2', feature: 'athena' };
  }

  var verdictEl = $('#verdictName'), verdictLine = $('#verdictLine'), verdictEp = $('#verdictEp'), verdictEpTxt = $('#verdictEpTxt');
  function setVerdictText(v) {
    verdictEl.setAttribute('aria-label', v.name);
    var i = 0;
    verdictEl.innerHTML = v.name.split(' ').map(function (w) {
      return '<span style="display:inline-block;white-space:nowrap">' + w.split('').map(function (c) {
        return '<span class="vl" aria-hidden="true" style="--i:' + (i++) + '">' + c + '</span>';
      }).join('') + '</span>';
    }).join(' ');
    verdictLine.textContent = v.line;
    verdictEpTxt.textContent = 'Watch: ' + EPISODES[v.feature].title;
    verdictEp.setAttribute('data-ep', v.feature);
  }
  function inscribeVerdict() {
    if (!IS_GREEK) return;   // the verdict belongs to the Greek journey
    var v = verdict();
    setVerdictText(v);
    verdictEl.classList.remove('inscribe'); void verdictEl.offsetWidth; verdictEl.classList.add('inscribe');
    if (isCh(currentChapter, 'hades')) { flash('rgba(255,120,40,.45)'); audio.chime(1); }
  }
  function refreshVerdict() {
    if (!IS_GREEK) { buildReel(); return; }   // other realms only keep the episode reel current
    var v = verdict();
    setVerdictText(v);
    var rec = {
      zeus: state.zeus ? 'Called' : 'Uncalled',
      sea: state.sea ? SEA[state.sea].label : 'Untouched',
      aegis: state.aegis ? AEGIS[state.aegis].label : 'Unchosen',
      gaze: state.gaze ? GAZE[state.gaze].label : 'Unmet',
      obol: state.obol ? 'Paid' : 'Unpaid',
      hound: state.hound ? HOUND[state.hound].label : 'Unfaced'
    };
    $$('[data-rec]').forEach(function (b) {
      var k = b.getAttribute('data-rec');
      b.textContent = rec[k];
      b.classList.toggle('is-empty', !state[k]);
    });
    buildReel(v);
    if (isCh(currentChapter, 'hades')) regrade();
  }
  verdictEp.addEventListener('click', function () { openEpisode(verdictEp.getAttribute('data-ep') || 'hades'); });

  var reelTrack = $('#reelTrack');
  var PLAY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  // Realms whose episodes are not out yet (Japanese) show clearly-marked placeholder cards instead of the
  // verdict-ranked reel: a visible COMING SOON badge, no invented episode titles, links to the real channels.
  function buildRealmReel() {
    var R = RLM.reel, esc = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
    var html = R.cards.map(function (c, i) {
      return '<a role="listitem" class="ep ep--soon" href="' + c.href + '" target="_blank" rel="noopener" data-cursor="Follow" style="--i:' + i + '" aria-label="Coming soon — upcoming episode: ' + esc(c.title) + '. Follow on ' + c.where + '">' +
        '<img src="' + c.thumb + '" alt="" loading="lazy" decoding="async">' +
        '<span class="ep__soon">Coming soon</span>' +
        '<span class="ep__play">↗</span>' +
        '<span class="ep__meta"><span class="ep__myth">Upcoming Episode</span><span class="ep__title">' + esc(c.title) + '</span></span></a>';
    }).join('');
    html += R.more.map(function (m, j) {
      return '<a role="listitem" class="ep ep--more" href="' + m.href + '" target="_blank" rel="noopener" data-cursor="Follow" style="--i:' + (R.cards.length + j) + '">' +
        '<img src="' + m.thumb + '" alt="" loading="lazy" decoding="async">' +
        '<span class="ep__play">' + (m.arrow || '↗') + '</span>' +
        '<span class="ep__meta"><span class="ep__myth">' + esc(m.sub) + '</span><span class="ep__title">' + esc(m.title) + '</span></span></a>';
    }).join('');
    if (reelTrack._html === html) return;
    reelTrack.innerHTML = html;
    reelTrack._html = html;
  }
  function buildReel(v) {
    if (RLM.reel) { buildRealmReel(); return; }
    var score = {};
    EP_ORDER.forEach(function (k, i) { score[k] = -i * 0.1; });
    score[v.feature] += 10;
    EP_ORDER.forEach(function (k) { if (EPISODES[k].soon) score[k] = -50; });   // coming-soon episodes sit at the end of the reel
    if (state.hound) score[HOUND[state.hound].feature] += 3;
    if (state.zeus) score.zeus += 2;
    if (state.sea) score.poseidon += 2;
    if (state.aegis) score.athena += 2;
    if (state.gaze) score.medusa += 2;
    if (state.obol) score.styx += 2;
    var order = EP_ORDER.slice().sort(function (a, b) { return score[b] - score[a]; });
    var html = order.map(function (k, i) {
      var e = EPISODES[k];
      return '<button type="button" role="listitem" class="ep' + (i === 0 ? ' ep--featured' : '') + (e.soon ? ' ep--soon' : '') + '" data-ep="' + k + '" data-cursor="Play" style="--i:' + i + '" aria-label="' + (e.soon ? 'Coming soon, play the episode preview: ' : 'Play ' + (e.preview ? 'episode preview' : 'episode') + ': ') + e.title + '">' +
        '<img src="' + e.poster.replace('assets/desktop/', 'assets/thumbs/') + '" alt="" loading="lazy" decoding="async">' +
        (e.soon ? '<span class="ep__soon">Coming soon</span>' : '') +
        (i === 0 ? '<span class="ep__tag">Chosen for you</span>' : '') +
        '<span class="ep__play">' + PLAY_SVG + '</span>' +
        '<span class="ep__meta"><span class="ep__myth">' + (e.preview ? 'Preview · ' : 'Episode · ') + e.who + '</span><span class="ep__title">' + e.title + '</span></span>' +
        '</button>';
    }).join('');
    html += '<a role="listitem" class="ep ep--more" href="https://www.tiktok.com/@ironsagamyths" target="_blank" rel="noopener" data-cursor="Follow" style="--i:' + order.length + '">' +
      '<img src="assets/thumbs/scene-realm-gate.webp" alt="" loading="lazy" decoding="async">' +
      '<span class="ep__play">↗</span>' +
      '<span class="ep__meta"><span class="ep__myth">More realms · coming</span><span class="ep__title">New myths on the way — on TikTok</span></span></a>';
    if (reelTrack._html === html) return;
    stopReelPreview();
    reelTrack.innerHTML = html;
    reelTrack._html = html;
  }
  reelTrack.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ep]');
    if (b) openEpisode(b.getAttribute('data-ep'));
  });
  // One hover preview at a time. Release its decoder when the pointer leaves.
  var reelPreview = null;
  function stopReelPreview() {
    if (!reelPreview) return;
    var old = reelPreview; reelPreview = null;
    old.button.classList.remove('is-previewing');
    old.video.pause();
    old.video.removeAttribute('src');
    old.video.load();
    old.video.remove();
  }
  if (FINE_POINTER) {
    reelTrack.addEventListener('mouseover', function (e) {
      var b = e.target.closest('.ep[data-ep]');
      if (!b || RM || !finaleEl.classList.contains('is-live')) return;
      if (reelPreview && reelPreview.button === b) return;
      if (!$('#modal').hidden) return;
      stopReelPreview();
      var v = document.createElement('video');
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
      v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
      v.src = EPISODES[b.getAttribute('data-ep')].video;
      b.insertBefore(v, b.firstChild.nextSibling);
      reelPreview = { button: b, video: v };
      b.classList.add('is-previewing');
      var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
    });
    reelTrack.addEventListener('mouseout', function (e) {
      if (!reelPreview) return;
      var b = reelPreview.button;
      if (!e.relatedTarget || !b.contains(e.relatedTarget)) stopReelPreview();
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) stopReelPreview(); });
  }

  /* ------------------------------------------------------------------ *
   * Episode modal
   * ------------------------------------------------------------------ */
  var modal = $('#modal'), mVideo = $('#modalVideo');
  var mPlay = $('#modalPlay'), mMute = $('#modalMute'), mBig = $('#modalBigPlay');
  var mScrub = $('#modalScrub'), mFill = $('#modalScrubFill'), mTime = $('#modalTime');
  var lastFocus = null;
  var fmt = function (s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); };

  function syncModal() {
    modal.classList.toggle('is-paused', mVideo.paused);
    modal.classList.toggle('is-unmuted', !mVideo.muted);
    mPlay.setAttribute('aria-label', mVideo.paused ? 'Play' : 'Pause');
    mMute.setAttribute('aria-label', mVideo.muted ? 'Unmute' : 'Mute');
  }
  function openEpisode(key) {
    var e = EPISODES[key];
    if (!e) return;
    stopReelPreview();
    lastFocus = document.activeElement;
    $('#modalTitle').textContent = e.title;
    $('#modalMyth').textContent = (e.preview ? (e.previewLabel || 'Episode preview') + ' · ' : '') + e.myth;
    mVideo.poster = e.poster;
    mVideo.src = e.video;
    mVideo.currentTime = 0;
    modal.hidden = false;
    modal.classList.remove('is-closing');
    if (lenis) lenis.stop();
    document.documentElement.style.overflow = 'hidden';
    audio.duck(true);
    mVideo.muted = false;
    var pr = mVideo.play();
    if (pr && pr.catch) pr.catch(function () { mVideo.muted = true; var p2 = mVideo.play(); if (p2 && p2.catch) p2.catch(function () {}); syncModal(); });
    syncModal();
    setTimeout(function () { $('#modalClose').focus(); }, 50);
  }
  function closeEpisode() {
    if (modal.hidden) return;
    modal.classList.add('is-closing');
    mVideo.pause();
    setTimeout(function () {
      modal.hidden = true;
      mVideo.removeAttribute('src'); mVideo.load();
      if (!gate.locked) {
        document.documentElement.style.overflow = '';
        if (lenis) lenis.start();
      }
      audio.duck(false);
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }, 430);
  }
  function togglePlay() { if (mVideo.paused) { var p = mVideo.play(); if (p && p.catch) p.catch(function () {}); } else mVideo.pause(); }
  mPlay.addEventListener('click', togglePlay);
  mBig.addEventListener('click', togglePlay);
  mVideo.addEventListener('click', togglePlay);
  mMute.addEventListener('click', function () { mVideo.muted = !mVideo.muted; syncModal(); });
  ['play', 'pause', 'volumechange'].forEach(function (ev) { mVideo.addEventListener(ev, syncModal); });
  mVideo.addEventListener('timeupdate', function () {
    var d = mVideo.duration || 0, t = mVideo.currentTime || 0;
    mFill.style.transform = 'scaleX(' + (d ? t / d : 0) + ')';
    mTime.textContent = fmt(t) + (d ? ' / ' + fmt(d) : '');
    mScrub.setAttribute('aria-valuenow', d ? Math.round(t / d * 100) : 0);
  });
  function seekFrom(e) {
    var r = mScrub.getBoundingClientRect();
    var f = clamp((e.clientX - r.left) / r.width, 0, 1);
    if (mVideo.duration) mVideo.currentTime = f * mVideo.duration;
  }
  var scrubbing = false;
  mScrub.addEventListener('pointerdown', function (e) { scrubbing = true; mScrub.setPointerCapture(e.pointerId); seekFrom(e); });
  mScrub.addEventListener('pointermove', function (e) { if (scrubbing) seekFrom(e); });
  mScrub.addEventListener('pointerup', function () { scrubbing = false; });
  mScrub.addEventListener('keydown', function (e) {
    if (!mVideo.duration) return;
    if (e.key === 'ArrowRight') { mVideo.currentTime = Math.min(mVideo.duration, mVideo.currentTime + 5); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { mVideo.currentTime = Math.max(0, mVideo.currentTime - 5); e.preventDefault(); }
  });
  $$('[data-close]', modal).forEach(function (el) { el.addEventListener('click', closeEpisode); });
  function trapFocus(e, root) {
    var f = $$('button, [href], [tabindex="0"]', root).filter(function (el) { return el.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  document.addEventListener('keydown', function (e) {
    if (!forge.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); closeForge(); }
      if (e.key === 'Tab') trapFocus(e, forge);
      return;
    }
    if (modal.hidden) return;
    if (e.key === 'Escape') closeEpisode();
    if (e.key === ' ' && e.target === document.body) { e.preventDefault(); togglePlay(); }
    if (e.key === 'Tab') trapFocus(e, modal);
  });

  /* ------------------------------------------------------------------ *
   * Navigation
   * ------------------------------------------------------------------ */
  $$('[data-jump]').forEach(function (b) {
    b.addEventListener('click', function () { navTo(jumpIndex(b)); });
  });
  skipBtn.addEventListener('click', function () { if (gate.locked || !guidedOn()) { navTo(CI.web); return; } smokeJump(1); cut.finish = true; });
  $('#brandHome').addEventListener('click', function (e) { e.preventDefault(); goGate(); });
  $('#realmsBtn').addEventListener('click', goGate);
  $('#replay').addEventListener('click', function () { smokeJump(JUMPS[1]); });
  document.addEventListener('keydown', function (e) {
    if (!modal.hidden || !forge.hidden || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.target === trident) return;
    if (e.key === 'End') { e.preventDefault(); navTo(CI.web); return; }
    if (e.key === 'Home') { e.preventDefault(); if (!gate.locked) scrollToProgress(journeyTop(), RM); return; }
    // the gate cannot be scrolled past without choosing Greek
    if (gate.locked && /^(ArrowDown|ArrowUp|PageDown|PageUp| )$/.test(e.key) && !(e.key === ' ' && e.target.tagName === 'BUTTON')) {
      e.preventDefault(); nudgeGate();
    }
  });

  /* ------------------------------------------------------------------ *
   * Custom cursor: glowing ember dot on the pointer + a thin bronze ring that trails it
   * ------------------------------------------------------------------ */
  var cursorEl = $('#cursor');
  var ring = $('.cursor__ring', cursorEl), dot = $('.cursor__dot', cursorEl), cLabel = $('#cursorLabel');
  var mx = -100, my = -100, rx = -100, ry = -100, cursorOn = FINE_POINTER && !RM;
  var cursorSeen = false, cursorRaf = 0, cursorLast = 0, cursorHoverDirty = true;
  var cursorFineMQ = window.matchMedia('(hover: hover) and (pointer: fine)');
  var cursorRMQ = window.matchMedia('(prefers-reduced-motion: reduce)');

  function cursorHover(target) {
    var el = target && target.closest ? target : null;
    var t = el && el.closest('a, button, summary, [role="button"], [role="tab"], [role="slider"], video, .portal, [data-cursor]');
    var lab = el && el.closest('[data-cursor]');
    var portal = el && el.closest('.portal');
    cursorEl.classList.toggle('is-hover', !!t && !lab && !portal);
    cursorEl.classList.toggle('is-portal', !!portal);
    cursorEl.classList.toggle('is-label', (!!lab && !drag) || !!portal);
    var text = portal ? ((window.ISM_REALMS[portal.getAttribute('data-realm')] || {}).open ? 'Enter' : 'Sealed') : lab ? lab.getAttribute('data-cursor') : '';
    if (cLabel.textContent !== text) cLabel.textContent = text;
  }
  function startCursor() {
    if (cursorOn && cursorSeen && !cursorRaf) cursorRaf = window.requestAnimationFrame(tickCursor);
  }
  function hideCursor() {
    cursorEl.classList.add('is-hidden');
  }
  function configureCursor() {
    cursorOn = cursorFineMQ.matches && !cursorRMQ.matches;
    document.documentElement.classList.toggle('has-cursor', cursorOn);
    if (cursorRaf) window.cancelAnimationFrame(cursorRaf);
    cursorRaf = 0; cursorLast = 0;
    if (!cursorOn) hideCursor();
    else if (cursorSeen) startCursor();
  }

  // Capture on window so an overlay cannot swallow cursor movement.
  window.addEventListener('pointermove', function (e) {
    if (!cursorOn) return;
    if (e.pointerType !== 'mouse') {
      hideCursor(); cursorSeen = false;
      return;
    }
    mx = e.clientX; my = e.clientY;
    if (!cursorSeen || cursorEl.classList.contains('is-hidden')) {
      rx = mx; ry = my; cursorLast = 0;
      ring.style.translate = rx.toFixed(2) + 'px ' + ry.toFixed(2) + 'px';
    }
    cursorSeen = true;
    if (cursorEl.parentNode !== document.body) document.body.appendChild(cursorEl);
    cursorEl.classList.remove('is-hidden');
    dot.style.translate = mx + 'px ' + my + 'px';
    cursorHover(e.target);
    cursorHoverDirty = true;
    startCursor();
  }, { passive: true, capture: true });
  window.addEventListener('pointerover', function (e) {
    if (!cursorOn || e.pointerType !== 'mouse') return;
    cursorHover(e.target);
    cursorHoverDirty = true;
    startCursor();
  }, true);
  window.addEventListener('pointerdown', function (e) {
    if (cursorOn && e.pointerType !== 'mouse') { hideCursor(); cursorSeen = false; }
  }, { passive: true, capture: true });
  document.documentElement.addEventListener('mouseleave', hideCursor);

  var cursorRefreshUntil = 0;
  function refreshCursorHover() {
    if (!cursorOn || !cursorSeen) return;
    cursorHoverDirty = true;
    cursorRefreshUntil = performance.now() + 700;
    startCursor();
  }
  ['scroll', 'click', 'keyup', 'resize'].forEach(function (name) {
    window.addEventListener(name, refreshCursorHover, { passive: true, capture: true });
  });
  if (window.MutationObserver) {
    // Opening or closing the Grimoire changes what is under a stationary pointer.
    new MutationObserver(refreshCursorHover).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    var cursorViews = new MutationObserver(refreshCursorHover);
    var cursorWatch = function () {
      var g = document.querySelector('.ism-grim');
      if (g) cursorViews.observe(g, { attributes: true, attributeFilter: ['class', 'hidden', 'data-view'] });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', cursorWatch);
    else setTimeout(cursorWatch, 0);
  }
  [cursorFineMQ, cursorRMQ].forEach(function (mq) {
    if (mq.addEventListener) mq.addEventListener('change', configureCursor);
    else if (mq.addListener) mq.addListener(configureCursor);
  });

  // Independent of the scene renderer, GSAP and Lenis, including when overlays lock scrolling.
  function tickCursor(now) {
    cursorRaf = 0;
    if (!cursorOn || !cursorSeen) return;
    var dt = cursorLast ? Math.max(0, now - cursorLast) / 1000 : 1 / 60;
    cursorLast = now;
    if (cursorHoverDirty || performance.now() < cursorRefreshUntil) {
      cursorHover(document.elementFromPoint(mx, my));
      cursorHoverDirty = false;
    }
    // Same trailing motion regardless of frame rate.
    var k = 1 - Math.pow(1 - 0.22, dt * 60);
    rx = lerp(rx, mx, k); ry = lerp(ry, my, k);
    if (Math.abs(mx - rx) < 0.1 && Math.abs(my - ry) < 0.1) { rx = mx; ry = my; }
    // CSS applies translate before scale, so hovering never multiplies the ring's position.
    var ds = mx + 'px ' + my + 'px';
    var rs = rx.toFixed(2) + 'px ' + ry.toFixed(2) + 'px';
    if (dot.style.translate !== ds) dot.style.translate = ds;
    if (ring.style.translate !== rs) ring.style.translate = rs;
    if (rx !== mx || ry !== my || performance.now() < cursorRefreshUntil) {
      cursorRaf = window.requestAnimationFrame(tickCursor);
    } else {
      cursorLast = 0;
    }
  }
  document.documentElement.classList.toggle('has-cursor', cursorOn);
  hideCursor();

  /* ------------------------------------------------------------------ *
   * Procedural audio (Web Audio, OFF by default)
   * ------------------------------------------------------------------ */
  var audio = (function () {
    var AC = window.AudioContext || window.webkitAudioContext;
    var ac = null, master = null, sfx = null, droneF = null, oscs = [], noiseBuf = null, crackleTimer = null, on = false, ducked = false;
    var chargeNode = null;
    var chapterIdx = 0;
    // per chapter drone roots (Hz) and crackle rates, by key
    var ROOT_BY = RLM.audio.roots;
    var RATE_BY = RLM.audio.rates;
    var ROOTS = CHAPTERS.map(function (ch) { return ROOT_BY[ch.key]; });
    var RATES = CHAPTERS.map(function (ch) { return RATE_BY[ch.key]; });

    function build() {
      if (ac || !AC) return;
      ac = new AC();
      master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
      sfx = ac.createGain(); sfx.gain.value = 0.5; sfx.connect(master);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      droneF = ac.createBiquadFilter(); droneF.type = 'lowpass'; droneF.frequency.value = 220; droneF.Q.value = 7;
      var dg = ac.createGain(); dg.gain.value = 0.16;
      droneF.connect(dg); dg.connect(master);
      var lfo = ac.createOscillator(); lfo.frequency.value = 0.06;
      var lfoG = ac.createGain(); lfoG.gain.value = 110;
      lfo.connect(lfoG); lfoG.connect(droneF.frequency); lfo.start();
      [[1, 'sawtooth', -7], [1, 'sawtooth', 6], [0.5, 'sine', 0], [1.5, 'triangle', 3]].forEach(function (o) {
        var osc = ac.createOscillator();
        osc.type = o[1]; osc.frequency.value = ROOTS[chapterIdx] * o[0]; osc.detune.value = o[2];
        var g = ac.createGain(); g.gain.value = o[1] === 'sine' ? 0.9 : 0.35;
        osc.connect(g); g.connect(droneF); osc.start();
        oscs.push({ osc: osc, mul: o[0] });
      });
      var wn = ac.createBufferSource(); wn.buffer = noiseBuf; wn.loop = true;
      var bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 380; bp.Q.value = 0.6;
      var wg = ac.createGain(); wg.gain.value = 0.05;
      var wl = ac.createOscillator(); wl.frequency.value = 0.09;
      var wlg = ac.createGain(); wlg.gain.value = 0.03;
      wl.connect(wlg); wlg.connect(wg.gain); wl.start();
      var bl = ac.createOscillator(); bl.frequency.value = 0.04;
      var blg = ac.createGain(); blg.gain.value = 180;
      bl.connect(blg); blg.connect(bp.frequency); bl.start();
      wn.connect(bp); bp.connect(wg); wg.connect(master); wn.start();
    }
    function crackle() {
      if (!on || !ac) return;
      var rate = RATES[chapterIdx] || 0.3;
      if (Math.random() < rate) {
        var src = ac.createBufferSource(); src.buffer = noiseBuf;
        var hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1500 + Math.random() * 3000;
        var g = ac.createGain(); var t = ac.currentTime;
        var amp = 0.05 + Math.random() * 0.18;
        g.gain.setValueAtTime(amp, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.02 + Math.random() * 0.05);
        src.connect(hp); hp.connect(g); g.connect(master);
        src.start(t, Math.random() * 1.5, 0.1);
      }
      crackleTimer = setTimeout(crackle, 40 + Math.random() * 160);
    }
    function tone(freq, dur, type, gain, when) {
      if (!ac || !on) return;
      var t = ac.currentTime + (when || 0);
      var o = ac.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
      var g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain || 0.2, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(sfx); o.start(t); o.stop(t + dur + 0.05);
    }
    function noise(dur, type, f0, f1, gain, q) {
      if (!ac || !on) return;
      var src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = dur > 1.9;
      var f = ac.createBiquadFilter(); f.type = type; f.Q.value = q || 0.8;
      var t = ac.currentTime;
      f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      var g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(sfx); src.start(t); src.stop(t + dur + 0.05);
    }
    function setMaster() {
      if (!master) return;
      var v = on ? (ducked ? 0.12 : 0.55) : 0;
      master.gain.cancelScheduledValues(ac.currentTime);
      master.gain.setTargetAtTime(v, ac.currentTime, 0.6);
    }
    return {
      toggle: function () {
        if (!AC) return false;
        build();
        on = !on;
        if (on) { if (ac.state === 'suspended') ac.resume(); crackle(); }
        else { clearTimeout(crackleTimer); setTimeout(function () { if (!on && ac) ac.suspend(); }, 1800); }
        setMaster();
        return on;
      },
      chapter: function (ci) {
        chapterIdx = ci;
        if (!ac) return;
        var t = ac.currentTime;
        oscs.forEach(function (o) { o.osc.frequency.setTargetAtTime(ROOTS[ci] * o.mul, t, 1.5); });
        droneF.Q.setTargetAtTime(ci >= CI_FIN ? 9 : 6, t, 1);
      },
      duck: function (d) { ducked = d; setMaster(); },
      unlockSfx: function () { if (ac && on && ac.state === 'suspended') ac.resume(); },
      coin: function () { tone(2350, 0.9, 'sine', 0.25); tone(3520, 0.6, 'sine', 0.12, 0.005); tone(1180, 0.4, 'triangle', 0.08, 0.12); },
      whoosh: function () { noise(1, 'bandpass', 300, 2400, 0.18, 2); },
      // katana / brush slash: a hard high air-cut that falls away, with a short low body
      slash: function () { noise(0.16, 'highpass', 2600, 7600, 0.3, 0.7); noise(0.42, 'bandpass', 5200, 900, 0.24, 3.2); tone(118, 0.28, 'triangle', 0.09, 0.02); },
      thunder: function () { noise(0.12, 'highpass', 3000, 5000, 0.35); noise(2.6, 'lowpass', 900, 60, 0.5, 0.6); tone(42, 1.8, 'sine', 0.3, 0.05); },
      sea: function (storm) { noise(storm ? 2.4 : 2, 'lowpass', storm ? 1600 : 700, storm ? 200 : 150, storm ? 0.35 : 0.16, 0.5); },
      ignite: function () { noise(0.7, 'bandpass', 900, 2600, 0.16, 1.2); tone(180, 0.6, 'triangle', 0.1); tone(540, 0.4, 'sine', 0.05, 0.05); },
      lock: function () { tone(140, 0.5, 'square', 0.07); tone(90, 0.9, 'triangle', 0.14, 0.12); for (var li = 0; li < 3; li++) tone(1400 + li * 260, 0.18, 'square', 0.025, 0.18 + li * 0.07); },
      stone: function () { noise(1.4, 'bandpass', 220, 80, 0.4, 3); tone(70, 1.2, 'triangle', 0.18); },
      hiss: function () { noise(0.9, 'highpass', 4500, 7000, 0.12); },
      sealed: function () { tone(65, 0.9, 'sine', 0.3); noise(0.5, 'lowpass', 500, 90, 0.25); },
      charge: function (start) {
        if (!ac || !on) return;
        if (start) {
          var o = ac.createOscillator(); o.type = 'sawtooth';
          var g = ac.createGain(); g.gain.value = 0.0001;
          var t = ac.currentTime;
          o.frequency.setValueAtTime(60, t); o.frequency.exponentialRampToValueAtTime(420, t + 1.1);
          g.gain.exponentialRampToValueAtTime(0.06, t + 1);
          o.connect(g); g.connect(sfx); o.start(t);
          chargeNode = { o: o, g: g };
        } else if (chargeNode) {
          var n = chargeNode; chargeNode = null;
          n.g.gain.cancelScheduledValues(ac.currentTime);
          n.g.gain.setTargetAtTime(0.0001, ac.currentTime, 0.05);
          n.o.stop(ac.currentTime + 0.3);
        }
      },
      chime: function (kind) {
        var base = kind ? 196 : 293.66;
        [1, 2.76, 5.4, 8.93].forEach(function (m, i) { tone(base * m, 3.2 - i * 0.6, 'sine', 0.14 / (i + 1), i * 0.01); });
      },
      choice: function (pitch) { tone(110 * pitch, 1.6, 'triangle', 0.18); tone(220 * pitch * 1.5, 1.2, 'sine', 0.08, 0.05); },
      chains: function () { for (var i = 0; i < 6; i++) tone(1800 + Math.random() * 1600, 0.12, 'square', 0.03, i * 0.06 + Math.random() * 0.03); }
    };
  })();

  var soundBtn = $('#soundToggle'), soundTxt = $('#soundTxt');
  soundBtn.addEventListener('click', function () {
    var on = audio.toggle();
    soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    soundTxt.textContent = on ? 'Sound on' : 'Sound off';
    if (on) audio.chapter(currentChapter);
  });

  /* ------------------------------------------------------------------ *
   * Boot
   * ------------------------------------------------------------------ */
  resize();
  lockGate();
  var rt = null;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () { resize(); if (HAS_ST) window.ScrollTrigger.refresh(); }, 120);
  });
  refreshVerdict();
  applyGrade(0);
  onChapterChange(0);
  seedParticles();
  updateDom(getProgress());
  render(getProgress());
  if (HAS_GSAP) {
    window.gsap.ticker.add(function (time) {
      if (lenis) lenis.raf(time * 1000);
      frame(time * 1000);
    });
    window.gsap.ticker.lagSmoothing(0);
  } else {
    requestAnimationFrame(frame);
  }

  document.addEventListener('visibilitychange', function () { if (document.hidden && !modal.hidden) mVideo.pause(); });

  /* ------------------------------------------------------------------ *
   * Silent background preload: warm the HTTP cache only.
   * Compressed bytes are discarded after fetching; the existing decode-ahead
   * window remains the only place that creates or retains image bitmaps.
   * ------------------------------------------------------------------ */
  (function () {
    if (!window.fetch || !/^https?:$/.test(window.location.protocol)) return;
    // The full-preload loading screen already downloads everything. Only fall back to this
    // background warm-up if the visitor skipped the wait, files failed, or caching was unavailable.
    if (window.ISM_PRELOAD && window.ISM_PRELOAD.active) {
      window.ISM_PRELOAD.hold(function () {
        if (!window.ISM_PRELOAD.complete()) startBackgroundPreload();
      });
      return;
    }
    startBackgroundPreload();
  })();

  function startBackgroundPreload() {

    var groups = [], warmed = {}, retries = [], bgActive = 0;
    var started = false, timer = 0, lastInput = -1000;
    var readySince = 0;
    var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;
    var ua = navigator.userAgent || '';
    var mobile = !!(navigator.userAgentData && navigator.userAgentData.mobile) ||
      /Android|iPhone|iPad|iPod|Mobile|Windows Phone/i.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    function add(group, url, seq, i) {
      group.items.push({ url: url, seq: seq || null, i: i || 0 });
    }
    function stillUrl(key) { return key.indexOf('/') >= 0 ? key : 'assets/desktop/scene-' + key + '.webp'; }

    for (var ci = 1; ci < NCH; ci++) {
      var ch = CHAPTERS[ci], g = { ci: ci, cursor: 0, items: [] };
      if (ch.still) add(g, stillUrl(ch.still));
      if (ch.seq) {
        for (var fi = 0; fi < SEQS[ch.seq].n; fi++) add(g, framePath(ch.seq, fi), ch.seq, fi);
      }
      if (ch.key === 'web') {
        add(g, FATES_BG);
        WEB_NODES.forEach(function (n) { add(g, stillUrl(n.still)); });
      }
      groups.push(g);
    }
    // Optional episode/hover videos come after the scrolling scenes.
    var videos = CHAPTERS.filter(function (ch) { return !!EPISODES[ch.key]; }).map(function (ch) {
      return { ci: CI[ch.key], cursor: 0, items: [{ url: EPISODES[ch.key].video }] };
    });

    // 0 = full desktop preload, 1 = mobile (next 2 scenes), 2 = data saver (next 1 scene)
    function mode() {
      if (conn && (conn.saveData || conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g')) return 2;
      if (mobile) return 1;
      return 0;
    }

    var stillKeys = {};
    stillKeys[FATES_BG] = FATES_BG;
    CHAPTERS.forEach(function (ch) { if (ch.still) stillKeys[stillUrl(ch.still)] = ch.still; });

    function skip(item) {
      if (warmed[item.url]) return true;
      if (item.seq) {
        var rec = SEQS[item.seq].req[item.i];
        if (rec && !rec.failed) { warmed[item.url] = 1; return true; }
      } else if (stillKeys[item.url]) {
        var stt = STILLS[stillKeys[item.url]];
        if (stt && stt.done && stt.img.naturalWidth) { warmed[item.url] = 1; return true; }
      }
      return false;
    }

    function pick(list, from, to) {
      for (var n = 0; n < list.length; n++) {
        var gr = list[n];
        if (gr.ci < from || gr.ci > to) continue;
        while (gr.cursor < gr.items.length) {
          var item = gr.items[gr.cursor++];
          if (!skip(item)) return item;
        }
      }
      return null;
    }

    function position() {
      var p = decTargetP !== null ? decTargetP : (smoothP !== null ? smoothP : getProgress());
      return Math.max(1, chapterAt(p));
    }

    function nextItem() {
      var m = mode();
      var cur = position();
      var from = m ? cur : 1;
      var to = m ? Math.min(NCH - 1, cur + (m === 2 ? 1 : 2)) : NCH - 1;
      for (var r = 0; r < retries.length; r++) {
        var rt0 = retries[r];
        if (rt0.ci >= from && rt0.ci <= to && performance.now() >= rt0.at) {
          retries.splice(r, 1);
          if (!skip(rt0.item)) { rt0.item.retry = true; rt0.item.ci = rt0.ci; return rt0.item; }
          r--;
        }
      }
      var item = pick(groups, from, to);
      if (item) return item;
      // The episode videos are optional: leave them on demand on mobile and data-saving connections.
      if (!m) {
        return pick(videos, 1, NCH - 1);
        
      }
      return null;
    }

    function initialReady() {
      if (!booted) return false;
      var now = performance.now();
      if (!readySince) readySince = now;
      var waited = now - readySince;
      if (waited < 500) return false;

      var gateRec = STILLS['realm-gate'];
      var gateFrame = SEQS['realm-gate'];
      var gateReady = !!(gateRec && gateRec.done && (gateFrame.ok[0] || (gateFrame.req[0] && gateFrame.req[0].failed)));
      var v = gv.el;
      if (v && !gv.failed) {
        if (v.readyState < 2) gateReady = false;
        else {
          // Let the 31 MB gate loop finish buffering before using bandwidth for later scenes.
          var full = false;
          try {
            if (isFinite(v.duration) && v.duration > 0 && v.buffered.length) {
              full = v.buffered.end(v.buffered.length - 1) >= v.duration - 0.5;
            }
          } catch (e) { full = false; }
          if (!full && waited < 10000) gateReady = false;
        }
      }

      var zeusReady = false;
      if (position() > CI_FIRST) {
        zeusReady = true;
      } else {
        var decoded = 0, liveKeys = Object.keys(decLive);
        for (var i = 0; i < liveKeys.length; i++) if (liveKeys[i].indexOf('f|' + ROLE.first + '|') === 0) decoded++;
        zeusReady = decoded >= 20;
      }
      if (gateReady && zeusReady && inflight === 0 && queue.length === 0) return true;
      // A failed or stalled initial asset must not prevent background loading forever.
      return waited >= 30000;
    }

    function moving() {
      var now = performance.now();
      if (gate.entering || gate.flying) return true;
      if (now - lastInput < 350) return true;
      if (lastMoveT > 0 && now - lastMoveT < 350) return true;
      if (smoothP !== null && !gate.locked && Math.abs(getProgress() - smoothP) >= 0.00002) return true;
      return false;
    }

    function warm(url) {
      return new Promise(function (resolve) {
        var ctrl = window.AbortController ? new AbortController() : null;
        var timeout = 0, ended = false;
        function done(ok) {
          if (ended) return;
          ended = true;
          if (timeout) clearTimeout(timeout);
          resolve(ok);
        }
        function arm() {
          if (!ctrl) return;
          if (timeout) clearTimeout(timeout);
          timeout = setTimeout(function () { ctrl.abort(); done(false); }, 30000);
        }
        var opts = { cache: 'default', priority: 'low', credentials: 'same-origin' };
        if (ctrl) opts.signal = ctrl.signal;
        arm();
        try {
          fetch(url, opts).then(function (res) {
            if (!res.ok) {
              if (ctrl) ctrl.abort();
              done(false);
              return;
            }
            if (res.body && typeof res.body.getReader === 'function') {
              var reader = res.body.getReader();
              var consume = function () {
                return reader.read().then(function (part) {
                  arm();
                  if (part.done) { done(true); return; }
                  return consume();
                });
              };
              return consume();
            }
            return res.blob().then(function () { done(true); });
          }).catch(function () { done(false); });
        } catch (e) { done(false); }
      });
    }

    // Record the chapter of every item so retries respect the mobile window.
    groups.concat(videos).forEach(function (gr) {
      gr.items.forEach(function (item) { item.ci = gr.ci; });
    });

    function schedule(ms) {
      if (timer) return;
      timer = setTimeout(function () {
        if (window.requestIdleCallback && !document.hidden) {
          window.requestIdleCallback(function () { timer = 0; run(); }, { timeout: 250 });
        } else {
          timer = 0;
          run();
        }
      }, ms);
    }

    function run() {
      if (!started) {
        if (!initialReady()) { schedule(300); return; }
        started = true;
      }
      if (moving() || inflight > 0 || queue.length > 0) { schedule(200); return; }

      var limit = mode() ? 2 : 4;
      var launched = 0;
      while (bgActive < limit) {
        var item = nextItem();
        if (!item) break;
        launched++;
        (function (it) {
          bgActive++;
          warm(it.url).then(function (ok) {
            bgActive--;
            if (ok) warmed[it.url] = 1;
            else if (!it.retry) {
              warmed[it.url] = 0;
              retries.push({ item: it, ci: it.ci, at: performance.now() + 2000 });
            } else {
              warmed[it.url] = 1; // give up silently; the normal loader can still request it
            }
          });
        })(item);
      }
      // Keep a lightweight poll only for retries or a moving mobile window.
      if (!launched && bgActive === 0) {
        var completed = groups.every(function (gr) { return gr.cursor >= gr.items.length; }) &&
          videos.every(function (gr) { return gr.cursor >= gr.items.length; });
        if (completed && !retries.length) return;
        schedule(1000);
      } else {
        schedule(mode() ? 120 : 60);
      }
    }

    function noteInput() { lastInput = performance.now(); }
    window.addEventListener('wheel', function () { if (!gate.locked) noteInput(); }, { passive: true });
    window.addEventListener('touchmove', noteInput, { passive: true });
    window.addEventListener('scroll', function () { if (!gate.locked) noteInput(); }, { passive: true });
    window.addEventListener('keydown', function (e) {
      if (!gate.locked && /^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End| )$/.test(e.key)) noteInput();
    }, { passive: true });

    schedule(300);
  }

  // Enter straight away only when the visitor just chose this realm (pick / deep link / in-place motion reload: see
  // realm-boot.js). Every other load — first visit, reload, back/forward — stays on the Hall of Realms gate.
  (function restoreRealm() {
    if (!window.ISM_DIRECT || /^#grimoire/.test(location.hash)) return;
    var attempts = 0;
    function restore() {
      if (!booted || (window.ISM_PRELOAD && window.ISM_PRELOAD.active && !ISM_PRELOAD.released)) {
        if (++attempts < 12000) setTimeout(restore, 100);
        return;
      }
      if (!gate.locked || gate.entering) { if (window.ISM_OPEN_DONE) window.ISM_OPEN_DONE(); return; }
      var p = journeyTop();
      if (window.ISM_OPENED && window.ISM_OPENED_P != null) p = clamp(Math.max(p, window.ISM_OPENED_P), p, 1);   // the opening landed exactly here
      try {
        var savedPos = sessionStorage.getItem('ism-motion-position');
        sessionStorage.removeItem('ism-motion-position');
        if (savedPos !== null) p = clamp(Math.max(p, parseFloat(savedPos) || 0), p, 1);
      } catch (e) {}
      unlockGate();
      stopNow(p * maxScroll());
      smoothP = p; updateDom(p); planDecode(p, true); render(p); needsRender = true;
      // the page background held the opening's landing frame until #scene really shows that scene
      if (window.ISM_OPENED) whenSceneShows(function () { render(p); if (window.ISM_OPEN_DONE) window.ISM_OPEN_DONE(); }, 6000);
    }
    setTimeout(restore, 0);
  })();

  // the surface a realm module (japanese-trials.js) builds its trials on
  window.ISM_ENGINE = {
    realm: RLM, RM: RM, state: state, hooks: HOOKS, audio: audio, CI: CI, JUMPS: JUMPS, BOUNDS: BOUNDS,
    flash: flash, shake: shake, burst: burst, regrade: regrade, setTrack: setTrack,
    chapterAt: chapterAt, progress: getProgress, gateLocked: function () { return gate.locked; },
    render: function () { needsRender = true; },
    scrollStop: function () { if (lenis) lenis.stop(); }, scrollStart: function () { if (lenis && !gate.locked) lenis.start(); },
    openEpisode: function (k) { openEpisode(k); }, openForge: openForge,
    bolt: function (x1, y1, x2, y2, power) { spawnBolt(x1, y1, x2, y2, power); },
    size: function () { return { w: VW, h: VH }; }
  };

  // QA hook (read-only helpers for automated checks)
  window.__trials = {
    webLinks: function () { return WEB_LINKS.map(function (L) { return { a: L.a, b: L.b, draw: L.draw, x: L.gx, y: L.gy, m: L.pts[14], dx: L.dx, dy: L.dy, lab: L.lab }; }); }, webSparks: function () { return webSparks.length; }, fin: function () { return fin.state; }, finT: function () { return fin.t; },
    webState: function () {
      var vis = WEB_LINKS.filter(function (L) { return L.vis; }).map(function (L) { return { a: L.a, b: L.b, text: L.lel.textContent, lead: !!(L.tgt && L.tgt.lead) }; });
      var plan = webSelPrev ? webPlans[webSelPrev] : null;
      return { sel: webSelNow(), hover: webHoverId, focus: webFocusId, pin: webPinId, visible: vis, planOk: plan ? plan.ok : null, expected: webSelPrev ? WEB_LINKS.filter(function (L) { return L.a === webSelPrev || L.b === webSelPrev; }).map(function (L) { return { a: L.a, b: L.b, label: L.label, short: L.short || null }; }) : [], plan: plan && plan.items ? plan.items.map(function (it) { return { t: it.v.txt, cx: Math.round(it.cx), cy: Math.round(it.cy), w: it.w, h: it.h, u: it.u, lead: it.lead }; }) : null, rect: [webRect.left, webRect.top, webRect.width, webRect.height], layoutVer: webLayoutVer, commits: webLayoutCommits, why: webLayoutWhy, nd: WEB_NODES[0].r * 2, canvas: { w: webCanvas.width, h: webCanvas.height, cw: CW, ch: CH } };
    },
    relayout: function () { webLayoutSig = ''; var t0 = performance.now(); resizeWeb(); return +(performance.now() - t0).toFixed(1); },
    opening: function () { return openThreads.map(function (o) { return { draw: +o.draw.toFixed(3), alpha: +o.alpha.toFixed(3) }; }); },
    webCamera: function () { return { rx: webCam.rx, ry: webCam.ry, rz: webCam.rz }; },
    mem: function () { return { bitmaps: Object.keys(decLive).length, pending: Object.keys(decPending).length }; },
    entry: function () { return window.ISM_ENTRY; }, defaultRealm: function () { return window.ISM_DEFAULT_REALM || null; }, preload: function () { return window.ISM_PRELOAD; },
    state: state, gate: gate, BOUNDS: BOUNDS, JUMPS: JUMPS, CI: CI, keys: CHAPTERS.map(function (c) { return c.key; }), look: wLook,
    progress: function () { return smoothP; }, frameT: function (ci, p) { return chapterFrame(ci, p === undefined ? smoothP : p); }, bounds: function () { return BOUNDS.slice(); }, wipe: WIPE, pullEnd: PULL_END, decodes: function () { return { n: decCount, live: Object.keys(decLive).length, booted: booted, ms: decMs }; }, chapter: function () { return currentChapter; },
    setGuided: setGuided, reducedMotion: function () { return !!RM; },
    landing: landingFor, nav: navTo, enterGreek: enterRealm, enterRealm: enterRealm, switchRealm: switchRealm, openForge: openForge, realmIndex: realmIndex, realm: RLM.id, goGate: goGate, nodes: WEB_NODES,
    drawn: function () { return drawnInfo; },
    gateVideo: function () { var v = gv.el; return { present: !!v, currentTime: v ? v.currentTime : 0, playbackRate: v ? v.playbackRate : 0, paused: v ? v.paused : true, readyState: v ? v.readyState : 0, videoWidth: v ? v.videoWidth : 0, duration: v ? v.duration : 0, usable: gvUsable(), fallback: !gvUsable(), failed: gv.failed, blocked: gv.blocked, prog: v ? gateProg(v.currentTime) : 0, zf: gate.xf ? gate.xf.zf : 1 }; },
    bitmaps: function () { return Object.keys(decLive).length; }, decMs: function () { return decMs; },
    guided: function () { return { enabled: guidedOn(), on: guide.on, ci: guide.ci, kind: guide.kind, from: guide.from, to: guide.to, locked: finLock !== null, rest: CHAPTERS.map(function (c, i) { return i ? restAt(i) : 0; }), top: journeyTop() }; },
    cut: function () { return { on: cut.on, phase: cut.phase }; }, smokeJump: function (p) { smokeJump(p); },
    jump: function (p, instant) { scrollToProgress(p, instant); if (instant) smoothP = p; }
  };
})();
