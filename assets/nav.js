/* Navigasi Kembali · E-Quran Perkata Berwarna (AtTartil QI)
   Lapisan tambahan sahaja: tanpa JavaScript, butang "← Kembali" tetap ke Laman Utama
   dan butang ↑ tetap ke atas halaman. */
(function () {
  var ORIGIN = location.origin;

  function fromThisSite() {
    try { return !!document.referrer && new URL(document.referrer).origin === ORIGIN; }
    catch (e) { return false; }
  }

  // ← Kembali: undur satu langkah jika pengguna datang dari laman ini sendiri,
  // jika tidak (contoh: dibuka dari WhatsApp), terus ke Laman Utama (href asal).
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var b = t.closest('.nv-back');
    if (b) {
      if (fromThisSite() && history.length > 1) { e.preventDefault(); history.back(); }
      return;
    }
    if (t.closest('.nv-up') || t.closest('.nv-top')) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  // Butang ↑ hanya muncul selepas pengguna menatal ke bawah.
  var up = document.querySelector('.nv-up');
  if (up) {
    var f = function () { up.classList.toggle('nv-hide', (window.scrollY || 0) < 600); };
    window.addEventListener('scroll', f, { passive: true });
    f();
  }

  var KEY = 'pb-nav-resume';   // ayat terakhir (lama, dikekalkan)
  var RKEY = 'pb-nav-recent';  // 3 halaman terakhir dibaca
  var PATH_RE = /^\/[a-z0-9-]+\/([0-9]+-[0-9]+\/)?$/;

  function loadRecent() {
    try {
      var r = JSON.parse(localStorage.getItem(RKEY) || '[]');
      if (!Array.isArray(r)) r = [];
      r = r.filter(function (d) { return d && PATH_RE.test(d.p) && /^a[0-9]+$/.test(d.a); });
      if (!r.length) {
        var o = JSON.parse(localStorage.getItem(KEY) || 'null');
        if (o && PATH_RE.test(o.p) && /^a[0-9]+$/.test(o.a)) r = [o];
      }
      return r.slice(0, 3);
    } catch (x) { return []; }
  }

  // Halaman surah: simpan ayat yang sedang dibaca (dalam telefon pengguna sahaja).
  var ay = document.querySelectorAll('section.ay[id^="a"]');
  var crumb = document.querySelector('.nv-crumb');
  if (ay.length && crumb) {
    var name = crumb.getAttribute('data-surah') || '';
    var pm = location.pathname.match(/\/([0-9]+)-([0-9]+)\/$/);
    var part = pm ? pm[1] + '–' + pm[2] : '';
    var timer = null;
    var save = function () {
      var lg = document.querySelector('.legend');
      var top = lg ? lg.getBoundingClientRect().bottom : 0;
      var cur = null;
      for (var i = 0; i < ay.length; i++) {
        if (ay[i].getBoundingClientRect().bottom > top + 40) { cur = ay[i]; break; }
      }
      if (!cur) return;
      var d = { p: location.pathname, a: cur.id, n: name, v: cur.id.slice(1), r: part, t: Date.now() };
      try {
        localStorage.setItem(KEY, JSON.stringify(d));
        var r = loadRecent().filter(function (e) { return e.p !== d.p; });
        r.unshift(d);
        localStorage.setItem(RKEY, JSON.stringify(r.slice(0, 3)));
      } catch (x) {}
    };
    window.addEventListener('scroll', function () { clearTimeout(timer); timer = setTimeout(save, 700); }, { passive: true });
    window.addEventListener('pagehide', save);
    setTimeout(save, 2500);
  }

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function bi(parent, ms, en) {
    var a = el('span', 'lm', ms), b = el('span', 'le', en);
    b.lang = 'en';
    parent.appendChild(a); parent.appendChild(b);
  }
  function label(d) {
    return 'Surah ' + String(d.n || '').slice(0, 40);
  }

  // Laman Utama: (B) jalur "Kembali ke bacaan tadi" + (A) "Bacaan terkini".
  var slot = document.getElementById('nv-resume');
  if (slot) {
    var rec = loadRecent();
    var shown = false;
    // B: hanya jika pengguna baru datang dari halaman surah laman ini.
    try {
      if (fromThisSite()) {
        var ref = new URL(document.referrer).pathname;
        var hit = null;
        for (var i = 0; i < rec.length; i++) if (rec[i].p === ref) { hit = rec[i]; break; }
        if (hit) {
          var b = el('a', 'nv-backbar');
          b.href = hit.p + '#' + hit.a;
          var t1 = el('span', 'nv-bb1'); bi(t1, '↩ Kembali ke bacaan tadi', '↩ Back to what you were reading');
          var t2 = el('b'); t2.appendChild(document.createTextNode(label(hit) + ' · '));
          bi(t2, 'ayat ' + hit.v, 'verse ' + hit.v);
          b.appendChild(t1); b.appendChild(t2);
          slot.appendChild(b); shown = true;
        }
      }
    } catch (x) {}
    // A: senarai 3 bacaan terkini.
    if (rec.length) {
      var box = el('div', 'nv-recent');
      var h = el('div', 'nv-rh'); bi(h, '📖 Bacaan terkini', '📖 Recently read');
      box.appendChild(h);
      rec.forEach(function (d, i) {
        var a = el('a', 'nv-ri' + (i === 0 ? ' nv-r0' : ''));
        a.href = d.p + '#' + d.a;
        var nm = el('span', 'nv-rn', (i === 0 ? '▶ ' : '') + label(d));
        var sub = el('span', 'nv-rs');
        bi(sub, (d.r ? 'Ayat ' + d.r + ' · ' : '') + 'sampai ayat ' + d.v, (d.r ? 'Verses ' + d.r + ' · ' : '') + 'at verse ' + d.v);
        a.appendChild(nm); a.appendChild(sub);
        box.appendChild(a);
      });
      slot.appendChild(box); shown = true;
    }
    if (shown) slot.hidden = false;
  }
})();
