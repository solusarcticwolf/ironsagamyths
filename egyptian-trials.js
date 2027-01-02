/* =========================================================================
   IRON SAGA MYTHS — the Egyptian realm's eight trials (classic script, loads after app.js, like norse-trials.js).
   app.js owns the scroll, the scene canvas, the finale and the Grimoire hand-off; this file only adds the bespoke
   trial behaviour for the markup realm-dom.js generated from realms-data.js (R.egyptian.scenes), and plugs a per-trial
   colour grade / particle boost into the engine through ISM_ENGINE.hooks.
     I    Wake the Sphinx        answer two riddles by choosing the right carved stone; braziers flare when right
     II   Spear the Serpent      strike the moment Apep's head rears into the gold band; three hits push him under
     III  Gather the Pieces      gather seven golden pieces of Osiris in order; the golden mask glows brighter
     IV   Brave the Red Storm    hold to walk while the wind is calm, shelter in the gusts, cross the desert
     V    Restore the Eye        fit the six broken parts of the wedjat (1/2 … 1/64) back onto the eye
     VI   Write the Words         trace three glyphs through their waypoints in stroke order; each lights a shelf of scrolls
     VII  Calm the Lioness       pour red beer into five channels while Sekhmet's fury is cooled
     VIII Weigh the Heart        confess six lines truly; the scales tip if you waver, and settle when you speak true
   Every trial is keyboard-operable, announces itself to screen readers, and works with reduced motion
   (timings relax, nothing flashes). Time-based trials only run while their own chapter is on screen.
   ========================================================================= */
(function () {
  'use strict';
  var E = window.ISM_ENGINE;
  if (!E || !E.realm || E.realm.id !== 'egyptian') return;

  var RM = E.RM, audio = E.audio;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  var done = {};                              // chapter key -> label once its trial is complete
  var GRADES = {                              // the scene's colour once its trial is done
    'egypt-sphinx': { c: '#ffb45a', a: .26, wash: '#ffd9a0', wa: .1 },
    'egypt-ra-apep': { c: '#ffc869', a: .28, wash: '#ffe2a8', wa: .1 },
    'egypt-isis-osiris': { c: '#ffb45a', a: .26, wash: '#ffd9a0', wa: .09 },
    'egypt-set-storm': { c: '#e08a3c', a: .28, wash: '#ffb070', wa: .1 },
    'egypt-horus-set': { c: '#ffc869', a: .28, wash: '#ffe0a0', wa: .12 },
    'egypt-thoth': { c: '#f0bd62', a: .28, wash: '#ffdf9a', wa: .1 },
    'egypt-sekhmet': { c: '#d4a24a', a: .28, wash: '#ffd090', wa: .1 },
    'egypt-duat-weighing': { c: '#d4a24a', a: .3, wash: '#ffe2a8', wa: .1 }
  };
  // Every scene carries a faint warm wash before its trial is done so the art stays readable behind the panel.
  var MIST = { 'egypt-sphinx': ['#ffd9a0', .06], 'egypt-ra-apep': ['#ffe2a8', .06], 'egypt-isis-osiris': ['#cfe0f2', .07], 'egypt-set-storm': ['#ffb890', .06],
    'egypt-horus-set': ['#ffe0a0', .07], 'egypt-thoth': ['#ffdf9a', .07], 'egypt-sekhmet': ['#ffc8a0', .06], 'egypt-duat-weighing': ['#c8d8f0', .08] };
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
  function $id(id) { return document.getElementById(id); }
  function say(id, text) {
    var el = $id(id); if (!el) return;
    el.textContent = text;
    el.classList.remove('is-new'); void el.offsetWidth; el.classList.add('is-new');
  }
  function hint(id, text) { var el = $id(id); if (el) el.textContent = text; }
  function txt(id, v) { var el = $id(id); if (el) el.textContent = String(v); }
  function pipsIn(trialId, n) {
    var t = $id(trialId), b = t && $('.eg-pips', t);
    if (b) $$('i', b).forEach(function (p, i) { p.classList.toggle('is-on', i < n); });
  }
  function active(key) { return E.chapterAt(E.progress()) === E.CI[key]; }
  function retrigger(el, cls) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  function lock(btn) { if (btn) btn.setAttribute('aria-disabled', 'true'); }
  function finish(key, trialId, label, trackColor, flashCol, burstCol, burstN) {
    done[key] = label;
    var t = $id(trialId); if (t) t.classList.add('is-done');
    E.state[key] = label;
    E.setTrack(key, label, trackColor);
    if (!RM) E.flash(flashCol);
    if (burstCol) E.burst(burstCol, burstN || 36);
    audio.chime(0);
    E.regrade();
    E.render();
  }
  function snd(name, a) { try { if (audio[name]) audio[name](a); } catch (e) {} }

  /* ---------------------------------------------------------------- I · Wake the Sphinx */
  (function () {
    var box = $id('trialEgSphinx'), q = $id('egSphinxQ'); if (!box || !q) return;
    var stones = $$('.eg-stone', box), braz = $$('.eg-brazier', box);
    var RIDDLES = [
      { q: 'At dawn I am Khepri, the scarab who rolls me up the sky. At noon I am Ra, blazing. At dusk I am Atum, old and bent and gold. What am I?',
        a: ['The Nile', 'The Sun', 'The Moon'], ok: 1,
        good: 'The Sphinx’s eyes kindle. “Khepri at dawn, Ra at noon, Atum at dusk. You know the road of the sun.” One brazier flares.' },
      { q: 'Each summer I rise and the whole land drinks. When I sink back I leave black earth, and green things grow. What am I?',
        a: ['The desert wind', 'The pyramid', 'The Nile flood'], ok: 2,
        good: 'The stone lips almost smile. “The flood that feeds Kemet, the black land.” Both braziers blaze.' }
    ];
    var at = 0, answered = 0, finished = false, busy = false;
    function show() {
      var r = RIDDLES[at];
      q.textContent = r.q;
      stones.forEach(function (s, i) {
        $('b', s).textContent = r.a[i]; s.classList.remove('is-wrong', 'is-right', 'is-dim'); s.removeAttribute('aria-disabled');
      });
      hint('egSphinxHint', 'Choose the stone that answers the riddle');
    }
    function pick(i) {
      if (finished || busy) return;
      var r = RIDDLES[at], s = stones[i];
      if (i !== r.ok) {
        retrigger(s, 'is-wrong');
        hint('egSphinxHint', 'The Sphinx stays silent. Think of the sun’s long road and try again');
        say('egSphinxIns', 'Nothing. Only wind moving the sand. The Sphinx waits, patient as stone.');
        snd('stone');
        return;
      }
      busy = true; s.classList.add('is-right'); stones.forEach(function (x) { if (x !== s) x.classList.add('is-dim'); });
      answered++; txt('egRiddles', answered); pipsIn('trialEgSphinx', answered);
      braz.forEach(function (b, k) { if (answered === 2 || k === 0) { b.classList.add('is-lit'); retrigger(b, 'is-flare'); } });
      say('egSphinxIns', r.good); snd('choice', 0.9 + answered * 0.15); E.burst('amber', 14);
      if (answered >= RIDDLES.length) {
        finished = true; stones.forEach(lock); hint('egSphinxHint', 'The Sphinx is awake');
        finish('egypt-sphinx', 'trialEgSphinx', 'Answered', '#ffb45a', 'rgba(255,180,90,.45)', 'gold', 46);
      } else setTimeout(function () { at++; busy = false; show(); hint('egSphinxHint', 'A second riddle. Choose again'); }, RM ? 1600 : 1100);
    }
    stones.forEach(function (s, i) { s.addEventListener('click', function () { pick(i); }); });
    show();
  })();

  /* ---------------------------------------------------------------- II · Spear the Serpent */
  (function () {
    var btn = $id('egApepBtn'), lane = $id('egWater'), head = $id('egApepHead'); if (!btn || !lane || !head) return;
    var PERIOD = RM ? 4600 : 2600, ZONE = RM ? 0.68 : 0.8, hits = 0, finished = false, t0 = performance.now() + 900;
    var LINES = [
      'The spear bites deep. Apep shrieks and sinks a little way into the black water.',
      'A second strike. The serpent coils back, and the barque rocks on the swell.',
      'The third spear. Apep goes under with a long hiss, and the sun sails on.'
    ];
    function level(now) { return now < t0 ? 0 : (1 - Math.cos((now - t0) / PERIOD * Math.PI * 2)) / 2; }
    function frame(now) {
      requestAnimationFrame(frame);
      if (finished) return;
      var v = level(now);
      head.style.bottom = (v * 52 - 22).toFixed(1) + '%';
      lane.classList.toggle('is-rear', v >= ZONE);
    }
    function strike() {
      if (finished) return;
      var now = performance.now(), v = level(now);
      if (v >= ZONE) {
        hits++; txt('egHits', hits); pipsIn('trialEgRa', hits);
        say('egApepIns', LINES[hits - 1]);
        t0 = now + (RM ? 1400 : 900);                 // the head is driven back under, then the tempo starts again
        snd('thunder'); if (!RM) E.shake(); E.burst('gold', 16);
        retrigger(btn, 'is-hit'); retrigger(lane, 'is-struck');
        if (hits >= 3) {
          finished = true; lock(btn); lane.classList.remove('is-rear');
          hint('egApepHint', 'The serpent is beaten back');
          finish('egypt-ra-apep', 'trialEgRa', 'Struck down', '#ffc869', 'rgba(255,200,110,.5)', 'gold', 56);
        } else hint('egApepHint', 'A clean strike. Wait for the head to rear again');
      } else {
        t0 = now + (RM ? 900 : 500);
        hint('egApepHint', v < 0.4 ? 'Too early: the spear splashes into the water. Wait for the gold' : 'Not quite. Wait for the head to rise into the gold');
        say('egApepIns', 'The spear glances off the water. Apep slides under and gathers himself.');
        retrigger(btn, 'is-miss');
      }
    }
    btn.addEventListener('click', strike);
    lane.addEventListener('pointerdown', function (e) { if (e.button > 0) return; strike(); });
    requestAnimationFrame(frame);
  })();

  /* ---------------------------------------------------------------- III · Gather the Pieces */
  (function () {
    var bank = $id('egBank'), mask = $id('egMask'); if (!bank || !mask) return;
    var pieces = $$('.eg-piece', bank);
    var NAMES = ['head', 'heart', 'spine', 'right arm', 'left arm', 'right leg', 'left leg'];
    var LINES = [
      'The head, found among the reeds. Isis lifts it from the mud and cleans it with her veil.',
      'The heart, gold and still. Nephthys holds it to her breast.',
      'The spine, washed up on a sandbar. It shines like the river at dawn.',
      'The right arm, caught in papyrus. Isis sets it in its place.',
      'The left arm, half buried in silt. The sisters lift it together.',
      'The right leg, swept down to the delta. Nephthys carries it home.',
      'The left leg, the last. Osiris is whole, and the mask burns with gold.'
    ];
    var PERM = [3, 0, 5, 2, 6, 1, 4];
    pieces.forEach(function (p, k) { p.style.order = PERM[k]; });
    var next = 0, finished = false;
    function pick(k) {
      if (finished) return;
      var p = pieces[k];
      if (p.classList.contains('is-gathered')) return;
      if (k !== next) {
        retrigger(p, 'is-miss');
        hint('egPieceHint', 'Not that one yet. Isis is searching for the ' + NAMES[next]);
        return;
      }
      p.classList.add('is-gathered'); lock(p); p.setAttribute('aria-label', 'The ' + NAMES[k] + ', gathered');
      next++; txt('egGathered', next); pipsIn('trialEgIsis', next);
      mask.style.setProperty('--g', (next / 7).toFixed(3));
      retrigger(mask, 'is-pulse');
      say('egPieceIns', LINES[k]); snd('choice', 0.8 + next * 0.08); E.burst('gold', 8 + next);
      if (next >= 7) {
        finished = true; hint('egPieceHint', 'Osiris is whole again');
        finish('egypt-isis-osiris', 'trialEgIsis', 'Gathered', '#ffb45a', 'rgba(255,190,100,.45)', 'gold', 52);
      } else hint('egPieceHint', 'Gathered. Now find the ' + NAMES[next]);
    }
    pieces.forEach(function (p, k) { p.addEventListener('click', function () { pick(k); }); });
  })();

  /* ---------------------------------------------------------------- IV · Brave the Red Storm */
  (function () {
    var btn = $id('egStormBtn'), shelter = $id('egShelterBtn'), mark = $id('egWindMark'), wind = $id('egWind'), fill = $id('egStormFill'),
      walker = $id('egWalker'), bar = $id('egCross'), lab = $id('egStormLab'); if (!btn || !mark || !fill) return;
    var PERIOD = RM ? 12000 : 6800, GUST = RM ? 0.78 : 0.74, WARN = 0.56;
    var RATE = 1 / (RM ? 17000 : 13000), BACK = RATE * 0.8;
    var t0 = performance.now(), last = t0, prog = 0, held = false, toggled = false, finished = false, state = '', shownPct = -1, lastSay = -1;
    var LINES = [
      'The first dune. Sand hisses against your cloak, and Set’s red wall leans over you.',
      'The wind drops, then bites again. You count the gusts, as the caravan-men do.',
      'Halfway. The sun is a dull coin behind the storm.',
      'The far dunes show through the haze. Set watches from the wall of sand.',
      'The last steps. The wind falters, and the storm begins to pass.'
    ];
    function windAt(now) { return (1 - Math.cos((now - t0) / PERIOD * Math.PI * 2)) / 2; }
    function advancing() { return (held || toggled) && !finished; }
    function paintBtn() {
      var on = advancing();
      btn.classList.toggle('is-holding', on); btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (lab) lab.textContent = on ? 'Walking' : 'Advance';
    }
    function setState(s, h) { if (s !== state) { state = s; hint('egStormHint', h); } }
    function frame(now) {
      requestAnimationFrame(frame);
      var dt = Math.min(64, now - last); last = now;
      if (finished) return;
      var w = windAt(now), gust = w > GUST, warn = !gust && w > WARN && ((now - t0) / PERIOD) % 1 < 0.5;
      mark.style.left = (w * 100).toFixed(1) + '%';
      wind.classList.toggle('is-gust', gust); wind.classList.toggle('is-warn', warn);
      if (!active('egypt-set-storm')) return;
      var adv = advancing();
      if (adv && !gust) prog += RATE * dt;
      else if (adv && gust) prog -= BACK * dt;
      prog = clamp(prog, 0, 1);
      if (gust) setState(adv ? 'g1' : 'g0', adv ? 'Gust! Let go and shelter until it passes' : 'Sheltering. Wait for the wind to drop');
      else if (warn) setState(adv ? 'w1' : 'w0', adv ? 'The wind is building. Get ready to shelter' : 'The wind is building. Keep sheltering');
      else setState(adv ? 'c1' : 'c0', adv ? 'Calm. Keep walking' : 'The wind is low. Hold to walk');
      fill.style.width = (prog * 100).toFixed(1) + '%'; walker.style.left = (prog * 100).toFixed(1) + '%';
      var pct = Math.floor(prog * 10) * 10;
      if (pct !== shownPct) { shownPct = pct; txt('egCrossed', pct); bar.setAttribute('aria-valuenow', String(pct)); }
      var li = Math.min(4, Math.floor(prog * 5));
      if (li > lastSay && prog > 0.04) { lastSay = li; say('egStormIns', LINES[li]); snd('choice', 0.7 + li * 0.05); }
      if (prog >= 1) {
        finished = true; held = false; toggled = false; paintBtn(); lock(btn); lock(shelter); bar.setAttribute('aria-valuenow', '100'); txt('egCrossed', 100);
        hint('egStormHint', 'You have crossed the red desert');
        say('egStormIns', 'You break out of the wall of sand. Behind you the storm thins, and Set lets it pass.');
        finish('egypt-set-storm', 'trialEgSet', 'Crossed', '#e08a3c', 'rgba(224,138,60,.45)', 'amber', 54);
      }
    }
    btn.addEventListener('pointerdown', function (e) { if (e.button > 0 || finished) return; try { btn.setPointerCapture(e.pointerId); } catch (x) {} held = true; toggled = false; paintBtn(); });
    function up() { if (held) { held = false; paintBtn(); } }
    btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up); btn.addEventListener('lostpointercapture', up);
    btn.addEventListener('keydown', function (e) {                   // keyboard: Space / Enter toggles walking on and off
      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); if (!finished) { toggled = !toggled; held = false; paintBtn(); } }
    });
    btn.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') e.preventDefault(); });
    btn.addEventListener('blur', function () { held = false; paintBtn(); });
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    btn.addEventListener('click', function (e) { e.preventDefault(); });
    shelter.addEventListener('click', function () { held = false; toggled = false; paintBtn(); hint('egStormHint', 'Sheltering. Press Advance when the wind is low'); state = 'x'; });
    paintBtn(); requestAnimationFrame(frame);
  })();

  /* ---------------------------------------------------------------- V · Restore the Eye */
  (function () {
    var tray = $id('egPartsTray'), eye = $id('egEye'); if (!tray || !eye) return;
    var parts = $$('.eg-part', tray), slots = $$('.eg-slot', eye);
    var VAL = [32, 16, 8, 4, 2, 1];                    // sixty-fourths
    var LINES = [
      'The left half of the eye, the part that smells the lotus. It settles into place.',
      'The pupil, the part that sees. It shines like a dark jewel.',
      'The brow, the part that thinks. It arches over the eye.',
      'The right corner, the part that hears the whisper of the river.',
      'The curl, the part that tastes. Small, and bright as honey.',
      'The last tiny mark, the part that touches. Thoth’s hand smooths it down.'
    ];
    var n = 0, sum = 0, finished = false;
    function fit(k) {
      if (finished) return;
      var p = parts[k]; if (p.classList.contains('is-fitted')) return;
      p.classList.add('is-fitted'); lock(p); p.setAttribute('aria-label', 'The ' + p.querySelector('b').textContent + ' part, fitted');
      slots[k].classList.add('is-on'); retrigger(slots[k], 'is-snap');
      n++; sum += VAL[k]; txt('egParts', n); txt('egSum', sum + '/64'); pipsIn('trialEgHorus', n);
      say('egEyeIns', LINES[k]); snd('choice', 0.8 + n * 0.08); E.burst('lapis', 6);
      if (n >= 6) {
        finished = true; eye.classList.add('is-whole');
        hint('egEyeHint', 'The wedjat is whole');
        say('egEyeIns', 'The six parts make 63/64. Thoth adds the last 1/64 by magic, and the Eye of Horus is whole and bright.');
        finish('egypt-horus-set', 'trialEgHorus', 'Restored', '#ffc869', 'rgba(255,210,120,.5)', 'gold', 56);
      } else hint('egEyeHint', (6 - n) + (6 - n === 1 ? ' part' : ' parts') + ' left to fit');
    }
    parts.forEach(function (p, k) { p.addEventListener('click', function () { fit(k); }); });
    slots.forEach(function (s, k) { s.addEventListener('click', function () { fit(k); }); });
  })();

  /* ---------------------------------------------------------------- VI · Write the Words of Power */
  (function () {
    var box = $id('egGlyphBox'), ghost = $id('egGhost'), ink = $id('egInk'); if (!box || !ghost || !ink) return;
    var wps = $$('.eg-wp', box), shelves = $$('#trialEgThoth .eg-shelf');
    var NS = 'http://www.w3.org/2000/svg';
    var GLYPHS = [
      { n: 'Ankh', m: 'life', ghost: ['M50 37C36 37 36 7 50 7S64 37 50 37Z', 'M50 37V92', 'M24 47H76'],
        pts: [[50, 9, 0], [50, 90, 0], [24, 47, 1], [76, 47, 0]] },
      { n: 'Was', m: 'power', ghost: ['M66 10C54 10 50 16 50 28V92', 'M50 92L40 98', 'M50 92L60 98'],
        pts: [[66, 10, 0], [50, 30, 0], [50, 90, 0]] },
      { n: 'Ra', m: 'the sun', ghost: ['M50 18A32 32 0 1 1 49.900 18Z', 'M50 46V54'],
        pts: [[50, 18, 0], [82, 50, 0], [50, 82, 0], [18, 50, 0]] }
    ];
    var gi = 0, wi = 0, glyphsDone = 0, finished = false, busy = false, dragging = false;
    var LINES = [
      'Ankh, the key of life. The ink dries gold on the papyrus.',
      'Was, the sceptre of power. A second shelf of scrolls begins to glow.',
      'Ra, the sun. The last line is written, and it cannot be unwritten.'
    ];
    function mk(tag, attrs) { var el = document.createElementNS(NS, tag); for (var a in attrs) el.setAttribute(a, attrs[a]); return el; }
    function load() {
      var g = GLYPHS[gi]; wi = 0; ghost.innerHTML = ''; ink.innerHTML = ''; box.classList.remove('is-inked');
      g.ghost.forEach(function (d) { ghost.appendChild(mk('path', { d: d, class: 'eg-ghost' })); });
      wps.forEach(function (b, i) {
        var p = g.pts[i];
        if (!p) { b.hidden = true; return; }
        b.hidden = false; b.style.left = p[0] + '%'; b.style.top = p[1] + '%';
        b.textContent = String(i + 1); b.classList.remove('is-hit', 'is-next'); b.removeAttribute('aria-disabled');
        b.setAttribute('aria-label', 'Waypoint ' + (i + 1) + ' of ' + g.pts.length + ' for the glyph ' + g.n + ', ' + g.m);
      });
      mark();
      hint('egWordsHint', 'Trace ' + g.n + ' (' + g.m + '): touch the glowing marks in order');
    }
    function mark() {
      var g = GLYPHS[gi];
      wps.forEach(function (b, i) { b.classList.toggle('is-next', i === wi && i < g.pts.length); b.tabIndex = (i === wi && i < g.pts.length) ? 0 : -1; });
    }
    function hit(i, viaKey) {
      if (finished || busy) return;
      var g = GLYPHS[gi];
      if (i !== wi) {
        if (i > wi) { hint('egWordsHint', 'Follow the order: the glowing mark is next'); retrigger(wps[i], 'is-miss'); }
        return;
      }
      var p = g.pts[i], b = wps[i]; b.classList.add('is-hit'); b.setAttribute('aria-disabled', 'true'); snd('choice', 0.9 + i * 0.1);
      if (i > 0 && !p[2]) {
        var q = g.pts[i - 1], ln = mk('line', { x1: q[0], y1: q[1], x2: p[0], y2: p[1], class: 'eg-ink' });
        ink.appendChild(ln);
        var len = Math.sqrt(Math.pow(p[0] - q[0], 2) + Math.pow(p[1] - q[1], 2)); ln.style.setProperty('--len', len.toFixed(1));
      }
      wi++;
      if (wi >= g.pts.length) {
        busy = true; glyphsDone++; txt('egGlyphs', glyphsDone); pipsIn('trialEgThoth', glyphsDone);
        box.classList.add('is-inked'); if (shelves[gi]) shelves[gi].classList.add('is-lit');
        say('egWordsIns', LINES[gi]); E.burst('gold', 12); snd('chime', 0);
        if (glyphsDone >= GLYPHS.length) {
          finished = true; hint('egWordsHint', 'The words are written');
          wps.forEach(lock);
          finish('egypt-thoth', 'trialEgThoth', 'Written', '#f0bd62', 'rgba(240,189,98,.45)', 'gold', 50);
        } else setTimeout(function () { gi++; busy = false; load(); if (viaKey) { var nb = wps[0]; if (nb && document.activeElement !== nb) nb.focus({ preventScroll: true }); } }, RM ? 1300 : 950);
      } else {
        mark();
        if (viaKey && wps[wi]) wps[wi].focus({ preventScroll: true });
        hint('egWordsHint', 'Good. On to mark ' + (wi + 1));
      }
    }
    wps.forEach(function (b, i) {
      b.addEventListener('click', function (e) { hit(i, e.detail === 0); });
    });
    function toUnits(e) { var r = box.getBoundingClientRect(); return [(e.clientX - r.left) / Math.max(1, r.width) * 100, (e.clientY - r.top) / Math.max(1, r.height) * 100]; }
    function near(e) {                                   // drag: pass close to the next waypoint
      if (finished || busy) return;
      var g = GLYPHS[gi], p = g.pts[wi]; if (!p) return;
      var u = toUnits(e), d = Math.sqrt(Math.pow(u[0] - p[0], 2) + Math.pow(u[1] - p[1], 2));
      if (d < 15) hit(wi, false);
    }
    box.addEventListener('pointerdown', function (e) { if (e.button > 0) return; dragging = true; try { box.setPointerCapture(e.pointerId); } catch (x) {} near(e); });
    box.addEventListener('pointermove', function (e) { if (dragging) near(e); });
    function up() { dragging = false; }
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up); box.addEventListener('lostpointercapture', up);
    load();
  })();

  /* ---------------------------------------------------------------- VII · Calm the Lioness */
  (function () {
    var jars = $$('.eg-jar'), flows = $$('#egChans .eg-chan__flow i'), furyFill = $id('egFuryFill'), fury = $id('egFury'); if (!jars.length || !furyFill) return;
    var N = jars.length, fill = [], target = [], flooded = [], nFlooded = 0, finished = false;
    for (var z = 0; z < N; z++) { fill.push(0); target.push(0); flooded.push(false); }
    var RISE = 1 / (RM ? 60000 : 30000), SPREAD = 0.5 / (RM ? 2800 : 1900), GAP = RM ? 1300 : 900;
    var furyV = 0.3, gapUntil = 0, last = performance.now(), wasAlarm = false;
    var LINES = [
      'Red beer runs into the first channel. Sekhmet lifts her head and sniffs.',
      'The second channel fills. She laps at the red, believing it is blood.',
      'Three channels. The roar drops to a rumble.',
      'Four. Her paws, heavy with drink, stumble in the mud.',
      'The last channel floods, the field turns red, and Sekhmet lies down purring.'
    ];
    function paintFury() {
      furyFill.style.width = (furyV * 100).toFixed(1) + '%';
      fury.classList.toggle('is-high', furyV > 0.75);
    }
    function frame(now) {
      requestAnimationFrame(frame);
      var dt = Math.min(64, now - last); last = now;
      if (finished) return;
      if (!active('egypt-sekhmet')) return;
      for (var i = 0; i < N; i++) {
        if (fill[i] < target[i]) {
          var d = Math.min(SPREAD * dt, target[i] - fill[i]); fill[i] += d; furyV -= d * 0.34;
          flows[i].style.height = (fill[i] * 100).toFixed(1) + '%';
          jars[i].parentNode.classList.add('is-flowing');
          if (fill[i] >= 0.999 && !flooded[i]) {
            flooded[i] = true; nFlooded++; fill[i] = 1; flows[i].style.height = '100%';
            txt('egFlooded', nFlooded); pipsIn('trialEgSekhmet', nFlooded);
            jars[i].parentNode.classList.add('is-full'); jars[i].parentNode.classList.remove('is-flowing');
            say('egLionIns', LINES[nFlooded - 1]); snd('choice', 0.7 + nFlooded * 0.08); E.burst('crimson', 8);
          }
        } else jars[i].parentNode.classList.remove('is-flowing');
      }
      furyV += RISE * (1 - 0.14 * nFlooded) * dt;
      furyV = clamp(furyV, 0, 1);
      if (furyV >= 1) {                              // her fury reaches the walls: the city pushes her back, nothing is lost
        furyV = 0.55; retrigger(fury, 'is-alarm');
        hint('egLionHint', 'Her fury reached the walls, but the priests drove her back. Keep pouring');
        say('egLionIns', 'A roar shakes the city wall. The priests rally with drums, and the lioness falls back. There is still time.');
        snd('stone');
      }
      paintFury();
      if (nFlooded >= N) {
        finished = true; jars.forEach(lock); furyV = 0; paintFury();
        hint('egLionHint', 'Sekhmet is calm');
        finish('egypt-sekhmet', 'trialEgSekhmet', 'Calmed', '#d4a24a', 'rgba(212,162,74,.45)', 'crimson', 54);
      }
    }
    function pour(i) {
      if (finished) return;
      var now = performance.now();
      if (flooded[i]) { hint('egLionHint', 'That channel is already flooded. Try another jar'); return; }
      if (now < gapUntil) { hint('egLionHint', 'The bearer is still lifting the jar. One moment'); retrigger(jars[i], 'is-miss'); return; }
      gapUntil = now + GAP; target[i] = Math.min(1, target[i] + 0.5);
      retrigger(jars[i], 'is-pour'); snd('choice', 1.1);
      hint('egLionHint', 'Pouring. Fill every channel to cool her rage');
    }
    jars.forEach(function (j, i) { j.addEventListener('click', function () { pour(i); }); });
    paintFury(); last = performance.now(); requestAnimationFrame(frame);
  })();

  /* ---------------------------------------------------------------- VIII · Weigh the Heart */
  (function () {
    var scales = $id('egScales'), beam = $id('egBeam'), panL = $id('egPanL'), panR = $id('egPanR'), decl = $id('egDecl'),
      bT = $id('egTrue'), bW = $id('egWaver'); if (!scales || !beam || !decl) return;
    var LINES = [
      'I have not stolen.', 'I have not lied.', 'I have not taken life.',
      'I have not caused anyone to weep.', 'I have not turned my ear from words of truth.', 'I have not taken the food from a hungry mouth.'
    ];
    var PANEL_L = [28, 22], PANEL_R = [172, 22], LEN = 72;
    var qi = 0, true_ = 0, wavers = 0, everWavered = false, finished = false;
    var ang = 0, goal = 0, raf = 0;
    function place(a) {
      var r = a * Math.PI / 180, dx = Math.cos(r) * LEN, dy = Math.sin(r) * LEN;
      beam.setAttribute('transform', 'rotate(' + (-a).toFixed(2) + ' 100 22)');
      panL.setAttribute('transform', 'translate(' + (100 - dx).toFixed(1) + ' ' + (22 + dy).toFixed(1) + ')');
      panR.setAttribute('transform', 'translate(' + (100 + dx).toFixed(1) + ' ' + (22 - dy).toFixed(1) + ')');
    }
    function step() {
      raf = 0;
      ang += (goal - ang) * (RM ? 1 : 0.12);
      if (Math.abs(goal - ang) < 0.05) ang = goal;
      place(ang);
      if (ang !== goal) raf = requestAnimationFrame(step);
    }
    function setGoal(g) { goal = g; if (!raf) raf = requestAnimationFrame(step); }
    function paint() {
      scales.style.setProperty('--stir', clamp(wavers / 3, 0, 1).toFixed(2));
      scales.style.setProperty('--light', (true_ / LINES.length).toFixed(2));
      scales.classList.toggle('is-stirring', wavers > 0);
      setGoal(Math.min(18, wavers * 6));
    }
    function ask() { decl.textContent = LINES[qi]; }
    bT.addEventListener('click', function () {
      if (finished) return;
      var relief = wavers > 0;
      true_++; wavers = 0; qi++; txt('egConf', true_); pipsIn('trialEgDuat', true_);
      snd('choice', 1 + true_ * 0.06); E.burst('lapis', 6);
      if (true_ >= LINES.length) {
        finished = true; decl.textContent = 'Weighed true.'; lock(bT); lock(bW); paint();
        hint('egHeartHint', 'The heart is as light as the feather');
        say('egHeartIns', everWavered
          ? 'The scales settle, level at last. You spoke true in the end, and the heart is light. Ammit sinks back into the dark. Thoth records it: weighed true.'
          : 'The scales settle, level and still. The heart is as light as the feather. Ammit turns away, and Thoth writes: weighed true.');
        finish('egypt-duat-weighing', 'trialEgDuat', 'Weighed true', '#d4a24a', 'rgba(212,162,74,.45)', 'gold', 60);
        return;
      }
      ask(); paint();
      hint('egHeartHint', relief ? 'Truth lifts the heart. The beam comes level' : 'Spoken truly. The beam holds level');
      say('egHeartIns', relief ? 'The heart grows lighter, and the beam rights itself. Ammit settles back into the shadow.' : 'The scales do not move. The heart is light, and Ma’at’s feather does not stir.');
    });
    bW.addEventListener('click', function () {
      if (finished) return;
      wavers = Math.min(3, wavers + 1); everWavered = true; paint(); retrigger(scales, 'is-shiver');
      snd('stone');
      hint('egHeartHint', 'The beam tips toward the heart. Speak truly to set it right');
      say('egHeartIns', 'You hesitate. The heart grows heavy, the beam dips, and two eyes open in the dark. Ammit stirs. Ma’at waits, and says nothing.');
    });
    ask(); place(0);
  })();
})();
