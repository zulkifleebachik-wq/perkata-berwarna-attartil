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
  // Keputusan UZB 22 Dis 2026: butang ini DISEMBUNYIKAN apabila ia hanya akan berganda
  // dengan 🏠 — iaitu bila halaman sebelum ialah Laman Utama, atau halaman dibuka terus
  // (WhatsApp / taip URL / tab baharu). Tanpa JavaScript ia kekal kelihatan dan ke Laman Utama.
  function backIsUseful() {
    if (!fromThisSite() || history.length <= 1) return false;
    try { var p = new URL(document.referrer).pathname; if (p === '/' || p === '/index.html') return false; } catch (e) { return false; }
    return true;
  }
  function updateBack() {
    var els = document.querySelectorAll('.nv-back'), show = backIsUseful();
    for (var i = 0; i < els.length; i++) els[i].style.display = show ? '' : 'none';
  }
  updateBack();
  window.addEventListener('pageshow', updateBack);

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var b = t.closest('.nv-back');
    if (b) {
      if (fromThisSite() && history.length > 1) { e.preventDefault(); history.back(); }
      return;
    }
    // Lompatan dalam halaman yang sama (Pilih ayat, isi kandungan Ilmu): jangan tambah
    // langkah baharu dalam sejarah, supaya ← Kembali sentiasa berundur ikut urutan HALAMAN.
    var h = t.closest('a[href^="#"]');
    if (h && !h.closest('.nv-top') && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      var id = decodeURIComponent((h.getAttribute('href') || '').slice(1));
      if (id && document.getElementById(id)) {
        e.preventDefault();
        location.replace('#' + id);
        return;
      }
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
  var ILMU_RE = /^\/ilmu\/([a-z0-9-]+\/)*$/;
  function okEntry(d) { return d && ((PATH_RE.test(d.p) && /^a[0-9]+$/.test(d.a)) || (d.k === 'i' && ILMU_RE.test(d.p) && /^[A-Za-z0-9_-]*$/.test(d.a || ''))); }
  function pushRecent(d) {
    try {
      var r = loadRecent().filter(function (e) { return e.p !== d.p; });
      r.unshift(d);
      localStorage.setItem(RKEY, JSON.stringify(r.slice(0, 3)));
    } catch (x) {}
  }

  function loadRecent() {
    try {
      var r = JSON.parse(localStorage.getItem(RKEY) || '[]');
      if (!Array.isArray(r)) r = [];
      r = r.filter(okEntry);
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
    var cm = (crumb.textContent || '').match(/([0-9]+)–([0-9]+)/);
    var part = pm ? pm[1] + '–' + pm[2] : (cm ? cm[1] + '–' + cm[2] : '');
    var timer = null;
    var save = function () {
      var lg = document.querySelector('.legend');
      var top = lg ? lg.getBoundingClientRect().bottom : 0;
      var cur = null;
      for (var i = 0; i < ay.length; i++) {
        if (ay[i].getBoundingClientRect().bottom > top + 120) { cur = ay[i]; break; }
      }
      if (!cur) return;
      var d = { p: location.pathname, a: cur.id, n: name, v: cur.id.slice(1), r: part, t: Date.now() };
      try {
        localStorage.setItem(KEY, JSON.stringify(d));
      } catch (x) {}
      pushRecent(d);
    };
    window.addEventListener('scroll', function () { clearTimeout(timer); timer = setTimeout(save, 700); }, { passive: true });
    window.addEventListener('pagehide', save);
    setTimeout(save, 2500);
  }

  // Halaman Ilmu Bahasa: simpan tajuk dan bahagian yang sedang dibaca.
  var ic = document.querySelector('.nv-icrumb');
  if (ic && ILMU_RE.test(location.pathname)) {
    var ititle = ic.getAttribute('data-title') || document.title.split(' · ')[0];
    var secs = Array.prototype.filter.call(document.querySelectorAll('.pg [id]'), function (e) {
      return e.tagName !== 'INPUT' && /^[A-Za-z0-9_-]+$/.test(e.id);
    });
    var itimer = null;
    var isave = function () {
      var bar = document.querySelector('.bar');
      var top = bar ? bar.getBoundingClientRect().bottom : 0;
      var cur = '';
      for (var i = 0; i < secs.length; i++) {
        if (secs[i].getBoundingClientRect().top <= top + 60) cur = secs[i].id; else break;
      }
      pushRecent({ k: 'i', p: location.pathname, a: cur, n: ititle, t: Date.now() });
    };
    window.addEventListener('scroll', function () { clearTimeout(itimer); itimer = setTimeout(isave, 700); }, { passive: true });
    window.addEventListener('pagehide', isave);
    setTimeout(isave, 2500);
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
    return (d.k === 'i' ? '📘 ' : 'Surah ') + String(d.n || '').slice(0, 50);
  }
  function href(d) { return d.p + (d.a ? '#' + d.a : ''); }

  // Laman Utama: (B) jalur "Kembali ke bacaan tadi" + (A) "Bacaan terkini".
  var slot = document.getElementById('nv-resume');
  // Halaman yang baru ditinggalkan (sessionStorage): betul juga bila pengguna kembali
  // ke Laman Utama dengan butang Kembali (laman dipulihkan dari cache, referrer lama).
  function pill(d, cls, ms, en) {
    var a = el('a', 'nv-pill ' + cls);
    a.href = href(d);
    var t = el('span', 'nv-ptag'); bi(t, ms, en);
    a.appendChild(t);
    var nm = (d.k === 'i' ? '📘 ' : '') + String(d.n || '').slice(0, 28);
    // Nama huruf dengan tanda sukun Madinah (contoh: "Qad قَدۡ") perlu fon Mushaf; fon biasa memaparkan kotak kosong.
    var m = /^(.*?)([\u0600-\u06ff]*[\u06e1\u0656\u0657\u065e][\u0600-\u06ff]*)$/.exec(nm);
    if (m) {
      var w = el('span', '', m[1]), ar = el('bdi', '', m[2]);
      ar.lang = 'ar'; ar.dir = 'rtl'; ar.style.fontFamily = "'KFGQPC Hafs','Amiri Quran',serif";
      w.appendChild(ar); a.appendChild(w);
    } else a.appendChild(document.createTextNode(nm));
    if (d.k !== 'i') { var v = el('span', 'nv-pv'); bi(v, 'ayat ' + d.v, 'verse ' + d.v); a.appendChild(v); }
    return a;
  }
  function renderHome() {
    if (!slot) return;
    while (slot.firstChild) slot.removeChild(slot.firstChild);
    slot.hidden = true;
    var rec = loadRecent();
    if (!rec.length) return;
    // Baris kecil (keputusan UZB 22 Dis 2026): bacaan terakhir + sebelum itu.
    var row = el('div', 'nv-pills');
    var lab = el('span', 'nv-plab'); bi(lab, 'Sambung bacaan:', 'Continue reading:');
    row.appendChild(lab);
    row.appendChild(pill(rec[0], 'nv-p1', 'Terakhir', 'Last'));
    if (rec.length > 1) row.appendChild(pill(rec[1], 'nv-p2', 'Sebelumnya', 'Before'));
    slot.appendChild(row);
    slot.hidden = false;
  }
  if (slot) {
    renderHome();
    // Dipulihkan dari cache (butang Kembali): lukis semula dengan bacaan terkini.
    window.addEventListener('pageshow', function (ev) { if (ev.persisted) renderHome(); });
    try { sessionStorage.removeItem('pb-nav-from'); } catch (x) {}
    window.addEventListener('pagehide', function () { try { sessionStorage.removeItem('pb-nav-from'); } catch (x) {} });
  } else if (crumb || ic) {
    // Halaman surah / Ilmu: catat bahawa pengguna meninggalkan halaman ini.
    window.addEventListener('pagehide', function () {
      try { sessionStorage.setItem('pb-nav-from', location.pathname); } catch (x) {}
    });
  }
})();

/* "Tafsir & nota" setiap ayat: jika ayat itu hanya ada satu kotak, buka terus */
(function(){document.addEventListener('change',function(e){var x=e.target;if(!x.classList||!x.classList.contains('ax'))return;var s=x.closest('section.ay');if(!s)return;var d=s.querySelectorAll(':scope > details.nn, :scope > details.tb');if(d.length===1)d[0].open=x.checked;var h=false;try{h=CSS.supports('selector(:has(*))')}catch(_){}if(!h&&x.checked&&d.length&&d[0].scrollIntoView)try{d[0].scrollIntoView({block:'center',behavior:'smooth'})}catch(_){}});})();

(function(){document.addEventListener('click',function(e){var a=e.target&&e.target.closest?e.target.closest('a.wd'):null;if(!a)return;var d=document.getElementById((a.getAttribute('href')||'').slice(1));if(!d)return;e.preventDefault();e.stopPropagation();if(d.open&&d._wd===a){d.open=false;d.classList.remove('wd-on');d._wd=null;return}d._wd=a;d.classList.add('wd-on');d.open=true;try{var b=document.querySelector('.legend'),o=(b?b.getBoundingClientRect().bottom:0)+10,y=(d.querySelector('summary')||d).getBoundingClientRect().top;window.scrollTo({top:Math.max(0,window.pageYOffset+y-o),behavior:Math.abs(y-o)>1200?'auto':'smooth'})}catch(_){try{d.scrollIntoView()}catch(x){}}},true);})();

/* Pautan terus ke kotak (#a17-kt, #a14-lb …): buka kotak itu dan letakkan tajuknya di bawah bar atas */
(function(){var pergi=false;function kotak(){try{var h=decodeURIComponent(location.hash.slice(1)),d=h&&document.getElementById(h);return d&&d.matches('details.tb')?d:null}catch(x){return null}}function letak(d){var b=document.querySelector('.legend'),o=(b?b.offsetHeight+(parseFloat(getComputedStyle(b).top)||0):0)+10,y=(d.querySelector('summary')||d).getBoundingClientRect().top;window.scrollTo({top:Math.max(0,window.pageYOffset+y-o),behavior:'instant'})}function buka(){var d=kotak();if(!d)return;d.open=true;pergi=false;letak(d);requestAnimationFrame(function(){if(!pergi)letak(d)});if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){if(!pergi)letak(d)});if(document.readyState!=='complete')window.addEventListener('load',function(){setTimeout(function(){if(!pergi)letak(d)},0)},{once:true})}['wheel','touchstart','keydown','mousedown'].forEach(function(n){window.addEventListener(n,function(){pergi=true},{passive:true})});var nav=null;try{nav=performance.getEntriesByType('navigation')[0]}catch(x){}if(!(nav&&(nav.type==='back_forward'||nav.type==='reload')))buka();window.addEventListener('hashchange',buka)})();

/* Kekalkan bahasa dari halaman ilmu ke halaman surah (keputusan UZB 29 Dis 2026): halaman ilmu dibuka dalam BM; apabila pautan diklik, bahasa yang sedang dibaca disimpan */
(function(){if(location.pathname.indexOf('/ilmu/')<0)return;var en=document.getElementById('lg-en'),ms=document.getElementById('lg-ms');if(!en||!ms)return;function simpan(e){if(e.type==='auxclick'&&e.button!==1)return;var a=e.target&&e.target.closest?e.target.closest('a[href]'):null;if(!a||a.origin!==location.origin||a.pathname===location.pathname)return;try{localStorage.setItem('yq-lang2',en.checked?'en':'ms')}catch(x){}}document.addEventListener('click',simpan,true);document.addEventListener('auxclick',simpan,true);window.addEventListener('pageshow',function(){try{var L=localStorage.getItem('yq-lang2');if(L==='en')en.checked=true;else if(L==='ms')ms.checked=true}catch(x){}})})();
// Tukar BM/EN atau Akar kata: kekalkan tempat bacaan. Panjang halaman berubah, maka tanpa ini halaman melompat jauh (iPhone).
(function () {
  var S = '.w,.ex,.note,.nnb,p,li,h1,h2,h3,h4,summary,td,th,.card,section.ay', T = null, akhir = null;
  function bar(l) {
    for (var x = l; x && x !== document.body; x = x.parentElement) {
      var p = getComputedStyle(x).position;
      if (p === 'sticky' || p === 'fixed') { var r = x.getBoundingClientRect(); return r.top < 2 ? Math.max(0, r.bottom) : 0; }
    }
    return 0;
  }
  // Isi kotak <details> yang tertutup masih melaporkan ukuran walaupun tidak kelihatan.
  function tutup(e) {
    for (var d = e.closest('details:not([open])'); d; d = d.parentElement && d.parentElement.closest('details:not([open])')) {
      var m = d.querySelector('summary'); if (!m || !m.contains(e)) return true;
    }
    return false;
  }
  // Calon sauh: unsur yang wujud dalam kedua-dua bahasa dan kelihatan di bawah bar.
  function cari(l) {
    var b = bar(l), H = window.innerHeight, a = document.querySelectorAll(S), dalam = [], lintas = [], i, r, c;
    for (i = 0; i < a.length; i++) {
      r = a[i].getBoundingClientRect();
      if (r.height < 1 || r.bottom <= b + 4 || r.top >= H || a[i].closest('.lm,.le') || l.parentElement.contains(a[i]) || tutup(a[i])) continue;
      c = { e: a[i], t: r.top - b, h: r.height };
      if (r.top >= b) { if (dalam.length < 4) dalam.push(c); } else lintas.push(c);
    }
    lintas.sort(function (x, y) { return x.h - y.h; });
    var dekat = dalam.filter(function (x) { return x.t < (H - b) * 0.5; });
    return { l: l, c: dekat.concat(lintas, dalam) };
  }
  function betulkan(s) {
    var b = bar(s.l), h = document.documentElement, i, c, r, d;
    for (i = 0; i < s.c.length; i++) { c = s.c[i]; r = c.e.getBoundingClientRect(); if (r.height >= 1) break; }
    if (i === s.c.length) return;
    d = r.top - b - (c.t < 0 ? c.t * r.height / c.h : c.t);
    if (Math.abs(d) < 1) return;
    var o = h.style.scrollBehavior; h.style.scrollBehavior = 'auto'; window.scrollBy(0, d); h.style.scrollBehavior = o;
  }
  // Sauh lama hanya diguna semula jika susunan halaman belum berubah (contoh: Akar kata, saiz teks, kotak nota).
  function ukur(s) {
    for (var i = 0; i < s.c.length; i++) { var r = s.c[i].e.getBoundingClientRect(); if (r.height >= 1) return { t: r.top, h: r.height }; }
    return null;
  }
  function tetap(a) { var q = ukur(a.s); return !!q && !!a.q && Math.abs(q.t - a.q.t) < 2 && Math.abs(q.h - a.q.h) < 2; }
  function sedia(l) {
    try {
      if ((window.scrollY || 0) < 5) { T = null; return; }
      // Tukar berulang kali tanpa menatal: guna sauh yang sama supaya tidak hanyut.
      T = akhir && Math.abs(window.scrollY - akhir.y) < 2 && tetap(akhir) ? akhir.s : cari(l);
    } catch (x) { T = null; }
  }
  // Tekanan butang saiz teks sudah dijaga oleh skrip halaman; di sini hanya papan kekunci bagi saiz teks.
  // Benar hanya jika skrip halaman surah akan menjaga tekanan saiz teks (ada ayat pada atau di bawah bar).
  function ayPegang() {
    var g = document.querySelector('.legend'), b = g ? g.getBoundingClientRect().bottom : 0, a = document.querySelectorAll('.ay'), i, r;
    for (i = 0; i < a.length; i++) { r = a[i].getBoundingClientRect(); if (r.bottom > b) return i > 0 || r.top <= b; }
    return false;
  }
  document.addEventListener('click', function (v) {
    var l = v.target && v.target.closest ? v.target.closest('label[for="lg-ms"],label[for="lg-en"],label[for="rt"],label[for^="fs-"]') : null;
    // Di dalam ayat, skrip halaman yang menjaga; sebelum ayat pertama, selepas ayat terakhir dan di Laman Utama, skrip ini.
    if (l && /^fs-/.test(l.htmlFor) && ayPegang()) { T = null; return; }
    if (l) { var i = document.getElementById(l.htmlFor); if (i && (i.id === 'rt' || !i.checked)) sedia(l); }
  }, true);
  // Papan kekunci: anak panah atau ruang pada butang bahasa dan saiz teks, ruang pada Akar kata.
  document.addEventListener('keydown', function (v) {
    var x = v.target;
    if (x && ((x.name === 'lg' || /^fs-/.test(x.id)) && /^Arrow|^ $/.test(v.key) || x.id === 'rt' && v.key === ' ')) { var l = document.querySelector('label[for="' + x.id + '"]'); if (l) sedia(l); }
  }, true);
  document.addEventListener('change', function (v) {
    if (!v.target || v.target.name !== 'lg' && !/^(rt|fs-[sml])$/.test(v.target.id) || !T) return;
    var s = T, h = document.documentElement, henti = false; T = null;
    function tamat() { henti = true; }
    function satu() { if (henti) return; try { betulkan(s); akhir = { s: s, y: window.scrollY, q: ukur(s) }; } catch (x) {} }
    ['touchstart', 'wheel', 'keydown'].forEach(function (k) { window.addEventListener(k, tamat, { passive: true, once: true }); });
    h.style.overflowAnchor = 'none';
    satu();
    requestAnimationFrame(function () { satu(); requestAnimationFrame(satu); });
    setTimeout(satu, 120);
    setTimeout(function () { satu(); h.style.overflowAnchor = ''; ['touchstart', 'wheel', 'keydown'].forEach(function (k) { window.removeEventListener(k, tamat); }); }, 350);
  });
})();
