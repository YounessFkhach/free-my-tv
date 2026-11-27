/* Wallpaper slideshow: curated 16:9 UHD photography from Bing Daily (via Peapix,
   CORS-friendly, fast CDN) plus Wallhaven 16:9 landscape toplist on Tizen TV.
   Cached and accumulated in localStorage (up to 40 photos) for instant startup,
   pauses when hidden to save CPU/RAM, and shared with the photos screensaver. */
var Wallpaper = (function () {
  'use strict';
  var A = document.getElementById('wpA'), B = document.getElementById('wpB');
  var list = [], idx = 0, front = A, SHOW_MS = (typeof Prefs !== 'undefined' ? Prefs.bgDuration() : 30) * 1000, started = false, timer = 0;
  var CACHE_KEY = 'wp.uhd.v1', MAX_KEEP = 40;

  var FALLBACK = [
    'https://img.peapix.com/7f81acbfd7b84ba5836b41e69e0b9e61_1920.jpg',
    'https://img.peapix.com/06c58a4ac37349dd9caaf311f5f9973a_1920.jpg',
    'https://img.peapix.com/6a438f695896411eb6ee0e891c8edb67_1920.jpg',
    'https://img.peapix.com/be5d49e724a346e1982cb819fe5913b2_1920.jpg'
  ];

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i];
      a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function mergeUnique(fresh, existing) {
    var out = [], seen = {};
    function add(arr) {
      for (var i = 0; arr && i < arr.length && out.length < MAX_KEEP; i++) {
        var u = arr[i];
        if (typeof u === 'string' && u.indexOf('http') === 0 && !seen[u]) {
          seen[u] = true;
          out.push(u);
        }
      }
    }
    add(fresh);
    add(existing);
    return out;
  }

  function show(url) {
    if (!A || !B) return;
    var next = front === A ? B : A, img = new Image();
    img.onload = function () {
      next.style.backgroundImage = 'url("' + url + '")';
      next.className = 'wp on';
      front.className = 'wp';
      front = next;
    };
    img.onerror = function () { if (!document.hidden) step(); };
    img.src = url;
  }

  function step() {
    if (!list.length || document.hidden) return;
    idx = (idx + 1) % list.length;
    show(list[idx]);
  }

  function arm() {
    clearInterval(timer);
    timer = setInterval(step, SHOW_MS);
  }

  function start(urls) {
    if (started || !urls || !urls.length) return;
    started = true;
    list = shuffle(urls.slice());
    idx = 0;
    show(list[0]);
    if (!document.hidden) arm();
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { clearInterval(timer); timer = 0; }
    else if (started) arm();
  });

  var cached = null;
  try { cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); } catch (e) {}
  start(cached && cached.length ? cached : FALLBACK);

  function fetchJson(url, done) {
    try {
      var x = new XMLHttpRequest(), over = false;
      x.open('GET', url, true);
      x.timeout = 12000;
      x.onreadystatechange = function () {
        if (x.readyState !== 4 || over) return;
        over = true;
        if (x.status !== 200) { done(null); return; }
        try { done(JSON.parse(x.responseText)); } catch (e) { done(null); }
      };
      x.ontimeout = x.onerror = function () { if (!over) { over = true; done(null); } };
      x.send();
    } catch (e) { done(null); }
  }

  // Refresh curated Bing UHD feeds (+ Wallhaven 16:9 landscape toplist on Tizen) after boot settles.
  setTimeout(function () {
    var fresh = [], pending = 2;
    var isTizen = typeof TV !== 'undefined' && TV.name === 'tizen';
    if (isTizen) pending++;

    function finish() {
      if (--pending > 0) return;
      if (!fresh.length) return;
      var merged = mergeUnique(fresh, cached || []);
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(merged)); } catch (e) {}
      list = shuffle(merged.slice());
      if (!started) start(list);
    }

    ['us', 'jp'].forEach(function (country) {
      fetchJson('https://peapix.com/bing/feed?country=' + country, function (items) {
        if (Array.isArray(items)) {
          for (var i = 0; i < items.length; i++) {
            var u = items[i] && (items[i].fullUrl || items[i].imageUrl);
            if (u) fresh.push(u);
          }
        }
        finish();
      });
    });

    if (isTizen) {
      fetchJson('https://wallhaven.cc/api/v1/search?categories=100&purity=100&atleast=1920x1080&ratios=16x9&sorting=toplist&topRange=1y&q=landscape', function (res) {
        var data = res && res.data;
        if (Array.isArray(data)) {
          for (var i = 0; i < data.length; i++) {
            if (data[i] && data[i].path) fresh.push(data[i].path);
          }
        }
        finish();
      });
    }
  }, 3000);

  return {
    list: function () { return list.length ? list : FALLBACK; },
    setDuration: function (seconds) {
      SHOW_MS = Math.max(5, seconds || 30) * 1000;
      if (started && !document.hidden) arm();
    }
  };
})();
