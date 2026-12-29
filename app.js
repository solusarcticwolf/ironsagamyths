/* =========================================================================
   IRON SAGA MYTHS — Round 4: "Trials of Olympus" (Greek edition)
   Realm Gate → Zeus (sky) → Athena (earth) → Poseidon (under the sea) → Medusa (the cave at the
   edge of the world) → the Frozen Threshold (the Wendigo) → Styx → Cerberus → Hades → the thread web.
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
  var SPANS = [0.05, 0.115, 0.115, 0.115, 0.115, 0.115, 0.115, 0.115, 0.12, 0.14];
  var SPAN_SUM = SPANS.reduce(function (a, b) { return a + b; }, 0); // 1.115
  var BOUNDS = [0];
  SPANS.forEach(function (sp, i) { BOUNDS.push(i === SPANS.length - 1 ? 1 : BOUNDS[i] + sp / SPAN_SUM); });
  var NCH = SPANS.length;                // 10
  var WIPE = 0.03 / SPAN_SUM;            // progress span of each scene wipe (same ~650px as before)
  var FRAMES = 121;                     // chapter sequences: 121 shipped frames (every 2nd of the 240 in assets/seq240, plus the last frame), blended fractionally
  var GATE_FRAMES = 60;                 // the old gate sequence (assets/seq/realm-gate): fallback keyframes only
  var OLD_LAST = 59;                    // old 60-frame index units (HEAD_KF table, gate push-in)

  var CHAPTERS = [
    { key: 'gate', name: 'The Realm Gate', seq: 'realm-gate', still: 'realm-gate', focal: 0.5, alt: null },
    { key: 'zeus', name: 'Storm-wrecked Olympus', seq: 'zeus', still: 'zeus', focal: 0.46, alt: 2917 },
    { key: 'athena', name: 'The Ruined Temple', seq: 'athena', still: 'athena', focal: 0.5, alt: 156 },
    { key: 'poseidon', name: 'The Drowned Sea', seq: 'poseidon', still: 'poseidon', focal: 0.5, alt: 0 },
    { key: 'medusa', name: 'The Petrified Temple', seq: 'medusa', still: 'medusa', focal: 0.53, alt: -40 },
    { key: 'wendigo', name: 'The Frozen Threshold', seq: 'wendigo', still: 'wendigo', focal: 0.47, alt: -600 },
    { key: 'styx', name: 'River Styx', seq: 'styx', still: 'styx', focal: 0.42, alt: -1200 },
    { key: 'cerberus', name: 'Gates of Tartarus', seq: 'cerberus', still: 'cerberus', focal: 0.5, alt: -3400 },
    { key: 'hades', name: 'Throne of Hades', seq: 'hades', still: 'hades', focal: 0.55, alt: -9000 },
    { key: 'web', name: 'The Thread Web', seq: null, still: null, focal: 0.5, alt: null }
  ];
  // chapter key → index. Everything chapter-specific goes through this.
  var CI = {};
  CHAPTERS.forEach(function (ch, i) { CI[ch.key] = i; });
  var isCh = function (ci, key) { return ci === CI[key]; };
  var keyOf = function (ci) { return CHAPTERS[ci] ? CHAPTERS[ci].key : ''; };
  var LAST_SEQ = CI.hades;               // last chapter with a frame sequence
  var PULL_END = BOUNDS[CI.web] + 0.045 / SPAN_SUM; // camera pull-back from the throne into the web

  var EPISODES = {
    zeus: { who: 'Zeus', title: 'The Storm King', myth: 'Greek · Zeus, lord of Olympus', video: 'assets/video/zeus-olympus-desktop.mp4', poster: 'assets/desktop/scene-zeus.webp', preview: true },
    athena: { who: 'Athena', title: "Athena's Aegis", myth: 'Greek · Athena, the grey-eyed', video: 'assets/video/athena-temple-desktop.mp4', poster: 'assets/desktop/scene-athena.webp', preview: true },
    poseidon: { who: 'Poseidon', title: 'The Drowned Sea', myth: 'Greek · Poseidon, the earth-shaker', video: 'assets/video/poseidon-sea-desktop.mp4', poster: 'assets/desktop/scene-poseidon.webp', preview: true },
    medusa: { who: 'Medusa', title: "The Gorgon's Gaze", myth: 'Greek · Medusa, the cursed', video: 'assets/video/medusa-temple-desktop.mp4', poster: 'assets/desktop/scene-medusa.webp', preview: true },
    wendigo: { who: 'Wendigo', title: 'The Frozen Threshold', myth: 'The Descent · The hunger between the worlds', video: 'assets/video/wendigo-desktop.mp4', poster: 'assets/desktop/scene-wendigo.webp', preview: true },
    styx: { who: 'Charon', title: "Charon's Toll", myth: 'Greek · The ferryman of the dead', video: 'assets/video/styx-desktop.mp4', poster: 'assets/desktop/scene-styx.webp' },
    cerberus: { who: 'Cerberus', title: 'The Hound of Hades', myth: 'Greek · Warden of the gate', video: 'assets/video/cerberus-desktop.mp4', poster: 'assets/desktop/scene-cerberus.webp' },
    hades: { who: 'Hades', title: 'The Unseen King', myth: 'Greek · Lord of the underworld', video: 'assets/video/hades-desktop.mp4', poster: 'assets/desktop/scene-hades.webp' }
  };
  var EP_ORDER = ['zeus', 'athena', 'poseidon', 'medusa', 'wendigo', 'styx', 'cerberus', 'hades'];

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

  var BASE_GRADE_BY_KEY = {
    gate: { c: '#6c7a8c', a: .22 },     // cold slate
    zeus: { c: '#8aa4c8', a: .28 },     // storm blue
    athena: { c: '#c89b52', a: .28 },   // gold
    poseidon: { c: '#2f6f86', a: .30 }, // deep teal
    medusa: { c: '#b08a4a', a: .26 },   // tarnished amber
    wendigo: { c: '#7ea6d6', a: .36 },  // glacial blue
    styx: { c: '#2d6a68', a: .26 },     // dim teal
    cerberus: { c: '#e05a2b', a: .32 }, // ember
    hades: { c: '#e05a2b', a: .34 },    // ember
    web: { c: '#c89b52', a: .30 }       // gold
  };
  var BASE_GRADE = CHAPTERS.map(function (ch) { return BASE_GRADE_BY_KEY[ch.key]; });

  var state = { zeus: null, sea: null, aegis: null, gaze: null, frost: null, obol: false, hound: null };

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
  var chEls = $$('.ch');
  var railDots = $$('.rail__dot');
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
      if (!SEQS[job[0]].req[job[1]]) requestFrame(job[0], job[1]);
    }
  }
  // loads a window of frames (not the whole chapter: 240 <img>s × 8 chapters would sit in memory);
  // planDecode() then keeps the frames around the scroll position coming
  var LOAD_AHEAD = 100, LOAD_BEHIND = 30;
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
  function nearestBmIdx(name, i) {
    var s = SEQS[name];
    if (!s) return -1;
    if (s.bm[i]) return i;
    for (var d = 1; d < s.n; d++) {
      if (i - d >= 0 && s.bm[i - d]) return i - d;
      if (i + d < s.n && s.bm[i + d]) return i + d;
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
  var FATES_BG = 'assets/desktop/weavers-fates-bg.webp';
  var finaleRequested = false;
  function loadFinaleAssets() {
    if (finaleRequested) return;
    finaleRequested = true;
    still(FATES_BG);
    WEB_NODES.forEach(function (n) { still(n.still, function (img) { if (img) paintMedallion(n, img); }); });
  }

  // decoded still (ImageBitmap) if ready; null otherwise (and it gets queued by planDecode)
  function stillBm(key) { var r = STILLS[key]; return r && r.bm || null; }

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
  // Frames are 4x denser along the scroll now (240 per chapter, 1600x900 ≈ 5.8 MB each as a bitmap), so the
  // windows are ~2x wider in frames than before but cover ~half the scroll distance: steady state is
  // DEC_AHEAD + KEEP_BEHIND ≈ 80 live bitmaps (~470 MB), worst case (direction flip) KEEP_AHEAD + KEEP_BEHIND = 92.
  var DEC_AHEAD = 60, DEC_BEHIND = 12;   // decode window (frames, along the journey, in scroll direction)
  var KEEP_AHEAD = 72, KEEP_BEHIND = 20; // keep window (hysteresis)
  var IMG_AHEAD = 130, IMG_BEHIND = 50;  // loaded <img> elements outside this window (and not decoded) are released
  var decWant = [], decKeep = {}, decPending = {}, decLive = {};
  var decTimer = 0, lastDecT = 0, lastMoveT = 0, decSig = '', decDir = 1, decTargetP = null;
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
  function jobDrop(key) {
    var a = key.split('|'), bm;
    if (a[0] === 'f') {
      var sq = SEQS[a[1]], fi = +a[2];
      bm = sq.bm[fi]; sq.bm[fi] = undefined;
      if (a[1] !== 'realm-gate' && sq.ok[fi]) { sq.imgs[fi] = undefined; sq.ok[fi] = false; sq.req[fi] = undefined; } // release the <img> too; it reloads from cache if needed again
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
  function planDecode(p, force) {
    var target = getProgress();
    if (Math.abs(target - p) > 0.0004) decDir = target > p ? 1 : -1;
    if (decTargetP !== null && Math.abs(p - decTargetP) < 0.004) decTargetP = null;
    var ci = chapterAt(p);
    var G = journeyG(p);
    var zeusL = range(p, BOUNDS[CI.zeus], BOUNDS[CI.zeus + 1]);
    var gateOn = gate.locked || gate.entering || gate.pendingLock || p < BOUNDS[1] + WIPE ||
      (isCh(ci, 'zeus') && decDir < 0 && zeusL < 0.5) || (decTargetP !== null && decTargetP < BOUNDS[1]);
    var fin = ci >= CI.cerberus || (decTargetP !== null && decTargetP > BOUNDS[CI.cerberus]);
    var sig = Math.round(G) + ':' + decDir + ':' + gateOn + ':' + fin + ':' + (decTargetP === null ? '' : decTargetP.toFixed(3));
    if (sig === decSig && !force) return;
    decSig = sig;
    var want = [], wset = {}, keep = {};
    var near = [], nset = {};
    windowKeys(G, decDir, DEC_AHEAD, DEC_BEHIND, near, nset);
    // first a few frames right here, then the jump destination, then the rest of the window
    var head = gateOn ? (ci === 0 ? 24 : DEC_AHEAD) : 12;
    near.slice(0, head).forEach(function (k) { if (!wset[k]) { wset[k] = 1; want.push(k); } });
    if (decTargetP !== null) {
      var tw = [], ts = {};
      windowKeys(journeyG(decTargetP), 1, 40, 12, tw, ts);
      tw.forEach(function (k) { if (!wset[k]) { wset[k] = 1; want.push(k); } });
    }
    if (ci > 0) near.slice(head).forEach(function (k) { if (!wset[k]) { wset[k] = 1; want.push(k); } });
    if (fin) ['s|' + FATES_BG, 's|hades'].forEach(function (k) { if (!wset[k]) { wset[k] = 1; want.push(k); } });
    // a few gate keyframes stay decoded for good, so returning to the gate never falls back to a lazily-decoded <img>
    GATE_ANCHORS.forEach(function (i) { var k = 'f|realm-gate|' + i; if (!wset[k]) { wset[k] = 1; want.push(k); } });
    want.forEach(function (k) { keep[k] = 1; });
    var kw = [], ks = {};
    windowKeys(G, decDir, KEEP_AHEAD, KEEP_BEHIND, kw, ks);
    kw.forEach(function (k) { keep[k] = 1; });
    decWant = want; decKeep = keep;
    Object.keys(decLive).forEach(function (k) { if (!keep[k]) jobDrop(k); });
    // release loaded-but-undecoded <img>s that are far from where we are (bounded <img> memory)
    var iw = [], isx = {};
    windowKeys(G, decDir, IMG_AHEAD, IMG_BEHIND, iw, isx);
    if (decTargetP !== null) windowKeys(journeyG(decTargetP), 1, 60, 20, iw, isx);
    for (var ci2 = 1; ci2 <= LAST_SEQ; ci2++) {
      var sq = SEQS[CHAPTERS[ci2].seq], nm = CHAPTERS[ci2].seq;
      for (var fi = 0; fi < sq.n; fi++) {
        if (sq.ok[fi] && !sq.bm[fi] && !decPending['f|' + nm + '|' + fi] && !isx['f|' + nm + '|' + fi] && !keep['f|' + nm + '|' + fi]) {
          sq.imgs[fi] = undefined; sq.ok[fi] = false; sq.req[fi] = undefined;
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
      (function (key) {
        var t0 = performance.now();
        createImageBitmap(img).then(function (bm) {
          delete decPending[key];
          decMs = decMs * 0.9 + (performance.now() - t0) * 0.1;
          if (decKeep[key] && !jobHas(key)) jobStore(key, bm); else bm.close();
          kickDecode();
        }, function () { delete decPending[key]; });
      })(key);
      // more to do: next decode in a later task
      decTimer = setTimeout(decodeStep, gap);
      return;
    }
  }

  /* ------------------------------------------------------------------ *
   * Loader: the gate first (still + first frame), then Zeus
   * ------------------------------------------------------------------ */
  var loaderEl = $('#loader'), loaderBar = $('#loaderBar'), loaderPct = $('#loaderPct');
  var bootTotal = 5, bootDone = 0, booted = false; // gate still, gate frame 0, gate video's first frame, Zeus 0, Greek portal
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
    // progressive: the gate's ambience first, then the Greek journey's first chapter
    enqueueChapter(1, 0);
    enqueueFirst(2);
    pump();
  }
  still('realm-gate', bootTick);
  requestFrame('realm-gate', 0, bootTick);
  requestFrame('zeus', 0, bootTick);
  still('portal-greek', bootTick);
  pump();
  setTimeout(finishBoot, 6000); // never hold the visitor hostage

  /* ------------------------------------------------------------------ *
   * Canvas sizing
   * ------------------------------------------------------------------ */
  var VW = 0, VH = 0, DPR = 1, FXDPR = 1;
  var gateCompact = false;
  function resize() {
    VW = window.innerWidth; VH = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    FXDPR = Math.min(window.devicePixelRatio || 1, 1.5);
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
    c.drawImage(img, x, y, dw, dh);
    return { x: x, y: y, s: s, dw: dw, dh: dh };
  }

  // Each chapter's sequence spans its FULL scroll range, including both transitions:
  // it starts moving as the incoming wipe begins to reveal it (BOUNDS[ci] - WIPE/2) and
  // reaches its last frame only when the outgoing wipe has completed (BOUNDS[ci+1] + WIPE/2),
  // so there is no still "dead zone" before a hand-off. Hades runs on through the pull-back.
  function chapterFrame(ci, p) {
    if (ci <= 0 || ci > LAST_SEQ) return 0;
    var start = BOUNDS[ci] - WIPE / 2;
    var end = isCh(ci, 'hades') ? PULL_END : BOUNDS[ci + 1] + WIPE / 2;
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
    u: 0.5, focus: -1, hover: -1, xf: null, greekPt: null
  };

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
      if (real >= 0) img = s0.bm[real]; else { img = still('realm-gate'); if (!img) return null; }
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
    var gp = gatePt(xf, PORTALS[0].u, 0.42);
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
      var amt = Math.max(pt.hover, pt.seal);
      if (amt < 0.01) continue;
      c.save();
      var a = archPath(c, xf, pt, 1.02);
      c.clip();
      var k = 1 + 0.05 * pt.hover;
      c.translate(a.cx, a.cy); c.scale(k, k); c.translate(-a.cx, -a.cy);
      blit();
      c.restore();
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
    if (c === ctx) { gate.xf = xf; gate.greekPt = gp; }
    return xf;
  }

  function placePortals() {
    if (gateCompact || !gate.xf || gate.fly > 0) return;
    var xf = gate.xf;
    portalBtns.forEach(function (b, i) {
      var pt = PORTALS[i];
      var c = gatePt(xf, pt.u, 0.5).x / DPR;
      var top = gatePt(xf, pt.u, ARCH.outerTop).y / DPR;
      var bot = gatePt(xf, pt.u, ARCH.outerBottom).y / DPR;
      var hw = ARCH.outerHw * xf.dw * xf.zf / DPR;
      var k = Math.round(c) + ',' + Math.round(top) + ',' + Math.round(hw) + ',' + Math.round(bot);
      if (k === b._k) return;
      b._k = k;
      // keep the label readable when the push-in carries an outer arch toward the screen edge
      var lab = b._lab || (b._lab = $('.portal__label', b));
      var lh = (lab.offsetWidth || 200) / 2;
      var lc = clamp(c, lh + 14, VW - lh - 56);
      b.style.setProperty('--lx', (lc - c).toFixed(1) + 'px');
      b.style.width = (hw * 2).toFixed(1) + 'px';
      b.style.height = (bot - top).toFixed(1) + 'px';
      b.style.transform = 'translate3d(' + (c - hw).toFixed(1) + 'px,' + top.toFixed(1) + 'px,0)';
    });
  }

  /* ---------- chapters ---------- */
  var drawnInfo = {};   // QA: last drawn fractional frame per chapter
  function drawFallbackStill(c, ci, W, H, scale) {
    var key = CHAPTERS[ci].still;
    var img = key && (stillBm(key) || still(key));
    if (!img) return null;
    return drawCover(c, img, W, H, scale || 1, CHAPTERS[ci].focal, 0.5, 0, 0);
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
    if (sq.bm[i0]) {
      frame = sq.bm[i0]; fiDrawn = i0;
      if (fa > 0.002 && sq.bm[i0 + 1]) { frame2 = sq.bm[i0 + 1]; pos = ff; } else pos = i0;
    } else if (fa > 0.002 && sq.bm[i0 + 1]) {
      frame = sq.bm[i0 + 1]; fiDrawn = i0 + 1; pos = i0 + 1;
    } else {
      fiDrawn = nearestBmIdx(ch.seq, Math.round(ff));
      if (fiDrawn >= 0) { frame = sq.bm[fiDrawn]; pos = fiDrawn; }
    }
    if (c === ctx || !drawnInfo[ch.key]) drawnInfo[ch.key] = { ff: +ff.toFixed(3), alpha: frame2 ? +fa.toFixed(3) : 0, blended: !!frame2, shown: frame ? +pos.toFixed(3) : null };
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
        case 'wendigo': // a slow push toward the thing in the snow, with a faint wind sway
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
        case 'hades': scale = 1.0 + smooth(range(p, BOUNDS[CI.hades], BOUNDS[CI.web])) * 0.07; break;
      }
    }
    var xf = frame ? drawCover(c, frame, W, H, scale, ch.focal, 0.5, ox, oy) : drawFallbackStill(c, ci, W, H, scale);
    if (frame2 && xf) {
      var ga = c.globalAlpha; c.globalAlpha = ga * fa;
      c.drawImage(frame2, xf.x, xf.y, xf.dw, xf.dh);   // same transform as the base frame
      c.globalAlpha = ga;
    }
    if (ch.key === 'wendigo' && xf) {
      if (frame && !RM) drawWendigoHead(c, frame, frame2, fa, pos * OLD_LAST / (FRAMES - 1), xf);
      drawStyxGlow(c, W, H, now, t, xf);
    }
    if (ch.key === 'styx' && xf && c === ctx && frame) {
      styxXform = { x: xf.x / DPR, y: xf.y / DPR, s: xf.s / DPR, t: t };
    }
  }

  /* ---------- the Frozen Threshold: the Wendigo's head follows your cursor ---------- */
  // Skull centre (x, y) and skull radius r, in 1920×1080 frame px, measured on the sequence every
  // ~5 frames (it stalks toward the camera, so the head grows and drifts). Interpolated in between.
  var HEAD_KF = [
    [0, 750, 285, 70], [9, 745, 285, 70], [14, 822, 290, 75], [19, 895, 290, 80], [24, 915, 290, 85],
    [29, 925, 290, 90], [34, 925, 295, 95], [39, 923, 320, 105], [44, 891, 320, 110], [49, 866, 290, 115],
    [54, 878, 305, 120], [59, 924, 315, 125]
  ];
  function headAt(f) {
    for (var i = 0; i < HEAD_KF.length - 1; i++) {
      var a = HEAD_KF[i], b = HEAD_KF[i + 1];
      if (f <= b[0]) { var u = clamp((f - a[0]) / (b[0] - a[0]), 0, 1); return { x: lerp(a[1], b[1], u), y: lerp(a[2], b[2], u), r: lerp(a[3], b[3], u) }; }
    }
    var l = HEAD_KF[HEAD_KF.length - 1];
    return { x: l[1], y: l[2], r: l[3] };
  }
  // eased look direction (-1..1), driven by the pointer in tickWendigo()
  var wLook = { x: 0, y: 0, tx: 0, ty: 0, px: -1, py: -1, lastPtr: -1e9, sx: 0, sy: 0 };
  var headBuf = document.createElement('canvas'), hctx = headBuf.getContext('2d');
  var headMask = (function () { // soft round mask, built once: solid core (skull), feathered rim
    var m = document.createElement('canvas'); m.width = m.height = 256;
    var g = m.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.66, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    return m;
  })();
  // f is the (fractional) drawn position in old 0..59 units (HEAD_KF is indexed in those); the patch is cut from
  // the same two frames, blended the same way, as the body, so the head never steps while the body blends
  function drawWendigoHead(c, frame, frame2, fa, f, xf) {
    var h = headAt(f);
    var k = imgW(frame) / 1920;
    var R = h.r * 1.9;                       // patch radius (image px): skull plus the antler roots
    var ds = 2 * R * k * xf.s;               // patch size on screen (device px)
    if (ds < 8) return;
    var B = Math.min(640, Math.ceil(ds));
    if (headBuf.width !== B) { headBuf.width = headBuf.height = B; }
    hctx.globalCompositeOperation = 'source-over';
    hctx.clearRect(0, 0, B, B);
    hctx.globalAlpha = 1;
    hctx.drawImage(frame, (h.x - R) * k, (h.y - R) * k, 2 * R * k, 2 * R * k, 0, 0, B, B);
    if (frame2) {
      hctx.globalAlpha = fa;
      hctx.drawImage(frame2, (h.x - R) * k, (h.y - R) * k, 2 * R * k, 2 * R * k, 0, 0, B, B);
      hctx.globalAlpha = 1;
    }
    hctx.globalCompositeOperation = 'destination-in';
    hctx.drawImage(headMask, 0, 0, B, B);
    var cx = xf.x + h.x * k * xf.s, cy = xf.y + h.y * k * xf.s;
    var rs = h.r * k * xf.s;                 // skull radius on screen
    var dx = wLook.x * rs * 0.1, dy = wLook.y * rs * 0.05;
    var py = cy + rs * 1.4;                  // pivot at the neck
    c.save();
    c.translate(cx, py); c.rotate(wLook.x * 0.045); c.translate(-cx, -py);
    c.drawImage(headBuf, cx - ds / 2 + dx, cy - ds / 2 + dy, ds, ds);
    c.restore();
    if (c === ctx) { wLook.sx = cx / DPR; wLook.sy = cy / DPR; }
  }
  function tickWendigo(dt) {
    // a mouse is followed for as long as it is over the page; a touch only for a few seconds
    var idle = wLook.px < 0 || (wLook.touch && performance.now() - wLook.lastPtr > 4000);
    if (idle) { // no pointer to follow: it scans the dark slowly
      var tt = performance.now() / 1000;
      wLook.tx = Math.sin(tt * 0.35) * 0.7; wLook.ty = Math.sin(tt * 0.23) * 0.25;
    } else {
      var hx = wLook.sx || VW / 2, hy = wLook.sy || VH * 0.3;
      wLook.tx = clamp((wLook.px - hx) / (VW * 0.4), -1, 1);
      wLook.ty = clamp((wLook.py - hy) / (VH * 0.5), -1, 1);
    }
    var k = 1 - Math.pow(1 - 0.045, dt * 60); // inertia: it turns heavily, and settles
    wLook.x += (wLook.tx - wLook.x) * k;
    wLook.y += (wLook.ty - wLook.y) * k;
  }
  function lookAt(e) { wLook.px = e.clientX; wLook.py = e.clientY; wLook.lastPtr = performance.now(); wLook.touch = e.pointerType !== 'mouse'; }
  window.addEventListener('pointermove', lookAt, { passive: true });
  window.addEventListener('pointerdown', lookAt, { passive: true });
  document.addEventListener('mouseleave', function () { wLook.px = -1; });

  // a faint green glow low in the distance: the Styx, waiting beyond the snow (stronger as you descend)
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
  function drawWebBackdrop(c, p, W, H, now) {
    var pull = range(p, BOUNDS[CI.web] - WIPE / 2, PULL_END);
    var e = easeInOut(pull);
    var bg = stillBm(FATES_BG);
    var bx = RM ? 0 : -webPtr.x * 14 * DPR, by = RM ? 0 : -webPtr.y * 9 * DPR;
    if (bg) {
      c.save();
      c.globalAlpha = 0.25 + 0.75 * e;
      drawCover(c, bg, W, H, 1.14 - 0.08 * e, 0.5, 0.42, bx, by);
      c.restore();
    } else {
      var hs = stillBm('hades');
      if (hs) { c.save(); c.globalAlpha = 0.35; drawCover(c, hs, W, H, 1.1, 0.5, 0.5, bx, by); c.restore(); }
    }
    // darken toward the threads
    c.fillStyle = 'rgba(5,5,7,' + (0.38 * e).toFixed(3) + ')';
    c.fillRect(0, 0, W, H);
    if (pull >= 1) return;

    // the throne shrinks into the Hades medallion
    var hadesFrame = nearestFrame('hades', Math.round(chapterFrame(CI.hades, p) * (FRAMES - 1)));   // 240 frames: the nearest is already sub-pixel smooth
    var hadesStill = stillBm('hades');
    var src = hadesStill || hadesFrame;
    if (!src) return;
    var iw = imgW(src), ih = imgH(src);
    var node = WEB_BY_ID.hades;
    var sCover = Math.max(W / iw, H / ih) * 1.07;
    var R = Math.max(1, (node.r || 40) * DPR);
    var sEnd = R / (node.fr * ih);
    var s = Math.exp(lerp(Math.log(sCover), Math.log(sEnd), e));
    // where the face sits at the start (cover, focal .55) and where the node sits at the end
    var fx0 = (W - iw * sCover) * CHAPTERS[CI.hades].focal + node.fx * iw * sCover;
    var fy0 = (H - ih * sCover) * 0.5 + node.fy * ih * sCover;
    var tx = (webRect.left + node.lx) * DPR, ty = (webRect.top + node.ly) * DPR;
    var Fx = lerp(fx0, tx, e), Fy = lerp(fy0, ty, e);
    var Rfull = Math.max(Math.hypot(Fx, Fy), Math.hypot(W - Fx, Fy), Math.hypot(Fx, H - Fy), Math.hypot(W - Fx, H - Fy));
    var clipR = lerp(Rfull, R, Math.pow(e, 0.6));
    var ix = Fx - node.fx * iw * s, iy = Fy - node.fy * ih * s;
    // once the image is smaller than the screen, keep the circle inside it (no hard image edges)
    var inside = Math.min(Fx - ix, ix + iw * s - Fx, Fy - iy, iy + ih * s - Fy);
    clipR = Math.max(R, Math.min(clipR, inside + (1 - smooth(range(e, 0.05, 0.4))) * Rfull));
    c.save();
    c.beginPath(); c.arc(Fx, Fy, clipR, 0, Math.PI * 2); c.clip();
    if (hadesFrame && hadesStill) {
      c.globalAlpha = 1 - smooth(range(e, 0, 0.5));
      c.drawImage(hadesFrame, ix, iy, iw * s, ih * s);
      c.globalAlpha = smooth(range(e, 0, 0.5));
      c.drawImage(hadesStill, ix, iy, iw * s, ih * s);
    } else {
      c.drawImage(src, ix, iy, iw * s, ih * s);
    }
    c.restore();
    // a gold ring tightens as the scene becomes a medallion
    if (e > 0.05) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = 'rgba(233,201,135,' + (0.8 * smooth(range(e, 0.05, 0.6))).toFixed(3) + ')';
      c.lineWidth = 2 * DPR;
      c.shadowColor = 'rgba(233,180,100,.9)'; c.shadowBlur = 24 * DPR;
      c.beginPath(); c.arc(Fx, Fy, clipR, 0, Math.PI * 2); c.stroke();
      c.restore();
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
  // the Frozen Threshold: frost creeps in from every edge and closes over the cave (jagged rime front)
  var frostJag = [];
  for (var fj = 0; fj < 72; fj++) frostJag.push(fj % 3 === 0 ? 0.12 + Math.random() * 0.16 : -0.06 + Math.random() * 0.1);
  function frostGeom(w, W, H) {
    var cx = W * 0.5, cy = H * 0.42;
    var far = Math.max(Math.hypot(cx, cy), Math.hypot(W - cx, H - cy), Math.hypot(cx, H - cy), Math.hypot(W - cx, cy));
    var r = (1 - w) * far * 1.14;
    var pts = [], n = frostJag.length;
    for (var i = 0; i < n; i++) {
      var ang = i / n * Math.PI * 2;
      var rr = r * (1 + frostJag[i] * (0.4 + 0.6 * (1 - w)));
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
  // Wendigo → Styx: blown snow is dragged into the mist front and melts into it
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
    var key = keyOf(ci);
    if (a <= 0.01 || !info && key !== 'cerberus') return;
    ctx.save();
    if (key === 'zeus' || key === 'hades') { // radial flare: gold-white portal light / ember bloom
      ctx.globalCompositeOperation = 'lighter';
      var r = info.r;
      var c0 = key === 'zeus' ? '255,226,160' : '255,120,40', c1 = key === 'zeus' ? '255,250,230' : '255,210,140';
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
    } else if (key === 'wendigo') { // rime: a pale frost band on the advancing front, ice-white rim
      var fg = info;
      if (fg.r > 1) {
        var rim = ctx.createRadialGradient(fg.cx, fg.cy, fg.r * 0.85, fg.cx, fg.cy, fg.r * 1.45 + 40 * DPR);
        rim.addColorStop(0, 'rgba(210,230,255,0)');
        rim.addColorStop(0.3, 'rgba(215,235,255,' + (0.42 * a).toFixed(3) + ')');
        rim.addColorStop(1, 'rgba(180,210,240,0)');
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = rim;
        ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'lighter';
        ctx.beginPath(); frostPath(ctx, fg);
        ctx.strokeStyle = 'rgba(225,240,255,' + (0.8 * a).toFixed(3) + ')';
        ctx.lineWidth = 1.5 * DPR; ctx.shadowColor = 'rgba(170,215,255,.95)'; ctx.shadowBlur = 16 * DPR;
        ctx.stroke();
      }
    } else if (key === 'styx') { // mist (from the Wendigo: the snow is dragged into it and melts)
      ctx.globalCompositeOperation = 'screen';
      var edge = info, fw = W * 0.35, fromSnow = keyOf(ci - 1) === 'wendigo';
      var g = ctx.createLinearGradient(edge - fw * 1.1, 0, edge + fw * 0.2, 0);
      g.addColorStop(0, 'rgba(150,175,185,0)');
      g.addColorStop(0.55, fromSnow ? 'rgba(195,215,228,' + (0.68 * a) + ')' : 'rgba(170,195,205,' + (0.55 * a) + ')');
      g.addColorStop(1, 'rgba(150,175,185,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      if (fromSnow) {
        var tnow = performance.now() / 1000, span = W * 0.5, flake = sprite('snow');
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

  var currentChapter = 0;
  function render(p) {
    var W = sceneCanvas.width, H = sceneCanvas.height;
    var ci = 0;
    for (var i = 1; i < NCH; i++) if (p >= BOUNDS[i] - WIPE / 2) ci = i;
    var wipeStart = BOUNDS[ci] - WIPE / 2;
    var w = ci > 0 ? range(p, wipeStart, wipeStart + WIPE) : 1;

    if (w >= 1 || ci === 0 || isCh(ci, 'web')) {
      drawChapter(ctx, ci, p, W, H);
      return;
    }
    drawChapter(ctx, ci - 1, p, W, H);   // outgoing
    drawChapter(bctx, ci, p, W, H);      // incoming, in the buffer
    var key = keyOf(ci);
    if (key === 'styx') {
      // keep the drop-target transform current while the styx frame is still in the buffer
      var fr = nearestFrame('styx', 0);
      if (fr) {
        var s = Math.max(W / imgW(fr), H / imgH(fr)) * 1.02;
        styxXform = { x: (W - imgW(fr) * s) * CHAPTERS[CI.styx].focal / DPR, y: (H - imgH(fr) * s) * 0.5 / DPR, s: s / DPR, t: 0 };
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
    if (key === 'zeus') {
      var gp = gate.greekPt || { x: W * 0.15, y: H * 0.42 };
      info = maskRadialAt(bctx, w, W, H, gp.x, gp.y);
    }
    else if (key === 'athena') info = maskDiagonal(bctx, ew, W, H);
    else if (key === 'poseidon') info = maskWave(bctx, ew, W, H);
    else if (key === 'medusa') info = maskEye(bctx, w, W, H);
    else if (key === 'wendigo') info = maskFrost(bctx, ew, W, H);
    else if (key === 'styx') info = maskMist(bctx, ew, W, H);
    else if (key === 'cerberus') maskCurtain(bctx, w, W, H);
    else info = maskRadialAt(bctx, w, W, H, W * 0.5, H * 0.42);
    bctx.restore();
    ctx.drawImage(buf, 0, 0);
    var linear = key === 'zeus' || key === 'medusa' || key === 'cerberus' || key === 'hades';
    edgeFx(ci, linear ? w : ew, info, W, H);
  }

  /* ------------------------------------------------------------------ *
   * Lighting grade (CSS soft-light) + fx wash target
   * ------------------------------------------------------------------ */
  var washTarget = hexToRgb('#6c7a8c'), washNow = washTarget.slice(), washA = 0.06, washANow = 0.06;
  function gradeFor(ci) {
    var g = BASE_GRADE[ci], key = keyOf(ci);
    if (key === 'zeus' && state.zeus) return { c: '#a9c8ff', a: .44, wash: '#bcd4ff', wa: .14 };
    if (key === 'poseidon' && state.sea) return { c: SEA[state.sea].grade, a: SEA[state.sea].gradeA, wash: SEA[state.sea].grade, wa: .14 };
    if (key === 'athena' && state.aegis) return { c: AEGIS[state.aegis].grade, a: AEGIS[state.aegis].gradeA, wash: AEGIS[state.aegis].grade, wa: .14 };
    if (key === 'medusa' && state.gaze) return { c: GAZE[state.gaze].grade, a: GAZE[state.gaze].gradeA, wash: GAZE[state.gaze].grade, wa: .12 };
    if (key === 'wendigo') return { c: g.c, a: g.a, wash: '#9cc0ea', wa: .1 };
    if (key === 'styx' && state.obol) return { c: '#3fe0c5', a: .46, wash: '#3fe0c5', wa: .16 };
    if (key === 'cerberus' && state.hound) return { c: HOUND[state.hound].grade, a: HOUND[state.hound].gradeA, wash: HOUND[state.hound].grade, wa: .14 };
    if (key === 'hades') {
      var v = verdict();
      return { c: v.grade, a: .36, wash: v.grade, wa: .1 };
    }
    return { c: g.c, a: g.a, wash: g.c, wa: .06 };
  }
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
    snow: [232, 242, 255]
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

  var MOBILE = window.innerWidth < 720;
  var CAP = RM ? 50 : (MOBILE ? 120 : 240);
  var particles = [];
  var PTYPES = ['ember', 'ash', 'mote', 'mist', 'snow'];
  function chapterMix(ci) {
    var m;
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
      case 'wendigo': m = { ember: 0, ash: 0, mote: 0, mist: 0.07, snow: 0.75, ec: 'steel', mc: 'pale', gc: 'pale' }; break; // blizzard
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
  // Wendigo → Styx: the blizzard turns to river mist. Some flakes become mist banks where they are,
  // the rest slow, swell and melt away (see the 'melt' branch in tickFx).
  function snowToMist() {
    var made = 0, want = Math.round(0.1 * CAP);
    for (var i = 0; i < particles.length; i++) {
      var q = particles[i];
      if (q.type !== 'snow') continue;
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
    var flick = isCh(currentChapter, 'cerberus') || isCh(currentChapter, 'hades')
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
    var counts = { ember: 0, ash: 0, mote: 0, mist: 0, snow: 0 };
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
    if (ci >= CI.cerberus) loadFinaleAssets();
    pump();
  }
  function scrollToProgress(p, instant) {
    var y = p * maxScroll();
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
    portalBtns[0].classList.remove('is-beckon'); void portalBtns[0].offsetWidth; portalBtns[0].classList.add('is-beckon');
  }
  window.addEventListener('wheel', function (e) {
    if (gate.pendingLock && e.deltaY > 0) gate.pendingLock = false;
    if (gate.locked && modal.hidden && forge.hidden) nudgeGate();
  }, { passive: true });
  window.addEventListener('touchmove', function () { if (gate.locked && modal.hidden && forge.hidden) nudgeGate(); }, { passive: true });

  function realmIndex(realm) { for (var i = 0; i < PORTALS.length; i++) if (PORTALS[i].realm === realm) return i; return -1; }
  portalBtns.forEach(function (b, i) {
    b.addEventListener('mouseenter', function () { gate.hover = i; if (i === 0) prefetchZeus(); });
    b.addEventListener('mouseleave', function () { if (gate.hover === i) gate.hover = -1; });
    b.addEventListener('focus', function () {
      var kb = true;
      try { kb = b.matches(':focus-visible'); } catch (e) {}
      if (kb || gateCompact) gate.focus = i;
      if (i === 0) prefetchZeus();
    });
    b.addEventListener('blur', function () { if (gate.focus === i) gate.focus = -1; });
    b.addEventListener('click', function () {
      audio.unlockSfx();
      var realm = b.getAttribute('data-realm');
      if (gateCompact) gate.focus = i;
      if (realm === 'greek') enterGreek(JUMPS[1]);
      else openForge(i);
    });
  });
  var zeusPrefetched = false;
  function prefetchZeus() { if (zeusPrefetched) return; zeusPrefetched = true; enqueueChapter(1, 0, true); pump(); }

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

  // Greek: fly through the portal, flare, and land in the journey
  var warp = $('#warp');
  function enterGreek(targetP) {
    if (gate.entering) return;
    if (targetP == null) targetP = JUMPS[1];
    gate.entering = true;
    gate.pendingLock = false;
    body.classList.add('is-entering');
    decTargetP = targetP; // decode the landing frames during the fly-through
    prefetchFor(targetP);
    audio.unlockSfx();
    audio.whoosh();
    var calm = RM;
    gate.flying = true;
    gate.flyStart = performance.now();
    gate.flyDur = calm ? 700 : 1500;
    var t1 = calm ? 200 : 850, t2 = calm ? 700 : 1950, t3 = calm ? 950 : 2300;
    setTimeout(function () { warp.classList.add('is-on'); }, t1);
    setTimeout(function () { warp.classList.add('is-white'); audio.chime(0); }, t2);
    setTimeout(function () {
      // under cover of the flare: open the journey and land on the target
      unlockGate();
      scrollToProgress(targetP, true);
      if (!lenis) window.scrollTo(0, targetP * maxScroll());
      smoothP = targetP;
      gate.fly = 0; gate.flying = false;
      updateDom(targetP);
      render(targetP);
      warp.classList.add('is-out');
      if (isCh(chapterAt(targetP), 'zeus') && !calm) {
        setTimeout(function () { spawnBolt(VW * 0.62, -20, VW * 0.5, VH * 0.6, 1); flash('rgba(190,215,255,.6)'); audio.thunder(); }, 380);
      }
    }, t3);
    setTimeout(function () {
      warp.classList.remove('is-on', 'is-white', 'is-out');
      body.classList.remove('is-entering');
      gate.entering = false;
      var first = $('.ch[data-key="zeus"] .preview');
      if (document.activeElement && document.activeElement.classList.contains('portal') && first && isCh(chapterAt(targetP), 'zeus')) first.focus({ preventScroll: true });
    }, t3 + (calm ? 500 : 1250));
  }

  function goGate() {
    if (gate.entering) return;
    if (!forge.hidden) closeForge();
    if (gate.locked) return;
    if (getProgress() < 0.003) { lockGate(); return; }
    gate.pendingLock = true;
    scrollToProgress(0);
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
    if (gate.locked) { enterGreek(JUMPS[ci]); return; }
    scrollToProgress(JUMPS[ci]);
  }

  /* ------------------------------------------------------------------ *
   * Per-frame DOM choreography
   * ------------------------------------------------------------------ */
  var lastP = -1;
  var revealedVerdict = false, revealedReel = false;
  function chapterLocal(ci, p) { return (p - BOUNDS[ci]) / (BOUNDS[ci + 1] - BOUNDS[ci]); }
  function finaleP(p) { return range(p, PULL_END, 1); }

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
      else if (isCh(idx, 'hades')) o = range(lp, 0.1, 0.24) * (1 - range(p, WEB_B - WIPE / 2, WEB_B + 0.004));
      else if (isCh(idx, 'web')) o = range(p, WEB_B + 0.012, PULL_END);
      else o = range(lp, 0.08, 0.18) * (1 - range(lp, 0.9, 0.99));
      var os = o.toFixed(3);
      if (os !== el._o) { el.style.opacity = os; el._o = os; }
      var live = o > 0.02;
      if (live !== el.classList.contains('is-live')) el.classList.toggle('is-live', live);

      // word-by-word reveal
      var words = captionSets[idx];
      if (words && words.length && live) {
        var a = isCh(idx, 'hades') ? 0.12 : 0.1, b = isCh(idx, 'hades') ? 0.3 : 0.42, r;
        if (isCh(idx, 'web')) r = range(finaleP(p), 0.02, 0.3) * words.length;
        else r = range(lp, a, b) * words.length;
        for (var w = 0; w < words.length; w++) {
          var on = w < r;
          if (on !== words[w].classList.contains('on')) words[w].classList.toggle('on', on);
        }
      }
    });

    // gate mist, styx mist (it starts rolling in as the Wendigo's snow is swept into it)
    var SB = BOUNDS[CI.styx], CB = BOUNDS[CI.cerberus];
    var fogO = 0.5 * (1 - range(p, 0.005, BOUNDS[1])) + 0.32 * range(p, SB - 0.012, SB + 0.027) * (1 - range(p, CB - 0.027, CB));
    var fs = fogO.toFixed(3);
    if (fs !== fogEl._o) {
      fogEl.style.opacity = fs; fogEl._o = fs;
      // fully faded: take the three blurred, animated layers out of compositing altogether
      var fv = fogO > 0.0005 ? '' : 'hidden';
      if (fv !== fogEl._v) { fogEl.style.visibility = fv; fogEl._v = fv; }
    }

    stage.classList.toggle('in-finale', p > WEB_B - 0.009);
    stage.classList.toggle('at-gate', p < BOUNDS[1] - WIPE / 2);

    // the Frozen Threshold: cross it, or look back
    frostCheck(ci, p);

    // drop target follows Charon's skiff
    var lpS = chapterLocal(CI.styx, p);
    var dropOn = isCh(ci, 'styx') && !state.obol && lpS > 0.16 && lpS < 0.92;
    dropEl.classList.toggle('is-on', dropOn);
    positionDrop();

    // verdict at Hades
    var lpH = chapterLocal(CI.hades, p);
    if (lpH > 0.22 && lpH < 1.2 && !revealedVerdict) { revealedVerdict = true; inscribeVerdict(); }
    if (lpH < 0.05 && revealedVerdict) revealedVerdict = false;
    // reel in the finale
    var fp = finaleP(p);
    if (fp > 0.42 && !revealedReel) { revealedReel = true; $('#reel').classList.add('is-in'); }
    if (fp < 0.2 && revealedReel) { revealedReel = false; $('#reel').classList.remove('is-in'); }

    // HUD
    var pb = 'scaleX(' + p.toFixed(4) + ')';
    if (pb !== progressBar._t) { progressBar.style.transform = pb; progressBar._t = pb; }
    var at = altitudeText(p);
    if (at !== hudDepth._t) { hudDepth.textContent = at; hudDepth._t = at; }
    skipBtn.classList.toggle('is-hidden', p > WEB_B + 0.054);
  }

  // Trial V — the Frozen Threshold. No choice to make: keep descending. Scroll back up once you are
  // well inside it and it notices ("Do not look back"). Reaching the Styx marks it crossed.
  var frost = { maxLp: 0, warned: false, armed: false, prev: 0 };
  var frostIns = $('#frostInscription'), frostTrial = $('#trialFrost');
  function frostCheck(ci, p) {
    var lp = chapterLocal(CI.wendigo, p);
    if (isCh(ci, 'wendigo')) {
      // only a walk in from above counts, and only the visitor's own scrolling (not a rail/web jump)
      if (frost.prev !== ci) { frost.armed = frost.prev < ci; frost.maxLp = lp; }
      if (decTargetP !== null) frost.armed = false;
      if (lp > frost.maxLp) frost.maxLp = lp;
      if (frost.armed && !frost.warned && frost.maxLp > 0.3 && frost.maxLp - lp > 0.06 && lp > 0.12) lookedBack();
    }
    frost.prev = ci;
    if (ci > CI.wendigo && !state.frost) {
      state.frost = 'crossed';
      setTrack('frost', 'Crossed', '#bfe0ff');
      refreshVerdict();
    }
  }
  function lookedBack() {
    frost.warned = true;
    if (frostIns) {
      frostIns.textContent = 'You looked back. In the white, something stopped walking — and turned its skull toward you.';
      frostIns.classList.remove('is-new'); void frostIns.offsetWidth; frostIns.classList.add('is-new');
    }
    if (frostTrial) frostTrial.classList.add('is-seen');
    flash('rgba(190,220,255,.45)');
    audio.hiss();
    if (state.frost !== 'looked') { state.frost = 'looked'; setTrack('frost', 'Looked back', '#9fc6ee'); refreshVerdict(); }
  }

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
      t.style.backgroundImage = "url('" + t.getAttribute('data-thumb') + "')";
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
    if (ch.key === 'wendigo' && prevKey !== 'wendigo') { // the blizzard is already blowing when you arrive
      var nSnow = Math.round(0.35 * CAP), mixW = chapterMix(ci);
      for (var sI = 0; sI < nSnow; sI++) spawn('snow', mixW, true);
    }
    if (ch.key === 'styx' && prevKey === 'wendigo') snowToMist();
    applyGrade(ci);
    // loading priority: current chapter around the frame we're on, then the next one
    if (ch.seq) {
      var fi = ci === 0 ? 0 : Math.round(chapterFrame(ci, getProgress()) * (FRAMES - 1));
      enqueueChapter(ci, fi, true);
      if (!SEQS[ch.seq].ok[0] && ch.still) still(ch.still); // fallback still while frames arrive
    }
    if (ci + 1 < NCH) enqueueChapter(ci + 1, 0, false);
    if (ci + 2 < NCH) enqueueFirst(ci + 2);
    if (ci >= CI.cerberus) loadFinaleAssets();
    loadThumbs(ci); loadThumbs(ci + 1);
    pump();
    audio.chapter(ci);
  }

  /* ------------------------------------------------------------------ *
   * FINALE — the Greek thread web
   * ------------------------------------------------------------------ */
  // ch: the chapter (by key) a node returns to. x,y = desktop layout, mx,my = portrait layout.
  var WEB_NODES = [
    { id: 'zeus', ch: 'zeus', mx: 0.5, my: 0.0, name: 'Zeus', sub: 'King of the gods', x: 0.5, y: 0.1, d: 0.9, still: 'zeus', fx: 0.498, fy: 0.255, fr: 0.15, delay: 0.03 },
    { id: 'athena', ch: 'athena', mx: 0.1, my: 0.24, name: 'Athena', sub: 'Born from Zeus', x: 0.17, y: 0.2, d: 0.6, still: 'athena', fx: 0.508, fy: 0.165, fr: 0.13, delay: 0.12 },
    { id: 'poseidon', ch: 'poseidon', mx: 0.27, my: 0.56, name: 'Poseidon', sub: 'Lord of the sea', x: 0.33, y: 0.66, d: 0.8, still: 'poseidon', fx: 0.51, fy: 0.21, fr: 0.15, delay: 0.07 },
    { id: 'medusa', ch: 'medusa', mx: 0.08, my: 0.92, name: 'Medusa', sub: 'The cursed gorgon', x: 0.07, y: 0.8, d: 0.5, still: 'medusa', fx: 0.583, fy: 0.33, fr: 0.2, delay: 0.18 },
    { id: 'wendigo', ch: 'wendigo', mx: 0.38, my: 0.78, name: 'Wendigo', sub: 'The hunger between', x: 0.5, y: 0.93, d: 0.6, still: 'wendigo', fx: 0.389, fy: 0.255, fr: 0.085, delay: 0.22 },
    { id: 'hades', ch: 'hades', mx: 0.73, my: 0.56, name: 'Hades', sub: 'King of the dead', x: 0.67, y: 0.66, d: 0.8, still: 'hades', fx: 0.576, fy: 0.3, fr: 0.15, delay: 0 },
    { id: 'charon', ch: 'styx', mx: 0.9, my: 0.24, name: 'Charon', sub: 'Ferryman of the Styx', x: 0.86, y: 0.2, d: 0.55, still: 'styx', fx: 0.394, fy: 0.31, fr: 0.14, delay: 0.14 },
    { id: 'cerberus', ch: 'cerberus', mx: 0.92, my: 0.92, name: 'Cerberus', sub: 'Hound of Hades', x: 0.93, y: 0.8, d: 0.65, still: 'cerberus', fx: 0.505, fy: 0.5, fr: 0.22, delay: 0.2 }
  ];
  var WEB_BY_ID = {};
  WEB_NODES.forEach(function (n, i) { n.ci = CI[n.ch]; WEB_BY_ID[n.id] = n; n.ph = i * 1.7; n.appear = 0; n.lit = 0; n.lx = 0; n.ly = 0; n.r = 40; });
  var WEB_LINKS = [
    { a: 'zeus', b: 'hades', label: 'Brothers', kind: 'gold', bow: -0.08, start: 0.1, dupe: true },
    { a: 'poseidon', b: 'hades', label: 'Brothers', kind: 'gold', bow: 0.12, start: 0.14 },
    { a: 'zeus', b: 'poseidon', label: 'Brothers', kind: 'gold', bow: -0.08, start: 0.18, dupe: true },
    { a: 'zeus', b: 'athena', label: 'Father · Daughter', kind: 'gold', bow: -0.12, start: 0.24 },
    { a: 'charon', b: 'hades', label: 'His Ferryman', kind: 'gold', bow: 0.1, start: 0.28 },
    { a: 'hades', b: 'cerberus', label: 'His Hound', kind: 'gold', bow: -0.12, start: 0.32 },
    { a: 'athena', b: 'medusa', label: 'Cursed · Rivals', kind: 'crimson', bow: 0.14, start: 0.38 },
    { a: 'poseidon', b: 'medusa', label: 'In her Temple', kind: 'crimson', bow: 0.12, start: 0.44 },
    { a: 'wendigo', b: 'cerberus', label: 'Monsters at the threshold', short: 'Monsters', kind: 'crimson', bow: 0.1, start: 0.5 }
  ];
  WEB_LINKS.forEach(function (L, i) { L.A = WEB_BY_ID[L.a]; L.B = WEB_BY_ID[L.b]; L.ph = i * 2.3; L.draw = 0; L.lit = 0; L.pts = []; for (var k = 0; k <= 28; k++) L.pts.push({ x: 0, y: 0 }); });

  var webEl = $('#web'), webNodesEl = $('#webNodes'), webCanvas = $('#webCanvas'), finaleEl = $('.ch.finale');
  var wctx = webCanvas.getContext('2d');
  var webRect = { left: 0, top: 0, width: 1, height: 1 };
  var WDPR = 1;
  var webPtr = { x: 0, y: 0, tx: 0, ty: 0 };
  var webHover = null;
  var GOLD = [220, 170, 90], GOLD_HI = [255, 232, 186], CRIM = [214, 38, 44], CRIM_HI = [255, 150, 120];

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
  var SPR_GOLD = makeGlow([220, 170, 90]), SPR_CRIM = makeGlow([235, 60, 40]);

  WEB_NODES.forEach(function (n) {
    var el = document.createElement('button');
    el.type = 'button';
    el.className = 'wnode';
    el.setAttribute('data-node', n.id);
    el.setAttribute('data-cursor', 'Return');
    var label = n.ch === 'hades' ? 'the Throne of Hades' : CHAPTERS[n.ci].name;
    el.setAttribute('aria-label', n.name + ', ' + n.sub + ' — return to ' + label);
    el.innerHTML = '<span class="wnode__halo" aria-hidden="true"></span>' +
      '<canvas class="wnode__face" aria-hidden="true"></canvas>' +
      '<span class="wnode__label" aria-hidden="true"><b>' + n.name + '</b><small>' + n.sub + '</small></span>';
    el.addEventListener('mouseenter', function () { webHover = n.id; });
    el.addEventListener('mouseleave', function () { if (webHover === n.id) webHover = null; });
    el.addEventListener('focus', function () { webHover = n.id; });
    el.addEventListener('blur', function () { if (webHover === n.id) webHover = null; });
    el.addEventListener('click', function () {
      audio.unlockSfx(); audio.choice(1.2);
      n.pluck = 1;
      scrollToProgress(JUMPS[n.ci]);
    });
    webNodesEl.appendChild(el);
    n.el = el;
    n.face = $('.wnode__face', el);
  });

  function paintMedallion(n, img) {
    if (!img || !n.face) return;
    var size = Math.max(32, Math.round((n.r || 40) * 2 * Math.min(2, window.devicePixelRatio || 1)));
    var c = n.face;
    c.width = c.height = size;
    var g = c.getContext('2d');
    var ih = img.naturalHeight, iw = img.naturalWidth;
    var rr = n.fr * ih;
    g.save();
    g.beginPath(); g.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2); g.clip();
    g.drawImage(img, n.fx * iw - rr, n.fy * ih - rr, rr * 2, rr * 2, 0, 0, size, size);
    var v = g.createRadialGradient(size / 2, size * 0.42, size * 0.2, size / 2, size / 2, size / 2);
    v.addColorStop(0, 'rgba(5,5,7,0)');
    v.addColorStop(1, 'rgba(5,5,7,.55)');
    g.fillStyle = v; g.fillRect(0, 0, size, size);
    g.restore();
    n.painted = true;
    n.el.classList.add('is-ready');
  }

  function resizeWeb() {
    WDPR = Math.min(window.devicePixelRatio || 1, 2);
    webCanvas.width = Math.round(VW * WDPR);
    webCanvas.height = Math.round(VH * WDPR);
    var r = webEl.getBoundingClientRect();
    webRect = { left: r.left, top: r.top, width: Math.max(1, r.width), height: Math.max(1, r.height) };
    var nd = WEB_NODES[0].el.offsetWidth || 80;
    var pad = nd / 2 + 4;
    var tall = webRect.height > webRect.width * 0.9; // portrait web: a taller, narrower layout
    WEB_NODES.forEach(function (n) {
      n.r = (n.el.offsetWidth || nd) / 2;
      var x = tall ? n.mx : n.x, y = tall ? n.my : n.y;
      n.lx = pad + x * (webRect.width - pad * 2);
      n.ly = pad + y * (webRect.height - pad * 2 - 18);
      var rec = STILLS[n.still];
      if (rec && rec.done && rec.img.naturalWidth) paintMedallion(n, rec.img);
    });
  }

  function computeLink(L, t) {
    var A = L.A, B = L.B;
    var ax = A.sx, ay = A.sy, bx = B.sx, by = B.sy;
    var dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    var nx = -dy / len, ny = dx / len;
    var sway = RM ? 0 : Math.sin(t * 0.8 + L.ph) * len * 0.012 + Math.sin(t * 1.9 + L.ph * 2) * 1.2;
    var pluck = (A.pluck || 0) + (B.pluck || 0);
    var b = L.bow * len + sway + Math.sin(t * 30) * pluck * 10;
    var c1x = ax + dx * 0.33 + nx * b, c1y = ay + dy * 0.33 + ny * b;
    var c2x = ax + dx * 0.67 + nx * b * 0.85, c2y = ay + dy * 0.67 + ny * b * 0.85;
    var n = L.pts.length - 1;
    for (var i = 0; i <= n; i++) {
      var u = i / n, iu = 1 - u;
      L.pts[i].x = iu * iu * iu * ax + 3 * iu * iu * u * c1x + 3 * iu * u * u * c2x + u * u * u * bx;
      L.pts[i].y = iu * iu * iu * ay + 3 * iu * iu * u * c1y + 3 * iu * u * u * c2y + u * u * u * by;
    }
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

  function tickWeb(now, p, dt) {
    var o = parseFloat(finaleEl.style.opacity || 0);
    var pull = range(p, BOUNDS[CI.web] - WIPE / 2, PULL_END);
    var active = pull > 0 && isCh(currentChapter, 'web');
    if (!active) { if (webCanvas._dirty) { wctx.setTransform(1, 0, 0, 1, 0, 0); wctx.clearRect(0, 0, webCanvas.width, webCanvas.height); webCanvas._dirty = false; } return; }
    webCanvas._dirty = true;
    var t = now / 1000;
    var fp = finaleP(p);
    // pointer parallax (smoothed)
    webPtr.x += (webPtr.tx - webPtr.x) * 0.06;
    webPtr.y += (webPtr.ty - webPtr.y) * 0.06;
    var par = RM ? 0 : (VW < 720 ? 6 : 16);

    var lit = {};
    if (webHover) { lit[webHover] = 1; WEB_LINKS.forEach(function (L) { if (L.a === webHover || L.b === webHover) { lit[L.a] = 1; lit[L.b] = 1; } }); }

    WEB_NODES.forEach(function (n) {
      var target = n.id === 'hades' ? (pull >= 1 ? 1 : 0) : smooth(range(fp, n.delay, n.delay + 0.12));
      n.appear += (target - n.appear) * (RM ? 0.5 : 0.18);
      if (Math.abs(target - n.appear) < 0.002) n.appear = target;
      n.lit += ((webHover ? (lit[n.id] ? 1 : -0.6) : 0) - n.lit) * 0.15;
      n.pluck = (n.pluck || 0) * 0.92;
      var sway = RM ? 0 : Math.sin(t * 0.7 + n.ph) * 3;
      n.sx = webRect.left + n.lx + webPtr.x * par * n.d;
      n.sy = webRect.top + n.ly + webPtr.y * par * n.d * 0.7 + sway;
      var sc = (0.6 + 0.4 * n.appear) * (1 + Math.max(0, n.lit) * 0.06);
      var tf = 'translate3d(' + (n.sx - webRect.left - n.r).toFixed(1) + 'px,' + (n.sy - webRect.top - n.r).toFixed(1) + 'px,0) scale(' + sc.toFixed(3) + ')';
      if (tf !== n._tf) { n.el.style.transform = tf; n._tf = tf; }
      var op = n.appear.toFixed(3);
      if (op !== n._op) { n.el.style.opacity = op; n._op = op; n.el.classList.toggle('is-hidden', n.appear < 0.05); }
      var dim = !!webHover && !lit[n.id];
      if (dim !== n._dim) { n.el.classList.toggle('is-dim', dim); n._dim = dim; }
      var on = !!webHover && webHover === n.id;
      if (on !== n._on) { n.el.classList.toggle('is-lit', on); n._on = on; }
    });

    var c = wctx;
    c.setTransform(WDPR, 0, 0, WDPR, 0, 0);
    c.clearRect(0, 0, VW, VH);
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round'; c.lineJoin = 'round';
    var small = VW < 720;
    for (var i = 0; i < WEB_LINKS.length; i++) {
      var L = WEB_LINKS[i];
      var d = smooth(range(fp, L.start, L.start + 0.22));
      L.draw = d;
      var isLit = webHover && (L.a === webHover || L.b === webHover);
      L.lit += ((isLit ? 1 : webHover ? -0.7 : 0) - L.lit) * 0.12;
      if (d <= 0.001) continue;
      computeLink(L, t);
      var base = L.kind === 'gold' ? GOLD : CRIM, hi = L.kind === 'gold' ? GOLD_HI : CRIM_HI;
      var a = clamp(0.85 + L.lit * 0.6, 0.18, 1.4);
      var n = L.pts.length - 1, end = d * n, m = Math.floor(end), f = end - m;
      c.beginPath();
      c.moveTo(L.pts[0].x, L.pts[0].y);
      for (var j = 1; j <= m && j <= n; j++) c.lineTo(L.pts[j].x, L.pts[j].y);
      var hx = L.pts[Math.min(m, n)].x, hy = L.pts[Math.min(m, n)].y;
      if (f > 0 && m < n) { hx = L.pts[m].x + (L.pts[m + 1].x - L.pts[m].x) * f; hy = L.pts[m].y + (L.pts[m + 1].y - L.pts[m].y) * f; c.lineTo(hx, hy); }
      var boost = 1 + Math.max(0, L.lit) * 1.2;
      var wv = small ? 0.7 : 1;
      c.strokeStyle = rgba(base, a * 0.08 * boost); c.lineWidth = (12 + Math.max(0, L.lit) * 8) * wv; c.stroke();
      c.strokeStyle = rgba(base, a * 0.28 * boost); c.lineWidth = (4 + Math.max(0, L.lit) * 2) * wv; c.stroke();
      c.strokeStyle = rgba(hi, a * 0.9); c.lineWidth = Math.max(0.8, 1.4 * wv); c.stroke();
      if (d < 0.999) { // the needle-head of a thread being woven
        var sz = 40 * (0.8 + 0.2 * Math.sin(t * 20));
        c.globalAlpha = 1;
        c.drawImage(L.kind === 'gold' ? SPR_GOLD : SPR_CRIM, hx - sz / 2, hy - sz / 2, sz, sz);
      }
    }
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
      c.globalAlpha = clamp(Math.sin(pu.t * Math.PI) * (0.6 + Math.max(0, pu.L.lit) * 0.4), 0, 1);
      c.drawImage(pu.L.kind === 'gold' ? SPR_GOLD : SPR_CRIM, tmpPt.x - pu.s / 2, tmpPt.y - pu.s / 2, pu.s, pu.s);
    }
    c.globalAlpha = 1;

    // thread labels
    c.globalCompositeOperation = 'source-over';
    var fs = small ? 8.5 : 10.5;
    c.font = '600 ' + fs + 'px ' + (webFontReady ? 'Cinzel, ' : '') + 'Georgia, serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if ('letterSpacing' in c) c.letterSpacing = small ? '1px' : '2px';
    for (var li = 0; li < WEB_LINKS.length; li++) {
      var L3 = WEB_LINKS[li];
      if (L3.draw < 0.98) continue;
      if (small && L3.dupe && !(L3.lit > 0.2)) continue; // one 'Brothers' is enough on a phone
      var la = clamp((webHover ? (L3.lit > 0 ? 1 : 0.18) : 0.82) * o, 0, 1);
      if (la < 0.02) continue;
      linkPt(L3, 0.5, tmpPt);
      var txt = (small && L3.short ? L3.short : L3.label).toUpperCase();
      var tw = c.measureText(txt).width + (small ? 10 : 16);
      tmpPt.x = clamp(tmpPt.x, tw / 2 + 4, VW - tw / 2 - 4);
      var th = small ? 15 : 19;
      c.globalAlpha = la;
      c.fillStyle = 'rgba(6,5,7,.82)';
      c.strokeStyle = L3.kind === 'gold' ? 'rgba(200,155,82,.55)' : 'rgba(214,60,50,.6)';
      c.lineWidth = 1;
      roundRect(c, tmpPt.x - tw / 2, tmpPt.y - th / 2, tw, th, th / 2);
      c.fill(); c.stroke();
      c.fillStyle = L3.kind === 'gold' ? '#f0d49a' : '#ff9a86';
      c.fillText(txt, tmpPt.x, tmpPt.y + 0.5);
    }
    c.globalAlpha = 1;
    if ('letterSpacing' in c) c.letterSpacing = '0px';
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
    var target = getProgress();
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
        if (gate.entering && i === 0) want = 1;
        pt.hover += (want - pt.hover) * 0.12;
        pt.seal *= 0.965;
        if (pt.seal < 0.01) pt.seal = 0;
        if (Math.abs(want - pt.hover) > 0.003 || pt.seal > 0) gateAnim = true;
      }
      if (gateCompact) {
        var f = gate.focus >= 0 ? gate.focus : gate.hover;
        var uT = gate.entering ? PORTALS[0].u : f >= 0 ? PORTALS[f].u : 0.5 + (RM ? 0 : 0.36 * Math.sin(now / 1000 * 0.11));
        gate.u += (uT - gate.u) * (RM ? 0.3 : 0.05);
      }
    }

    var curKey = keyOf(currentChapter);
    if (!RM) tickWendigo(dt);
    gvSync(p);
    var animated = !RM && (curKey === 'gate' || (gateVisible(p) && gvUsable()) || curKey === 'poseidon' || curKey === 'wendigo' ||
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
    tickCharge(now);
    tickSea();
    tickFx(now);
    tickWeb(now, p, dt);
    tickCursor();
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
   * TRIAL V — the Obol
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
    var wis = (s.sea === 'calm' ? 1 : 0) + (s.aegis === 'wisdom' ? 1 : 0) + (s.gaze === 'avert' ? 1 : 0) + (s.hound === 'honey' ? 1 : 0) + (s.obol ? 1 : 0);
    var none = !s.zeus && !s.sea && !s.aegis && !s.gaze && !s.obol && !s.hound;
    if (none) return { name: 'Unbound Wanderer', line: 'You called no storm, paid no toll, faced no god. The dead cannot hold what they never weighed — walk on, nameless and free.', grade: '#8a96a3', feature: 'hades' };
    if (might >= 3 && might > wis) return { name: 'Heir of the Thunderbolt', line: 'Storm, spear and stare — you met every god with force. Hades rises from his throne for you, and his brother’s lightning answers in the distance.', grade: '#a9c8ff', feature: 'zeus' };
    if (wis >= 3 && wis > might) return { name: 'Favoured of Athena', line: 'You stilled, you yielded, you paid what was owed. The grey-eyed goddess has been watching — even the unseen king nods to such a mind.', grade: '#c2d4f2', feature: 'athena' };
    if (s.hound === 'chains') return { name: 'Tamer of Tartarus', line: 'As Heracles before you, you dragged the hound to heel. Hades grants you the leash of the gate.', grade: '#7f9bb8', feature: 'cerberus' };
    if (s.gaze === 'meet') return { name: 'The Stone-Touched', line: 'You looked into the Gorgon’s eyes and walked away. Some of you is still stone — the part that will never again be afraid.', grade: '#cfc8b8', feature: 'medusa' };
    if (s.sea === 'storm') return { name: 'Child of the Deep', line: 'You raised the sea over the old temples. Poseidon remembers whoever made his waves taller.', grade: '#3fc4dd', feature: 'poseidon' };
    if (s.obol) return { name: "The Boatman's Kin", line: 'Your obol rang on the skiff’s planks. The ferryman remembers every coin — a seat on the black water is always yours.', grade: '#3fe0c5', feature: 'styx' };
    if (s.hound === 'defiant') return { name: 'Defier of the Gate', line: 'No bribe, no bond — only nerve. The hound remembers the soul who would not kneel.', grade: '#e05a2b', feature: 'cerberus' };
    if (s.hound === 'honey') return { name: 'Honeyed Shade', line: 'You lulled three heads to sleep and slipped through the gate like smoke. Cunning is also a kind of courage.', grade: '#f2a73b', feature: 'cerberus' };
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
    var v = verdict();
    setVerdictText(v);
    verdictEl.classList.remove('inscribe'); void verdictEl.offsetWidth; verdictEl.classList.add('inscribe');
    if (isCh(currentChapter, 'hades')) { flash('rgba(255,120,40,.45)'); audio.chime(1); }
  }
  function refreshVerdict() {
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
  function buildReel(v) {
    var score = {};
    EP_ORDER.forEach(function (k, i) { score[k] = -i * 0.1; });
    score[v.feature] += 10;
    if (state.hound) score[HOUND[state.hound].feature] += 3;
    if (state.zeus) score.zeus += 2;
    if (state.sea) score.poseidon += 2;
    if (state.aegis) score.athena += 2;
    if (state.gaze) score.medusa += 2;
    if (state.frost) score.wendigo += 1;
    if (state.obol) score.styx += 2;
    var order = EP_ORDER.slice().sort(function (a, b) { return score[b] - score[a]; });
    var html = order.map(function (k, i) {
      var e = EPISODES[k];
      return '<button type="button" role="listitem" class="ep' + (i === 0 ? ' ep--featured' : '') + '" data-ep="' + k + '" data-cursor="Play" style="--i:' + i + '" aria-label="Play ' + (e.preview ? 'episode preview' : 'episode') + ': ' + e.title + '">' +
        '<img src="' + e.poster + '" alt="" loading="lazy" decoding="async">' +
        (i === 0 ? '<span class="ep__tag">Chosen for you</span>' : '') +
        '<span class="ep__play">' + PLAY_SVG + '</span>' +
        '<span class="ep__meta"><span class="ep__myth">' + (e.preview ? 'Preview · ' : 'Episode · ') + e.who + '</span><span class="ep__title">' + e.title + '</span></span>' +
        '</button>';
    }).join('');
    html += '<a role="listitem" class="ep ep--more" href="https://www.tiktok.com/@ironsagamyths" target="_blank" rel="noopener" data-cursor="Follow" style="--i:' + order.length + '">' +
      '<img src="assets/desktop/scene-realm-gate.webp" alt="" loading="lazy" decoding="async">' +
      '<span class="ep__play">↗</span>' +
      '<span class="ep__meta"><span class="ep__myth">Norse · Egyptian · Japanese</span><span class="ep__title">New realms being forged — on TikTok</span></span></a>';
    reelTrack.innerHTML = html;
  }
  reelTrack.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ep]');
    if (b) openEpisode(b.getAttribute('data-ep'));
  });
  // hover preview: muted clip only fetched on demand (desktop)
  if (FINE_POINTER) {
    reelTrack.addEventListener('mouseover', function (e) {
      var b = e.target.closest('.ep[data-ep]');
      if (!b || b._pv) return;
      b._pv = true;
      var v = document.createElement('video');
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
      v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
      v.src = EPISODES[b.getAttribute('data-ep')].video;
      b.insertBefore(v, b.firstChild.nextSibling);
      b.addEventListener('mouseenter', function () { b.classList.add('is-previewing'); var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); });
      b.addEventListener('mouseleave', function () { b.classList.remove('is-previewing'); v.pause(); });
      b.classList.add('is-previewing');
      var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
    });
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
    lastFocus = document.activeElement;
    $('#modalTitle').textContent = e.title;
    $('#modalMyth').textContent = (e.preview ? 'Episode preview · ' : '') + e.myth;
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
  skipBtn.addEventListener('click', function () { navTo(CI.web); });
  $('#brandHome').addEventListener('click', function (e) { e.preventDefault(); goGate(); });
  $('#realmsBtn').addEventListener('click', goGate);
  $('#replay').addEventListener('click', function () { scrollToProgress(JUMPS[1]); });
  document.addEventListener('keydown', function (e) {
    if (!modal.hidden || !forge.hidden || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.target === trident) return;
    if (e.key === 'End') { e.preventDefault(); navTo(CI.web); return; }
    if (e.key === 'Home') { e.preventDefault(); goGate(); return; }
    // the gate cannot be scrolled past without choosing Greek
    if (gate.locked && /^(ArrowDown|ArrowUp|PageDown|PageUp| )$/.test(e.key) && !(e.key === ' ' && e.target.tagName === 'BUTTON')) {
      e.preventDefault(); nudgeGate();
    }
  });

  /* ------------------------------------------------------------------ *
   * Custom reticle cursor
   * ------------------------------------------------------------------ */
  var cursorEl = $('#cursor');
  var ring = $('.cursor__ring', cursorEl), dot = $('.cursor__dot', cursorEl), cLabel = $('#cursorLabel');
  var mx = -100, my = -100, rx = -100, ry = -100, cursorOn = FINE_POINTER && !RM;
  if (cursorOn) {
    document.documentElement.classList.add('has-cursor');
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX; my = e.clientY;
      cursorEl.classList.remove('is-hidden');
    }, { passive: true });
    document.addEventListener('mouseleave', function () { cursorEl.classList.add('is-hidden'); });
    document.addEventListener('mouseover', function (e) {
      var t = e.target.closest && e.target.closest('a, button, [role="slider"], video');
      var lab = e.target.closest && e.target.closest('[data-cursor]');
      var portal = e.target.closest && e.target.closest('.portal');
      cursorEl.classList.toggle('is-hover', !!t && !lab && !portal);
      cursorEl.classList.toggle('is-portal', !!portal);
      cursorEl.classList.toggle('is-label', !!lab && !drag);
      cLabel.textContent = portal ? (portal.getAttribute('data-realm') === 'greek' ? 'Enter' : 'Sealed') : lab ? lab.getAttribute('data-cursor') : '';
      if (portal) cursorEl.classList.add('is-label');
    });
  }
  function tickCursor() {
    if (!cursorOn) return;
    rx = lerp(rx, mx, 0.2); ry = lerp(ry, my, 0.2);
    var v = clamp(Math.abs(scrollVel) / 30, 0, 0.5);
    dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
    ring.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0) scale(' + (1 - v * 0.3).toFixed(3) + ',' + (1 + v).toFixed(3) + ')';
  }

  /* ------------------------------------------------------------------ *
   * Procedural audio (Web Audio, OFF by default)
   * ------------------------------------------------------------------ */
  var audio = (function () {
    var AC = window.AudioContext || window.webkitAudioContext;
    var ac = null, master = null, sfx = null, droneF = null, oscs = [], noiseBuf = null, crackleTimer = null, on = false, ducked = false;
    var chargeNode = null;
    var chapterIdx = 0;
    // per chapter drone roots (Hz) and crackle rates, by key
    var ROOT_BY = { gate: 49, zeus: 55, athena: 51.9, poseidon: 46.25, medusa: 43.65, wendigo: 38.9, styx: 46.25, cerberus: 41.2, hades: 36.7, web: 41.2 };
    var RATE_BY = { gate: 0.2, zeus: 0.15, athena: 0.3, poseidon: 0.08, medusa: 0.25, wendigo: 0.04, styx: 0.1, cerberus: 0.85, hades: 0.95, web: 0.35 };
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
        droneF.Q.setTargetAtTime(ci >= CI.cerberus ? 9 : 6, t, 1);
      },
      duck: function (d) { ducked = d; setMaster(); },
      unlockSfx: function () { if (ac && on && ac.state === 'suspended') ac.resume(); },
      coin: function () { tone(2350, 0.9, 'sine', 0.25); tone(3520, 0.6, 'sine', 0.12, 0.005); tone(1180, 0.4, 'triangle', 0.08, 0.12); },
      whoosh: function () { noise(1, 'bandpass', 300, 2400, 0.18, 2); },
      thunder: function () { noise(0.12, 'highpass', 3000, 5000, 0.35); noise(2.6, 'lowpass', 900, 60, 0.5, 0.6); tone(42, 1.8, 'sine', 0.3, 0.05); },
      sea: function (storm) { noise(storm ? 2.4 : 2, 'lowpass', storm ? 1600 : 700, storm ? 200 : 150, storm ? 0.35 : 0.16, 0.5); },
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
      if (position() > CI.zeus) {
        zeusReady = true;
      } else {
        var decoded = 0, liveKeys = Object.keys(decLive);
        for (var i = 0; i < liveKeys.length; i++) if (liveKeys[i].indexOf('f|zeus|') === 0) decoded++;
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

  // QA hook (read-only helpers for automated checks)
  window.__trials = {
    state: state, gate: gate, BOUNDS: BOUNDS, JUMPS: JUMPS, CI: CI, keys: CHAPTERS.map(function (c) { return c.key; }), look: wLook,
    progress: function () { return smoothP; }, frameT: function (ci, p) { return chapterFrame(ci, p === undefined ? smoothP : p); }, bounds: function () { return BOUNDS.slice(); }, wipe: WIPE, pullEnd: PULL_END, decodes: function () { return { n: decCount, live: Object.keys(decLive).length, booted: booted, ms: decMs }; }, chapter: function () { return currentChapter; },
    nav: navTo, enterGreek: enterGreek, goGate: goGate, nodes: WEB_NODES,
    drawn: function () { return drawnInfo; },
    gateVideo: function () { var v = gv.el; return { present: !!v, currentTime: v ? v.currentTime : 0, playbackRate: v ? v.playbackRate : 0, paused: v ? v.paused : true, readyState: v ? v.readyState : 0, videoWidth: v ? v.videoWidth : 0, duration: v ? v.duration : 0, usable: gvUsable(), fallback: !gvUsable(), failed: gv.failed, blocked: gv.blocked, prog: v ? gateProg(v.currentTime) : 0, zf: gate.xf ? gate.xf.zf : 1 }; },
    bitmaps: function () { return Object.keys(decLive).length; }, decMs: function () { return decMs; },
    jump: function (p, instant) { scrollToProgress(p, instant); if (instant) smoothP = p; }
  };
})();
