/* Iron Saga Myths — persistent asset cache for the full-preload loading screen.
   The loader (preload.js) downloads every file in assets-manifest.js into this cache.
   Here we simply answer later requests for those files from the cache, so scrolling,
   scrubbing and episode videos never wait on the network. Range requests (video) are
   served as 206 slices of the cached file. */
'use strict';

var PREFIX = 'ism-assets-';
var CACHE = PREFIX + (new URL(self.location.href).searchParams.get('v') || 'dev');
var SCOPE_PATH = new URL(self.registration.scope).pathname;

self.addEventListener('install', function () { self.skipWaiting(); });

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    var keys = await caches.keys();
    await Promise.all(keys.map(function (k) {
      if (k.indexOf(PREFIX) === 0 && k !== CACHE) return caches.delete(k);
      return null;
    }));
    await self.clients.claim();
  })());
});

function parseRange(header, size) {
  var m = /^bytes=(\d*)-(\d*)$/.exec((header || '').trim());
  if (!m || (m[1] === '' && m[2] === '')) return null;
  var start, end;
  if (m[1] === '') {                       // suffix range: last N bytes
    var n = parseInt(m[2], 10);
    if (!n) return { unsatisfiable: true };
    start = Math.max(0, size - n);
    end = size - 1;
  } else {
    start = parseInt(m[1], 10);
    end = m[2] === '' ? size - 1 : Math.min(parseInt(m[2], 10), size - 1);
  }
  if (start >= size || start > end) return { unsatisfiable: true };
  return { start: start, end: end };
}

async function fromCache(request) {
  var cache = await caches.open(CACHE);
  var hit = await cache.match(request.url, { ignoreSearch: false, ignoreVary: true });
  if (!hit) return fetch(request);

  var range = request.headers.get('range');
  if (!range || request.method === 'HEAD') {
    if (request.method === 'HEAD') {
      return new Response(null, { status: 200, headers: hit.headers });
    }
    return hit;
  }
  var buf = await hit.arrayBuffer();
  var r = parseRange(range, buf.byteLength);
  if (!r) return hit;
  if (r.unsatisfiable) {
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + buf.byteLength } });
  }
  var headers = new Headers(hit.headers);
  headers.set('Content-Range', 'bytes ' + r.start + '-' + r.end + '/' + buf.byteLength);
  headers.set('Content-Length', String(r.end - r.start + 1));
  headers.set('Accept-Ranges', 'bytes');
  return new Response(buf.slice(r.start, r.end + 1), { status: 206, statusText: 'Partial Content', headers: headers });
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET' && req.method !== 'HEAD') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(SCOPE_PATH) !== 0) return;
  var rel = url.pathname.slice(SCOPE_PATH.length);
  // Only media the manifest covers; page code and the manifest itself always go to the network/HTTP cache.
  if (rel.indexOf('assets/') !== 0 && !/^favicon\.(png|ico)$/.test(rel) && rel !== 'apple-touch-icon.png') return;
  event.respondWith(fromCache(req).catch(function () { return fetch(req); }));
});
