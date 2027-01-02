/* =========================================================================
   IRON SAGA MYTHS — the Norse realm's seven trials (classic script, loads after app.js, like japanese-trials.js).
   app.js owns the scroll, the scene canvas, the finale and the Grimoire hand-off; this file only adds the bespoke
   trial behaviour for the markup realm-dom.js generated from realms-data.js (R.norse.scenes), and plugs a per-trial
   colour grade / particle boost into the engine through ISM_ENGINE.hooks.
     I    Follow the Ravens   catch Huginn's and Muninn's whispers while their rings glow
     II   Win the Runes       hold through nine nights; a rune rises from the stones each night
     III  Strike the Serpent  time Mjölnir against the lightning meter
     IV   Endure the Venom    slide Sigyn's bowl under each drop (drag, tap a column, or arrow keys)
     V    Choose the Slain    send six fallen warriors to Fólkvangr or Valhalla, three each
     VI   Hold the Wolf       hold / release to keep Gleipnir's tension in the bright band
     VII  Face Hel            choose which half of her you address, or walk the mist
   Every trial is keyboard-operable, announces itself to screen readers, and works with reduced motion
   (timings relax, nothing flashes). Time-based trials only run while their own chapter is on screen.
   ========================================================================= */
(function () {
  'use strict';
  var E = window.ISM_ENGINE;
  if (!E || !E.realm || E.realm.id !== 'norse') return;

  var RM = E.RM, audio = E.audio;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var RING_LEN = 276.5;                       // circumference of the r=44 progress ring

  var done = {};                              // chapter key -> label once its trial is complete
  var GRADES = {                              // the scene's colour once its trial is done
    'norse-ravens': { c: '#79e8c0', a: .28, wash: '#a8ffe0', wa: .1 },
    'norse-odin': { c: '#a8c4d8', a: .3, wash: '#d0e4f2', wa: .1 },
    'norse-thor': { c: '#a8d4ee', a: .3, wash: '#d8efff', wa: .12 },
    'norse-loki': { c: '#e0963e', a: .32, wash: '#ffc070', wa: .1 },
    'norse-freyja': { c: '#f0b060', a: .3, wash: '#ffd090', wa: .1 },
    'norse-fenrir': { c: '#b8c4cc', a: .3, wash: '#dfe8ee', wa: .1 },
    'norse-hel': { c: '#6e8ea8', a: .4, wash: '#9fc0d8', wa: .08 }
  };
  // Every scene carries a faint cold wash before its trial is done. Odin (the hood) and Hel (the dark hall) need the most lift.
  var MIST = { 'norse-ravens': ['#b8ffe6', .06], 'norse-odin': ['#cfe2f0', .1], 'norse-thor': ['#d0e8ff', .08], 'norse-loki': ['#ffc98a', .07],
    'norse-freyja': ['#ffd9a8', .07], 'norse-fenrir': ['#dfe9f0', .07], 'norse-hel': ['#9cbcd4', .1] };
  E.hooks.grade = function (key, base) {
    if (done[key] && GRADES[key]) return GRADES[key];
    var m = MIST[key];
    return m ? { c: base.c, a: base.a, wash: m[0], wa: m[1] } : null;
  };
  E.hooks.mix = function (key, m) {
    if (!done[key]) return null;
    var o = {}; for (var k in m) o[k] = m[k];
    o.mote = Math.min(0.6, (m.mote || 0) * 1.5 + 0.06);
    return o;
  };

  /* ---------------------------------------------------------------- shared helpers */
  function trialEl(id) { return document.getElementById(id); }
  function $id(id) { return document.getElementById(id); }
  function say(id, text) {
    var el = $id(id); if (!el) return;
    el.textContent = text;
    el.classList.remove('is-new'); void el.offsetWidth; el.classList.add('is-new');
  }
  function hint(id, text) { var el = $id(id); if (el) el.textContent = text; }
  function txt(id, v) { var el = $id(id); if (el) el.textContent = String(v); }
  function ring(btn, f) {
    var fill = btn && $('.no-ring__fill', btn);
    if (fill) fill.style.strokeDashoffset = String(RING_LEN * (1 - clamp(f, 0, 1)));
    if (btn) btn.style.setProperty('--p', clamp(f, 0, 1).toFixed(3));
  }
  function pips(box, n) {
    if (!box) return;
    $$('i', box).forEach(function (p, i) { p.classList.toggle('is-on', i < n); });
  }
  function pipsIn(trialId, n) { var t = trialEl(trialId); var b = t && $('.no-pips', t); if (b) pips(b, n); }
  function active(key) { return E.chapterAt(E.progress()) === E.CI[key]; }
  function finish(key, trialId, label, trackColor, flashCol, burstCol, burstN) {
    done[key] = label;
    var t = trialEl(trialId); if (t) t.classList.add('is-done');
    E.state[key] = label;
    E.setTrack(key, label, trackColor);
    E.flash(flashCol);
    if (burstCol) E.burst(burstCol, burstN || 36);
    audio.chime(0);
    E.regrade();
    E.render();
  }
  // press-and-hold engine: f runs 0..1 while held (duration ms), drains when released
  function holdable(btn, dur, onTick, onDone, drain) {
    var held = false, f = 0, raf = 0, last = 0, finished = false;
    function frame(now) {
      var dt = Math.min(64, now - last); last = now;
      if (held) f = Math.min(1, f + dt / dur); else f = Math.max(0, f - dt / (dur * (drain || 0.7)));
      onTick(f, held);
      if (f >= 1 && !finished) { finished = true; held = false; btn.classList.remove('is-holding'); onDone(); }
      if (!finished && (held || f > 0)) raf = requestAnimationFrame(frame); else raf = 0;
    }
    function start() {
      if (finished || held) return;
      held = true; last = performance.now();
      btn.classList.add('is-holding');
      if (!raf) raf = requestAnimationFrame(frame);
    }
    function stop() {
      if (!held) return;
      held = false; btn.classList.remove('is-holding');
      last = performance.now();
      if (!raf && !finished) raf = requestAnimationFrame(frame);
    }
    btn.addEventListener('pointerdown', function (e) { if (e.button > 0) return; try { btn.setPointerCapture(e.pointerId); } catch (x) {} start(); });
    btn.addEventListener('pointerup', stop);
    btn.addEventListener('pointercancel', stop);
    btn.addEventListener('lostpointercapture', stop);
    btn.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); } });
    btn.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); stop(); } });
    btn.addEventListener('blur', stop);
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    btn.addEventListener('click', function (e) { e.preventDefault(); });      // the hold is the interaction
    return {
      value: function () { return f; }, isHeld: function () { return held; }, isDone: function () { return finished; },
      lock: function () { finished = true; held = false; btn.classList.remove('is-holding'); }
    };
  }

  /* ---------------------------------------------------------------- I · Follow the Ravens */
  (function () {
    var bh = $id('noHuginBtn'), bm = $id('noMuninBtn'); if (!bh || !bm) return;
    var WHISPERS = [
      ['Huginn', 'Huginn, Thought: “In the east, the frost giants are counting winters.”'],
      ['Muninn', 'Muninn, Memory: “The first man and woman were an ash and an elm, and Odin breathed into them.”'],
      ['Huginn', 'Huginn, Thought: “A serpent turns in the deep sea, and it has not finished growing.”'],
      ['Muninn', 'Muninn, Memory: “You gave an eye for one drink at Mímir’s well, All-Father.”'],
      ['Huginn', 'Huginn, Thought: “The wolf is restless. The ribbon holds, for now.”'],
      ['Muninn', 'Muninn, Memory: “Baldr laughed once in these halls. I keep that one closest.”']
    ];
    var TOTAL = WHISPERS.length, WINDOW = RM ? 9000 : 4800, GAP = RM ? 900 : 1100;
    var caught = 0, cur = null, t0 = 0, gapUntil = performance.now() + 900, raf = 0, finished = false;
    function btnFor(name) { return name === 'Huginn' ? bh : bm; }
    function setGlow(b, on) { b.classList.toggle('is-thought', on); }
    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (finished) return;
      if (!active('norse-ravens')) return;
      if (!cur) {
        if (now < gapUntil) return;
        cur = WHISPERS[caught]; t0 = now;
        var b = btnFor(cur[0]); setGlow(b, true); ring(b, 1);
        hint('noRavenHint', cur[0] + ' has a whisper. Catch it before it flies off');
        return;
      }
      var left = 1 - (now - t0) / WINDOW, b2 = btnFor(cur[0]);
      ring(b2, Math.max(0, left));
      if (left <= 0) {                         // it flew off: it comes round again
        setGlow(b2, false); ring(b2, 0); cur = null; gapUntil = now + GAP;
        hint('noRavenHint', 'The whisper is gone. Wait for the next one');
        say('noRavenIns', 'The raven wheels away with its secret. It will be back.');
      }
    }
    function tryCatch(b) {
      if (finished) return;
      if (!cur || btnFor(cur[0]) !== b) {
        b.classList.remove('is-miss'); void b.offsetWidth; b.classList.add('is-miss');
        hint('noRavenHint', cur ? 'That raven is quiet. Try the glowing one' : 'Not yet. Wait for a raven to glow');
        return;
      }
      setGlow(b, false); ring(b, 0);
      caught++; txt('noThoughts', caught); pipsIn('trialNoRavens', caught);
      say('noRavenIns', cur[1]);
      audio.choice(0.9 + caught * 0.07); E.burst('aurora', 8 + caught * 2);
      cur = null; gapUntil = performance.now() + GAP;
      if (caught >= TOTAL) {
        finished = true; hint('noRavenHint', 'Six whispers caught. Odin knows all');
        bh.setAttribute('aria-disabled', 'true'); bm.setAttribute('aria-disabled', 'true');
        finish('norse-ravens', 'trialNoRavens', 'Six whispers', '#6ef0b4', 'rgba(110,240,180,.45)', 'aurora', 46);
      } else hint('noRavenHint', 'Caught. Wait for the next whisper');
    }
    [bh, bm].forEach(function (b) { b.addEventListener('click', function () { tryCatch(b); }); });
    ring(bh, 0); ring(bm, 0);
    raf = requestAnimationFrame(frame);
  })();

  /* ---------------------------------------------------------------- II · Win the Runes */
  (function () {
    var btn = $id('noOdinBtn'); if (!btn) return;
    var runes = $$('#noRunes span'), shown = 0;
    var NIGHTS = [
      'Night one. Cold iron in the side. The wind does not rest.',
      'Night two. No bread, no horn of mead, only the tree.',
      'Night three. The branches creak like a ship at anchor.',
      'Night four. Below, the stones begin to glow.',
      'Night five. Lines are scratched into the air, and stay there.',
      'Night six. He looks down, and the runes look back.',
      'Night seven. Hunger is a kind of clarity.',
      'Night eight. The wind has begun to speak in order.',
      'Night nine. He lunges down and takes them up, screaming.'
    ];
    ring(btn, 0);
    var H = holdable(btn, RM ? 4200 : 7600, function (f) {
      ring(btn, f);
      var n = Math.min(9, Math.floor(f * 9 + 0.0001));
      if (n > shown) {
        for (var i = shown; i < n; i++) if (runes[i]) runes[i].classList.add('is-on');
        shown = n; txt('noNight', n); say('noOdinIns', NIGHTS[n - 1]);
        audio.choice(0.7 + n * 0.05); if (n < 9) E.burst('frost', 5);
        hint('noOdinHint', n < 9 ? 'Keep holding: the runes are rising' : 'The runes are his');
      } else if (n < shown) {                        // letting go: the newest runes sink back
        for (var j = shown - 1; j >= n; j--) if (runes[j]) runes[j].classList.remove('is-on');
        shown = n; txt('noNight', n);
        if (n < 9) hint('noOdinHint', 'Press and hold to hang through the nights');
      }
    }, function () {
      btn.setAttribute('aria-disabled', 'true');
      runes.forEach(function (r) { r.classList.add('is-on'); });
      txt('noNight', 9); shown = 9;
      say('noOdinIns', 'Nine nights. He seizes the runes and falls from the tree, and wisdom begins to grow in him.');
      hint('noOdinHint', 'The runes are won');
      finish('norse-odin', 'trialNoOdin', 'Nine nights', '#a8c4d8', 'rgba(170,200,230,.45)', 'frost', 52);
    }, 1.4);
  })();

  /* ---------------------------------------------------------------- III · Strike the Serpent */
  (function () {
    var btn = $id('noStrikeBtn'), mark = $id('noMeterMark'), meter = $id('noMeter'); if (!btn || !mark) return;
    var PERIOD = RM ? 4200 : 2300, ZONE = RM ? 0.76 : 0.86, blows = 0, finished = false, t0 = performance.now(), raf = 0;
    var LINES = [
      'Mjölnir rings on scale. The serpent’s great head jerks up from the boat.',
      'A second blow. Lightning runs down the hammer, and the sea boils white.',
      'The third blow. Jörmungandr sinks, for now, and the world is still.'
    ];
    function level(now) { return (1 - Math.cos((now - t0) / PERIOD * Math.PI * 2)) / 2; }
    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (finished) return;
      var v = level(now);
      mark.style.left = (v * 100).toFixed(1) + '%';
      meter.classList.toggle('is-peak', v >= ZONE);
    }
    function strike() {
      if (finished) return;
      var v = level(performance.now());
      if (v >= ZONE) {
        blows++; txt('noBlows', blows); pipsIn('trialNoThor', blows);
        say('noThorIns', LINES[blows - 1]);
        audio.thunder(); E.shake();
        if (!RM) { var s = E.size(); E.bolt(s.w * (0.5 + Math.random() * 0.15), -10, s.w * (0.45 + Math.random() * 0.2), s.h * 0.55, 0.9); }
        E.burst('storm', 16);
        btn.classList.remove('is-hit'); void btn.offsetWidth; btn.classList.add('is-hit');
        if (blows >= 3) {
          finished = true; btn.setAttribute('aria-disabled', 'true'); meter.classList.remove('is-peak');
          hint('noThorHint', 'The serpent is beaten back');
          finish('norse-thor', 'trialNoThor', 'Three blows', '#b9d7e8', 'rgba(190,225,255,.55)', 'storm', 60);
        } else hint('noThorHint', 'A clean blow. Wait for the lightning to peak again');
      } else {
        hint('noThorHint', v < 0.5 ? 'Too early: the hammer glances off. Wait for the gold' : 'Too soon or too late. Wait for the gold');
        say('noThorIns', 'The blow slides off the scales. The serpent hisses.');
        btn.classList.remove('is-miss'); void btn.offsetWidth; btn.classList.add('is-miss');
      }
    }
    btn.addEventListener('click', strike);
    ring(btn, 0);
    raf = requestAnimationFrame(frame);
  })();

  /* ---------------------------------------------------------------- IV · Endure the Venom */
  (function () {
    var lane = $id('noLane'), bowl = $id('noBowl'), drop = $id('noDrop'); if (!lane || !bowl || !drop) return;
    var COLS = [0.1, 0.3, 0.5, 0.7, 0.9], col = 2, caught = 0, spilt = 0, finished = false;
    var FALL = RM ? 2600 : 1700, GAP = RM ? 1200 : 700;
    var cur = null, gapUntil = performance.now() + 1200;
    var LINES = [
      'One drop caught. Loki lies still, but the bonds are tight.',
      'Two. Sigyn’s hands are steady, though her face is not.',
      'Three. The fang gathers another.',
      'Four. The torch gutters. The cave is very cold.',
      'Five. One more, and the serpent’s venom runs dry for a while.',
      'Six. The bowl is emptied into the dark, and Loki breathes.'
    ];
    function paintBowl() {
      bowl.style.left = (COLS[col] * 100) + '%';
      bowl.setAttribute('aria-valuenow', String(col + 1));
      bowl.setAttribute('aria-valuetext', ['Far left', 'Left', 'Centre', 'Right', 'Far right'][col]);
    }
    function set(c) { c = clamp(c, 0, 4); if (c === col) return; col = c; paintBowl(); }
    function colFromX(x) { var r = lane.getBoundingClientRect(), u = (x - r.left) / Math.max(1, r.width), b = 0, d = 9; COLS.forEach(function (c, i) { if (Math.abs(c - u) < d) { d = Math.abs(c - u); b = i; } }); return b; }
    var dragging = false;
    lane.addEventListener('pointerdown', function (e) {
      if (e.button > 0 || finished) return;
      dragging = true; try { lane.setPointerCapture(e.pointerId); } catch (x) {} set(colFromX(e.clientX)); e.preventDefault();
    });
    lane.addEventListener('pointermove', function (e) { if (dragging) set(colFromX(e.clientX)); });
    function up() { dragging = false; }
    lane.addEventListener('pointerup', up); lane.addEventListener('pointercancel', up); lane.addEventListener('lostpointercapture', up);
    bowl.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'ArrowLeft' || k === 'ArrowDown') { e.preventDefault(); set(col - 1); }
      else if (k === 'ArrowRight' || k === 'ArrowUp') { e.preventDefault(); set(col + 1); }
      else if (k === 'Home') { e.preventDefault(); set(0); } else if (k === 'End') { e.preventDefault(); set(4); }
    });
    function frame(now) {
      requestAnimationFrame(frame);
      if (finished || !active('norse-loki')) { if (cur && !finished) { drop.style.opacity = '0'; } return; }
      if (!cur) {
        if (now < gapUntil) return;
        var c; do { c = Math.floor(Math.random() * 5); } while (cur && c === cur.c);
        cur = { c: c, t0: now }; drop.style.left = (COLS[c] * 100) + '%'; drop.style.opacity = '1';
        return;
      }
      var u = (now - cur.t0) / FALL;
      drop.style.top = (clamp(u, 0, 1) * 78).toFixed(1) + '%';
      lane.style.setProperty('--fall', clamp(u, 0, 1).toFixed(3));
      if (u >= 1) {
        drop.style.opacity = '0';
        if (cur.c === col) {
          caught++; txt('noCaught', caught); pipsIn('trialNoLoki', caught);
          say('noLokiIns', LINES[caught - 1]); audio.choice(0.8 + caught * 0.06); E.burst('amber', 8);
          bowl.classList.remove('is-catch'); void bowl.offsetWidth; bowl.classList.add('is-catch');
          if (caught >= 6) {
            finished = true; bowl.setAttribute('aria-disabled', 'true');
            hint('noLokiHint', 'The venom is spent');
            finish('norse-loki', 'trialNoLoki', spilt ? 'Six caught' : 'Six, none spilt', '#e08a3c', 'rgba(230,140,60,.5)', 'amber', 54);
          }
        } else {
          spilt++; txt('noSpilt', spilt);
          say('noLokiIns', 'The drop lands on Loki. He screams, the bonds strain, and the cave shakes.');
          audio.stone(); E.shake(); E.burst('ember', 6);
        }
        cur = null; gapUntil = now + GAP; drop.style.top = '0%';
      }
    }
    paintBowl();
    requestAnimationFrame(frame);
  })();

  /* ---------------------------------------------------------------- V · Choose the Slain */
  (function () {
    var bf = $id('noFolk'), bv = $id('noVal'); if (!bf || !bv) return;
    var SLAIN = [
      ['Hrólf the Shieldbearer', 'Fell holding the line so the others could withdraw.'],
      ['Sigrún of the Dawn Watch', 'Rode out alone against a raiding party and took three with her.'],
      ['Eirik Oath-keeper', 'Kept his promise to a dead friend, and the promise killed him.'],
      ['Gunnhild the Healer', 'Stayed to tend the wounded when the fire reached the hall.'],
      ['Ulf Ironhand', 'Died laughing with a spear in his chest and his axe still swinging.'],
      ['Astrid the Spearmaiden', 'Led the last charge on the ridge and did not look back.']
    ];
    var i = 0, nf = 0, nv = 0, finished = false;
    function show() {
      if (i >= SLAIN.length) return;
      txt('noSlainName', SLAIN[i][0]); txt('noSlainDesc', SLAIN[i][1]);
    }
    function choose(hall) {
      if (finished) return;
      if (hall === 'f') { if (nf >= 3) return; nf++; txt('noFolkN', nf + ' / 3 · Freyja'); }
      else { if (nv >= 3) return; nv++; txt('noValN', nv + ' / 3 · Odin'); }
      i++; audio.choice(hall === 'f' ? 1.2 : 0.85); E.burst(hall === 'f' ? 'amber' : 'frost', 10);
      if (nf >= 3) bf.setAttribute('aria-disabled', 'true'); if (nv >= 3) bv.setAttribute('aria-disabled', 'true');
      if (hall === 'f') say('noFreyjaIns', 'Freyja lifts the fallen onto her saddle. Fólkvangr’s fields open to receive them.');
      else say('noFreyjaIns', 'A valkyrie bears the fallen up to Odin’s Valhalla, where the feast never ends.');
      if (i >= SLAIN.length) {
        finished = true; txt('noSlainName', 'All chosen'); txt('noSlainDesc', 'Half to Freyja, half to Odin. The field is quiet.');
        hint('noFreyjaHint', 'The slain are chosen');
        bf.setAttribute('aria-disabled', 'true'); bv.setAttribute('aria-disabled', 'true');
        finish('norse-freyja', 'trialNoFreyja', 'Half each', '#f0b060', 'rgba(240,176,96,.45)', 'amber', 50);
      } else { show(); hint('noFreyjaHint', (3 - nf) + ' more for Freyja, ' + (3 - nv) + ' for Odin'); }
    }
    bf.addEventListener('click', function () { choose('f'); });
    bv.addEventListener('click', function () { choose('v'); });
    show();
  })();

  /* ---------------------------------------------------------------- VI · Hold the Wolf */
  (function () {
    var btn = $id('noFenBtn'), mark = $id('noTensionMark'), gauge = $id('noTension'); if (!btn || !mark) return;
    var LO = 0.42, HI = 0.78, SNAP = 0.97;
    var tension = 0.3, bind = 0, held = false, finished = false, last = 0, raf = 0, said = -1, cool = 0;
    var UP = RM ? 0.00042 : 0.00072, DOWN = RM ? 0.0004 : 0.00064, FILL = RM ? 3400 : 4600;
    var LINES = [
      'Gleipnir draws thin between the wolf’s haunches. Fenrir tests it, gently.',
      'The ribbon sings. The harder he strains, the tighter it grows.',
      'Fenrir’s eyes burn. He has seen this trick before.',
      'Almost bound. Týr’s hand is already in the wolf’s mouth.'
    ];
    function paint() {
      mark.style.left = (clamp(tension, 0, 1) * 100).toFixed(1) + '%';
      gauge.classList.toggle('is-good', tension >= LO && tension <= HI);
      gauge.classList.toggle('is-danger', tension > HI);
      txt('noBound', Math.round(bind * 100));
      ring(btn, bind);
    }
    function frame(now) {
      raf = requestAnimationFrame(frame);
      var dt = Math.min(64, now - last); last = now;
      if (finished || !active('norse-fenrir')) return;
      if (cool > 0) { cool -= dt; held = false; btn.classList.remove('is-holding'); }
      tension += (held ? UP : -DOWN) * dt; tension = clamp(tension, 0, 1);
      if (tension >= SNAP) {                           // too hard: the ribbon frays, and some of the binding is lost
        bind = Math.max(0, bind - 0.3); tension = 0.4; cool = 500;
        gauge.classList.add('is-snap'); setTimeout(function () { gauge.classList.remove('is-snap'); }, 420);
        hint('noFenHint', 'Too hard: Gleipnir frays! Ease off, then pull again');
        say('noFenIns', 'The ribbon creaks and a strand parts. Fenrir lunges, and some of your hold is lost.');
        audio.chains(); E.shake();
      } else if (tension >= LO && tension <= HI) {
        bind = Math.min(1, bind + dt / FILL);
        if (held || tension > LO + 0.04) hint('noFenHint', 'Good: hold it there');
      } else {
        bind = Math.max(0, bind - dt / (FILL * 2.4));
        if (tension < LO && bind > 0) hint('noFenHint', 'Slack: pull, or he slips free');
        else if (tension > HI) hint('noFenHint', 'Careful: ease off before it snaps');
      }
      var li = bind > 0.85 ? 3 : bind > 0.55 ? 2 : bind > 0.25 ? 1 : bind > 0.02 ? 0 : -1;
      if (li > said) { said = li; say('noFenIns', LINES[li]); audio.chains(); }
      else if (li < said) said = li;
      paint();
      if (bind >= 1) {
        finished = true; held = false; btn.classList.remove('is-holding'); btn.setAttribute('aria-disabled', 'true');
        hint('noFenHint', 'Gleipnir holds'); say('noFenIns', 'The ribbon goes taut and the wolf is bound to the rock. Týr’s hand is the price.');
        audio.stone();
        finish('norse-fenrir', 'trialNoFenrir', 'Bound', '#b8c4cc', 'rgba(200,215,225,.45)', 'frost', 54);
      }
    }
    function start() { if (!finished && !cool) { held = true; btn.classList.add('is-holding'); } }
    function stop() { held = false; btn.classList.remove('is-holding'); }
    btn.addEventListener('pointerdown', function (e) { if (e.button > 0) return; try { btn.setPointerCapture(e.pointerId); } catch (x) {} start(); });
    btn.addEventListener('pointerup', stop); btn.addEventListener('pointercancel', stop); btn.addEventListener('lostpointercapture', stop);
    btn.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); } });
    btn.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); stop(); } });
    btn.addEventListener('blur', stop);
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    btn.addEventListener('click', function (e) { e.preventDefault(); });
    paint(); last = performance.now(); raf = requestAnimationFrame(frame);
  })();

  /* ---------------------------------------------------------------- VII · Face Hel */
  (function () {
    var box = $('#trialNoHel'); if (!box) return;
    var btns = $$('.no-choice', box), chosen = false;
    var OUT = {
      living: { lab: 'The living half', col: '#c9c2b8', flash: 'rgba(230,220,205,.4)', burst: 'pale', track: '#c9c2b8',
        ins: 'You speak to the warm half of her face. “Baldr may leave,” Hel says, “if all things, living and dead, weep for him.” One giantess refuses.' },
      dead: { lab: 'The dead half', col: '#6e8ea8', flash: 'rgba(110,150,190,.45)', burst: 'spirit', track: '#6e8ea8',
        ins: 'You speak to the blue-black half. It does not blink. “Everyone who comes here stays,” it says. “That is the whole of my law.”' },
      mist: { lab: 'Through the mist', col: '#9fc0d8', flash: 'rgba(160,195,220,.4)', burst: 'frost', track: '#9fc0d8',
        ins: 'You keep to the mist and face all of her at once. Hel tilts her head, half smiling. “Few look at both. Go, and come back when it is time.”' }
    };
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        if (chosen) return;
        var k = b.getAttribute('data-hel'), o = OUT[k]; if (!o) return;
        chosen = true;
        btns.forEach(function (x) { x.classList.toggle('is-picked', x === b); x.setAttribute('aria-disabled', 'true'); if (x !== b) x.classList.add('is-dim'); });
        say('noHelIns', o.ins); hint('noHelHint', 'You stood before Hel');
        audio.choice(k === 'dead' ? 0.6 : k === 'living' ? 0.9 : 0.75);
        GRADES['norse-hel'] = { c: o.col, a: .4, wash: o.col, wa: .08 };
        finish('norse-hel', 'trialNoHel', o.lab, o.track, o.flash, o.burst, 44);
      });
    });
  })();
})();
