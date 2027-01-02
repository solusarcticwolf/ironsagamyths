/* =========================================================================
   IRON SAGA MYTHS — realm DOM builder (classic script; runs after the page markup, before app.js).
   Greek is the markup already in index.html: nothing happens for it.
   For a realm that defines `scenes` (Japanese today) the chapter sections, the depth-gauge dots, the
   trial tracker and the finale text are generated from realms-data.js. The Greek-only sections are
   parked, untouched, in a hidden container so the engine's Greek trial code (which looks its elements
   up by id at start-up) never meets a missing node.
   ========================================================================= */
(function () {
  'use strict';
  var R = window.ISM_REALM;
  if (!R || !R.scenes) return;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var stage = $('#stage');
  if (!stage) return;

  /* ---- park the Greek sections / tracker / rail items ---- */
  var dormant = document.createElement('div');
  dormant.id = 'greekDormant';
  dormant.hidden = true;
  dormant.setAttribute('aria-hidden', 'true');
  document.body.appendChild(dormant);
  $$('.ch', stage).forEach(function (ch) {
    if (ch.classList.contains('ch-0') || ch.classList.contains('finale')) return;
    dormant.appendChild(ch);
  });
  $$('.tracker .tracker__item', stage).forEach(function (t) { dormant.appendChild(t); });
  $$('.rail .rail__dot', stage).forEach(function (d) { dormant.appendChild(d); });

  var CLS = R.cls || 'jp';   // class-name family: jp (Japanese), no (Norse)
  var ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  var SHORT = R.short || { 'jp-torii': 'Torii', 'jp-izanagi': 'Creation', 'jp-amaterasu': 'Amaterasu', 'jp-susanoo': 'Susanoo', 'jp-raijin': 'Raijin', 'jp-tsukuyomi': 'Tsukuyomi', 'jp-kitsune': 'Kitsune', 'jp-yomi': 'Yomi' };

  /* ---- chapter sections ---- */
  var finale = $('.ch.finale', stage);
  var html = '';
  R.scenes.forEach(function (s, i) {
    var n = i + 1, ep = R.episodes[s.ep];
    html += '<section class="ch ch-' + n + ' ch--' + CLS + '" data-ch="' + n + '" data-key="' + s.key + '" aria-label="Trial ' + s.no + ' — ' + esc(s.kicker) + '">' +
      '<div class="copy copy--' + s.side + '">' +
      '<p class="kicker"><span>Trial ' + s.no + '</span> ' + esc(s.kicker) + '</p>' +
      '<h2 class="title title--' + CLS + '">' + s.title + '</h2>' +
      '<p class="caption" data-words>' + s.caption + '</p>' +
      '<button class="preview" type="button" data-ep="' + s.ep + '" data-cursor="Play">' +
      '<span class="preview__thumb" data-thumb="' + ep.poster + '"></span>' +
      '<span class="preview__txt"><small>' + esc(s.previewLabel) + '</small>' + esc(s.previewTitle) + ' ▸</span></button>' +
      '</div>' +
      '<div class="trial trial--' + CLS + ' trial--' + s.trialClass + ' trial--' + CLS + '-' + (s.trialSide || (s.side === 'left' ? 'right' : 'left')) + '" id="' + s.trialId + '" data-jp="' + s.key + '">' +
      '<p class="trial__label"><b>Trial ' + s.no + '</b> · ' + esc(s.trialLabel) + '</p>' + s.trial + '</div>' +
      '</section>';
  });
  var tpl = document.createElement('div');
  tpl.innerHTML = html;
  while (tpl.firstChild) stage.insertBefore(tpl.firstChild, finale);

  /* ---- depth gauge dots ---- */
  var rail = $('.rail', stage);
  if (rail) {
    var rh = '<button type="button" class="rail__dot" data-jump="gate" aria-label="The Realm Gate"><i></i><span>Gate</span></button>';
    R.scenes.forEach(function (s) {
      var ro = (R.readouts && R.readouts[s.key]) || s.kicker;
      rh += '<button type="button" class="rail__dot" data-jump="' + s.key + '" data-ro="' + esc(ro) + '" aria-label="Trial ' + s.no + ' — ' + esc(s.kicker) + '"><i></i><span>' + s.no + ' · ' + esc(SHORT[s.key] || s.kicker) + '</span></button>';
    });
    rh += '<button type="button" class="rail__dot" data-jump="web" data-ro="' + esc((R.v2.readout && R.v2.readout.web) || 'The Thread') + '" aria-label="' + esc((R.text && R.text.railWeb) || 'Finale — the red thread and episodes') + '"><i></i><span>Thread</span></button>';
    rail.innerHTML = rh;
  }

  /* ---- trial tracker ---- */
  var tracker = $('.tracker', stage);
  if (tracker) {
    var th = '';
    R.scenes.forEach(function (s) {
      th += '<button type="button" class="tracker__item" data-jump="' + s.key + '" data-track="' + (s.trackKey || s.key) + '" aria-label="Trial ' + s.no + ', ' + esc(s.trackName) + ': pending"><i></i><span class="tracker__n">' + s.no + '</span><span class="tracker__t">' + esc(s.trackName) + '<b>Pending</b></span></button>';
    });
    tracker.innerHTML = th;
  }

  /* ---- finale text ---- */
  var F = R.finale || {};
  if (finale) {
    finale.setAttribute('aria-label', F.ariaWeb || 'Finale');
    var fk = $('.finale__head .kicker', finale);
    if (fk) fk.innerHTML = '<span>Finale</span> ' + esc(F.kicker || '');
    var ft = $('.finale__head .title', finale);
    if (ft && F.title) ft.innerHTML = F.title;
    var fc = $('.finale__head .caption', finale);
    if (fc && F.caption) fc.textContent = F.caption;
    var lg = $$('.legend li', finale);
    (F.legend || []).forEach(function (t, i) { if (lg[i]) lg[i].innerHTML = '<i></i>' + t; });
    var wn = $('#webNodes', finale);
    if (wn && F.ariaNodes) wn.setAttribute('aria-label', F.ariaNodes);
    var rt = $('.reel__title', finale);
    if (rt && R.reel) rt.innerHTML = esc(R.reel.heading) + ' <span>— ' + esc(R.reel.sub) + '</span>';
    var fol = $('.reel__follow', finale);
    if (fol && window.ISM_REALMS.social) {
      var yt = document.createElement('a');
      yt.className = 'btn btn--ghost btn--sm reel__follow reel__follow--yt';
      yt.href = window.ISM_REALMS.social.youtube; yt.target = '_blank'; yt.rel = 'noopener'; yt.setAttribute('data-cursor', 'Watch');
      yt.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.200 5 12 5 12 5s-6.200 0-7.800.4A2.500 2.500 0 0 0 2.400 7.200C2 8.800 2 12 2 12s0 3.200.4 4.800a2.500 2.500 0 0 0 1.800 1.800C5.800 19 12 19 12 19s6.200 0 7.800-.4a2.500 2.500 0 0 0 1.800-1.800c.4-1.600.4-4.800.4-4.800s0-3.200-.4-4.800zM10 15V9l5.200 3z"/></svg>Subscribe on YouTube';
      fol.parentNode.appendChild(yt);
    }
  }

  var h1 = $('#stage > .sr-only');
  if (h1) h1.textContent = (R.text && R.text.h1) || 'Iron Saga Myths — choose a realm, then follow the kami from Takamagahara down to Yomi';
  var ns = $('.noscript a'); if (ns) ns.previousSibling && (ns.parentNode.firstChild.nodeValue = (R.text && R.text.noscript) || 'The Japanese realm needs JavaScript to play. Watch the saga on ');
  var md = document.querySelector('meta[name="description"]');
  if (md) md.setAttribute('content', (R.text && R.text.description) || 'Iron Saga Myths — short, dark mythology films. Walk the Japanese realm from Takamagahara down to Yomi and follow the red thread that binds the kami.');
})();
