/* =========================================================================
   IRON SAGA MYTHS — the Japanese realm's eight trials (classic script, loads after app.js).
   app.js owns the scroll, the scene canvas, the finale and the Grimoire hand-off; this file only adds the
   bespoke trial behaviour for the markup realm-dom.js generated from realms-data.js, and plugs a per-trial
   colour grade / particle boost into the engine through ISM_ENGINE.hooks.
   Every trial is keyboard-operable, announces itself to screen readers, and works with reduced motion.
   ========================================================================= */
(function () {
  'use strict';
  var E = window.ISM_ENGINE;
  if (!E || !E.realm || E.realm.id !== 'japanese') return;

  var RM = E.RM, audio = E.audio;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var RING_LEN = 276.5;                       // circumference of the r=44 progress ring

  var done = {};                              // chapter key -> label once its trial is complete
  var GRADES = {                              // the scene's colour once its trial is done
    'jp-torii': { c: '#f3cf7e', a: .3, wash: '#fff0c0', wa: .12 },
    'jp-izanagi': { c: '#a9d4e6', a: .3, wash: '#cfeaf5', wa: .12 },
    'jp-amaterasu': { c: '#ffd36b', a: .36, wash: '#ffe9a8', wa: .16 },
    'jp-susanoo': { c: '#e0b070', a: .3, wash: '#f0c890', wa: .1 },
    'jp-raijin': { c: '#fff0b8', a: .28, wash: '#fff6d0', wa: .14 },
    'jp-tsukuyomi': { c: '#8fa4ee', a: .34, wash: '#b8c8ff', wa: .14 },
    'jp-kitsune': { c: '#ffb074', a: .32, wash: '#ffc890', wa: .14 },
    'jp-yomi': { c: '#5a1a1e', a: .46, wash: '#b8321f', wa: .1 }
  };
  // scenes 1-7 carry a faint gold mist wash even before their trial is done (storm peak needs the most lift)
  var MIST = { 'jp-torii': ['#ffe9b0', .1], 'jp-izanagi': ['#e6f2f8', .1], 'jp-susanoo': ['#ffd9a0', .1], 'jp-raijin': ['#ffe2a0', .26],
    'jp-tsukuyomi': ['#b8c8ff', .08], 'jp-kitsune': ['#ffd2a8', .1] };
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
  function say(id, text) {
    var el = document.getElementById(id); if (!el) return;
    el.textContent = text;
    el.classList.remove('is-new'); void el.offsetWidth; el.classList.add('is-new');
  }
  function hint(id, text) { var el = document.getElementById(id); if (el) el.textContent = text; }
  function ring(btn, f) {
    var fill = btn && $('.jp-ring__fill', btn);
    if (fill) fill.style.strokeDashoffset = String(RING_LEN * (1 - clamp(f, 0, 1)));
    if (btn) btn.style.setProperty('--p', clamp(f, 0, 1).toFixed(3));
  }
  function pips(id, n) {
    var box = document.getElementById(id); if (!box) return;
    $$('i', box).forEach(function (p, i) { p.classList.toggle('is-on', i < n); });
  }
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
  function holdable(btn, dur, onTick, onDone, onClickShort) {
    var held = false, f = 0, raf = 0, last = 0, t0 = 0, finished = false;
    function frame(now) {
      var dt = Math.min(64, now - last); last = now;
      if (held) f = Math.min(1, f + dt / dur); else f = Math.max(0, f - dt / (dur * 0.7));
      onTick(f, held);
      if (f >= 1 && !finished) { finished = true; held = false; onDone(); }
      if (!finished && (held || f > 0)) raf = requestAnimationFrame(frame); else raf = 0;
    }
    function start() {
      if (finished) return;
      held = true; t0 = performance.now(); last = t0;
      btn.classList.add('is-holding');
      if (!raf) raf = requestAnimationFrame(frame);
    }
    function stop() {
      if (!held) return;
      held = false; btn.classList.remove('is-holding');
      if (onClickShort && performance.now() - t0 < 260 && !finished) onClickShort();
      last = performance.now();
      if (!raf && !finished) raf = requestAnimationFrame(frame);
    }
    btn.addEventListener('pointerdown', function (e) { if (e.button > 0) return; try { btn.setPointerCapture(e.pointerId); } catch (x) {} start(); });
    btn.addEventListener('pointerup', stop);
    btn.addEventListener('pointercancel', stop);
    btn.addEventListener('lostpointercapture', stop);
    btn.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); } });
    btn.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); stop(); } });
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    btn.addEventListener('click', function (e) { e.preventDefault(); });      // the hold is the interaction
    return {
      reset: function () { f = 0; finished = false; held = false; onTick(0, false); },
      bump: function (v) { if (finished) return; f = Math.min(1, f + v); last = performance.now(); if (!raf) raf = requestAnimationFrame(frame); },
      lock: function () { finished = true; held = false; btn.classList.remove('is-holding'); },
      value: function () { return f; }, isDone: function () { return finished; }
    };
  }
  // a vertical/horizontal drag slider over an element; returns set(v) with v in 0..100
  function dragSlider(el, axis, onChange, step) {
    var v = +el.getAttribute('aria-valuenow') || 0, dragging = false;
    function set(nv, silent) {
      nv = clamp(nv, 0, 100); if (nv === v && !silent) return;
      v = nv; el.setAttribute('aria-valuenow', String(Math.round(v)));
      onChange(v, dragging);
    }
    function fromEvent(e) {
      var r = el.getBoundingClientRect();
      return axis === 'y' ? (e.clientY - r.top) / r.height * 100 : (e.clientX - r.left) / r.width * 100;
    }
    el.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      dragging = true; el.classList.add('is-dragging'); try { el.setPointerCapture(e.pointerId); } catch (x) {}
      set(fromEvent(e)); e.preventDefault();
    });
    el.addEventListener('pointermove', function (e) { if (dragging) set(fromEvent(e)); });
    function up() { if (!dragging) return; dragging = false; el.classList.remove('is-dragging'); onChange(v, false, true); }
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
    el.addEventListener('keydown', function (e) {
      var st = step || 8, k = e.key, nv = null;
      if (k === 'ArrowUp' || k === 'ArrowRight' || k === 'PageUp') nv = v + (axis === 'y' && k !== 'ArrowRight' ? -st : st);
      else if (k === 'ArrowDown' || k === 'ArrowLeft' || k === 'PageDown') nv = v + (axis === 'y' && k !== 'ArrowLeft' ? st : -st);
      else if (k === 'Home') nv = 0; else if (k === 'End') nv = 100;
      if (nv === null) return;
      e.preventDefault(); set(nv); onChange(v, false, true);
    });
    return { set: set, get: function () { return v; } };
  }

  /* ---------------------------------------------------------------- I · Pass the Torii: purify, ring, bow */
  (function () {
    var btn = $('#jpToriiBtn'); if (!btn) return;
    var STEPS = [
      { step: 'purify', hint: 'Purify your hands at the temizuya', ins: 'Cold water runs over your fingers and the mist draws back a little.', sr: 'Hands purified. Next: ring the shrine bell.' },
      { step: 'ring', hint: 'Ring the suzu bell', ins: 'The suzu rings. Something unseen turns to listen.', sr: 'Bell rung. Next: bow.' },
      { step: 'bow', hint: 'Bow to pass beneath the torii', ins: 'You bow. The vermilion gate opens, and the road beyond is yours.', sr: 'Bowed. The torii is passed.' }
    ];
    var n = 0, lis = $$('.jp-steps li', trialEl('trialJpTorii'));
    ring(btn, 0);
    btn.addEventListener('click', function () {
      if (n >= STEPS.length) return;
      var s = STEPS[n];
      var li = lis[n]; if (li) li.classList.add('is-on');
      n++;
      ring(btn, n / 3);
      say('jpToriiIns', s.ins);
      hint('jpToriiHint', n < 3 ? STEPS[n].hint : 'The torii is passed');
      if (n === 1) audio.choice(1.3);
      else if (n === 2) { audio.coin(); E.burst('kami', 14); }
      else audio.choice(0.9);
      if (n === 3) { btn.setAttribute('aria-disabled', 'true'); finish('jp-torii', 'trialJpTorii', 'Passed', '#f3cf7e', 'rgba(255,236,170,.5)', 'kami', 40); }
    });
  })();

  /* ---------------------------------------------------------------- II · Stir the Primordial Sea: Amenonuhoko */
  (function () {
    var el = $('#jpSpear'); if (!el) return;
    var fill = $('#jpSpearFill'), thumb = $('#jpSpearThumb');
    var ISLANDS = [
      'Awaji rises from the drops that fall from the spear.',
      'Iyo-no-futana, the island of Shikoku, clots out of the brine.',
      'Oki answers: a twin island, born from the same cold drip.',
      'Tsukushi, the land of Kyushu, gathers out of the foam.',
      'Iki settles beside it, small and stubborn.',
      'Tsushima lifts out of the grey water.',
      'Sado rises, far out in the northern sea.',
      'Ōyamato-toyo-akitsushima, Honshu, the greatest of the eight, closes the count.'
    ];
    var count = 0, dipped = false;
    function paint(v) {
      var pct = v.toFixed(1);
      if (fill) fill.style.height = pct + '%';
      if (thumb) thumb.style.top = pct + '%';
      el.setAttribute('aria-valuetext', v > 80 ? 'Dipped in the sea' : v < 25 ? 'Raised' : 'Lowering');
      el.classList.toggle('is-dipped', v > 80);
    }
    paint(0);
    var s = dragSlider(el, 'y', function (v) {
      paint(v);
      if (count >= 8) return;
      if (v > 82 && !dipped) { dipped = true; audio.sea(false); hint('jpSpearHint', 'Now lift the spear and let the brine fall'); }
      else if (v < 22 && dipped) {
        dipped = false; count++;
        var c = document.getElementById('jpIslands'); if (c) c.textContent = String(count);
        pips('jpIslandPips', count);
        say('jpSpearIns', ISLANDS[count - 1]);
        audio.choice(0.8 + count * 0.06);
        E.burst('kami', 8);
        hint('jpSpearHint', count < 8 ? 'Dip the spear again (' + (8 - count) + ' to go)' : 'The eight great islands are made');
        if (count === 8) finish('jp-izanagi', 'trialJpSpear', 'Eight islands', '#a9d4e6', 'rgba(190,225,245,.5)', 'pale', 40);
      }
    }, 10);
    window.__jpSpear = s;
  })();

  /* ---------------------------------------------------------------- III · Raise Yata no Kagami: press and hold */
  (function () {
    var btn = $('#jpMirrorBtn'); if (!btn) return;
    var stage = 0;
    var LINES = [
      'Ame-no-Uzume dances on an upturned tub. The gods roar with laughter.',
      'Behind the rock, Amaterasu wonders what could be so funny.',
      'The mirror rises. She sees a radiant figure she does not know.'
    ];
    ring(btn, 0);
    var hm = holdable(btn, RM ? 400 : 2200, function (f) {
      ring(btn, f);
      var st = f > 0.66 ? 2 : f > 0.33 ? 1 : f > 0.02 ? 0 : -1;
      if (st !== stage && st >= 0 && st > stage) { stage = st; say('jpMirrorIns', LINES[st]); }
    }, function () {
      say('jpMirrorIns', 'Amaterasu leans out to see herself; a god pulls the cave open, and light floods back into the world.');
      hint('jpMirrorHint', 'The sun is back in the sky');
      btn.setAttribute('aria-disabled', 'true');
      audio.choice(1.4);
      finish('jp-amaterasu', 'trialJpMirror', 'Raised', '#ffd36b', 'rgba(255,225,130,.6)', 'kami', 70);
    }, function () {
      // a quick tap (or switch access) still makes progress: a few taps raise the mirror
      hm.bump(RM ? 1 : 0.42);
    });
  })();

  /* ---------------------------------------------------------------- IV · Draw Ame-no-Murakumo, then strike eight heads */
  (function () {
    var btn = $('#jpBladeBtn'); if (!btn) return;
    var drawn = false, heads = 8;
    var LINES = [
      'The first head falls into its vat.', 'Two. The river runs dark.', 'Three heads down; the rest do not wake.', 'Four. The ground shakes under the coils.',
      'Five. Eight tails thrash against the hills.', 'Six. His blade is still sharp.', 'Seven. One left, and it sees him.',
      'The eighth falls. In the fourth tail his blade rings on something hard: a sword, Kusanagi.'
    ];
    ring(btn, 0);
    var h = holdable(btn, RM ? 300 : 1300, function (f) { if (!drawn) ring(btn, f); }, function () {
      drawn = true; h.lock();
      btn.classList.add('is-drawn');
      ring(btn, 0);
      btn.setAttribute('data-cursor', 'Strike');
      hint('jpBladeHint', 'Drawn. Strike each head in turn');
      say('jpBladeIns', 'Ame-no-Murakumo leaves its scabbard with a sound like cold water.');
      audio.hiss();
    });
    btn.addEventListener('click', function () {
      if (!drawn || heads <= 0) return;
      heads--;
      var c = document.getElementById('jpHeads'); if (c) c.textContent = String(heads);
      pips('jpHeadPips', 8 - heads);
      ring(btn, (8 - heads) / 8);
      say('jpBladeIns', LINES[7 - heads]);
      audio.stone(); E.shake(); E.burst('vermil', 14);
      hint('jpBladeHint', heads ? 'Strike the next head' : 'The river runs clear again');
      if (!heads) { btn.setAttribute('aria-disabled', 'true'); finish('jp-susanoo', 'trialJpBlade', 'Slain', '#e0b070', 'rgba(255,170,90,.5)', 'vermil', 60); }
    });
    // keyboard: draw on Enter/Space held, then tap-strike (the holdable keyup handles the draw)
    btn.addEventListener('keydown', function (e) {
      if (drawn && (e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); btn.click(); }
    }, true);
    window.__jpBlade = h;
  })();

  /* ---------------------------------------------------------------- V · Strike the Taiko & Loose the Gale */
  (function () {
    var drum = $('#jpTaiko'), gale = $('#jpGale'); if (!drum || !gale) return;
    var d = 0, g = 0;
    gale.setAttribute('aria-disabled', 'true');
    drum.addEventListener('click', function () {
      if (d >= 3) return;
      d++;
      var c = document.getElementById('jpTaikoN'); if (c) c.textContent = d + ' / 3';
      drum.classList.remove('is-hit'); void drum.offsetWidth; drum.classList.add('is-hit');
      if (d < 3) { audio.stone(); E.shake(); }
      else { audio.thunder(); E.shake(); E.flash('rgba(255,245,200,.5)'); strikeBolt();
        drum.setAttribute('aria-disabled', 'true'); gale.removeAttribute('aria-disabled');
        hint('jpStormHint', 'The drums answer. Now loose the wind three times');
        say('jpStormIns', 'Raijin’s ring of drums rolls across the peaks. Thunder shakes the cloud.'); }
      if (d < 3) say('jpStormIns', d === 1 ? 'One beat. The clouds shiver.' : 'Two beats. The drum-ring answers itself.');
    });
    gale.addEventListener('click', function () {
      if (d < 3) { say('jpStormIns', 'The wind stays in its bag until the drums have spoken.'); return; }
      if (g >= 3) return;
      g++;
      var c = document.getElementById('jpGaleN'); if (c) c.textContent = g + ' / 3';
      gale.classList.remove('is-hit'); void gale.offsetWidth; gale.classList.add('is-hit');
      audio.whoosh(); E.burst('pale', 18);
      if (g < 3) say('jpStormIns', g === 1 ? 'Fujin loosens the mouth of his bag; a breath of wind slips out.' : 'The gale rises and tears the cloud into streamers.');
      else {
        say('jpStormIns', 'Wind and thunder break together. The storm is loosed, and the sky clears behind it.');
        hint('jpStormHint', 'The storm is loosed');
        gale.setAttribute('aria-disabled', 'true');
        finish('jp-raijin', 'trialJpStorm', 'Loosed', '#fff0b8', 'rgba(255,250,210,.6)', 'kami', 50);
      }
    });
    function strikeBolt() {
      if (RM || !E.bolt) return;
      var s = E.size(), x = s.w * (0.52 + Math.random() * 0.2);
      E.bolt(x, -20, x + (Math.random() - 0.5) * 160, s.h * 0.55, 0.9);
    }
  })();

  /* ---------------------------------------------------------------- VI · Part Day from Night: a crescent */
  (function () {
    var el = $('#jpMoon'); if (!el) return;
    var shade = document.getElementById('jpMoonShade'), box = document.getElementById('jpMoonPhase');
    var timer = 0, set = false;
    function phase(v) { return v < 10 ? 'new' : v < 40 ? 'cres' : v < 66 ? 'half' : 'full'; }
    var NAMES = { new: 'New moon', cres: 'Crescent', half: 'Half moon', full: 'Full moon' };
    function paint(v) {
      // the shadow disc slides off the moon as the phase waxes
      if (shade) shade.setAttribute('cx', String(32 + v * 0.46));
      el.style.setProperty('--mv', v.toFixed(1));
      var ph = phase(v);
      el.setAttribute('aria-valuetext', NAMES[ph]);
      if (box) $$('span', box).forEach(function (s) { s.classList.toggle('is-on', s.getAttribute('data-ph') === ph); });
    }
    paint(50);
    function settle() {
      if (set) return; set = true;
      el.classList.add('is-set');
      say('jpMoonIns', 'The crescent stands between them. Day keeps the sun, night keeps the moon, and the two never share a sky again.');
      hint('jpMoonHint', 'Day and night are parted');
      audio.choice(1.1);
      finish('jp-tsukuyomi', 'trialJpMoon', 'Crescent', '#b8c8ff', 'rgba(170,195,255,.5)', 'moon', 44);
    }
    dragSlider(el, 'x', function (v, dragging, released) {
      paint(v);
      clearTimeout(timer);
      if (set) return;
      var inWin = v >= 14 && v <= 36;
      if (inWin) { hint('jpMoonHint', 'A thin crescent… hold it there'); timer = setTimeout(settle, RM ? 200 : 900); }
      else if (released || !dragging) hint('jpMoonHint', v > 36 ? 'Too bright. Draw the moon thinner' : 'Too dark. Let a little light in');
    }, 6);
  })();

  /* ---------------------------------------------------------------- VII · Follow the Kitsunebi: nine tails */
  (function () {
    var btn = $('#jpFoxBtn'); if (!btn) return;
    var n = 0;
    var LINES = [
      'One flame. The first lantern wakes along the path.',
      'Two tails. The torii ahead glow orange.',
      'Three. Her footprints leave no mark in the dust.',
      'Four. The fox turns her head, watching you.',
      'Five. Centuries fall from her like dry leaves.',
      'Six. The foxfire burns without heat.',
      'Seven. She is nearly a kami herself.',
      'Eight. One more tail, and she belongs to Inari.',
      'Nine tails. The kitsune bows once, and the path is lit to the shrine.'
    ];
    ring(btn, 0);
    btn.addEventListener('click', function () {
      if (n >= 9) return;
      n++;
      var c = document.getElementById('jpTails'); if (c) c.textContent = String(n);
      pips('jpTailPips', n);
      ring(btn, n / 9);
      say('jpFoxIns', LINES[n - 1]);
      hint('jpFoxHint', n < 9 ? 'Ignite the next foxfire' : 'The nine tails are lit');
      audio.choice(0.9 + n * 0.05);
      E.burst('fox', 6 + n * 2);
      if (n === 9) { btn.setAttribute('aria-disabled', 'true'); finish('jp-kitsune', 'trialJpFox', 'Nine tails', '#ffb074', 'rgba(255,170,100,.55)', 'fox', 60); }
    });
  })();

  /* ---------------------------------------------------------------- VIII · Seal Yomotsu Hirasaka: push Chibiki-no-Iwa */
  (function () {
    var lane = $('#jpSealLane'), rock = $('#jpBoulder'); if (!lane || !rock) return;
    var pos = 0, sealed = false, drag = false, grab = 0;
    var LINES = [
      'The boulder groans up the slope of the pass.',
      'A voice behind it: “You have shamed me. I will strangle a thousand of your people each day.”',
      'Almost. The road between the worlds is a hand’s breadth wide.'
    ];
    var said = -1;
    function laneMax() { return Math.max(1, lane.clientWidth - rock.offsetWidth - 6); }
    function paint() {
      rock.style.transform = 'translate3d(' + (pos * laneMax()).toFixed(1) + 'px,0,0) rotate(' + (pos * 220).toFixed(1) + 'deg)';
      lane.style.setProperty('--seal', pos.toFixed(3));
    }
    function check() {
      if (sealed) return;
      var idx = pos > 0.75 ? 2 : pos > 0.35 ? 1 : pos > 0.05 ? 0 : -1;
      if (idx > said) { said = idx; say('jpSealIns', LINES[idx]); audio.stone(); }
      if (pos >= 0.98) seal();
    }
    function seal() {
      if (sealed) return; sealed = true; pos = 1; paint();
      rock.classList.add('is-sealed'); lane.classList.add('is-sealed');
      rock.setAttribute('aria-disabled', 'true');
      hint('jpSealHint', 'The pass is sealed');
      say('jpSealIns', 'Chibiki-no-Iwa drops into the pass. Izanami: a thousand a day. Izanagi: then I will raise fifteen hundred births. So life outnumbers death.');
      audio.stone(); E.shake();
      finish('jp-yomi', 'trialJpSeal', 'Sealed', '#b8321f', 'rgba(200,50,30,.5)', 'vermil', 70);
    }
    function x(e) { return e.clientX - lane.getBoundingClientRect().left; }
    rock.addEventListener('pointerdown', function (e) {
      if (sealed || e.button > 0) return;
      drag = true; grab = x(e) - pos * laneMax(); rock.classList.add('is-dragging');
      try { rock.setPointerCapture(e.pointerId); } catch (z) {} e.preventDefault();
    });
    rock.addEventListener('pointermove', function (e) { if (drag) { pos = clamp((x(e) - grab) / laneMax(), 0, 1); paint(); check(); } });
    function up() { if (!drag) return; drag = false; rock.classList.remove('is-dragging'); if (!sealed && pos > 0.9) seal(); }
    rock.addEventListener('pointerup', up); rock.addEventListener('pointercancel', up); rock.addEventListener('lostpointercapture', up);
    function push(d) { if (sealed) return; pos = clamp(pos + d, 0, 1); paint(); check(); }
    rock.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); push(0.2); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); push(-0.1); }
    });
    paint();
    window.addEventListener('resize', paint);
  })();

  // remember which trials are done if the scene is revisited (grade + particles come from `done`)
  E.hooks.onChapter = function () { E.regrade(); };
})();
