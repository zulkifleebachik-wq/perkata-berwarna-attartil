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

  var KEY = 'pb-nav-resume';

  // Halaman surah: simpan ayat terakhir yang dibaca (dalam telefon pengguna sahaja).
  var ay = document.querySelectorAll('section.ay[id^="a"]');
  var crumb = document.querySelector('.nv-crumb');
  if (ay.length && crumb) {
    var name = crumb.getAttribute('data-surah') || '';
    var timer = null;
    var save = function () {
      var lg = document.querySelector('.legend');
      var top = lg ? lg.getBoundingClientRect().bottom : 0;
      var cur = null;
      for (var i = 0; i < ay.length; i++) {
        if (ay[i].getBoundingClientRect().bottom > top + 40) { cur = ay[i]; break; }
      }
      if (!cur) return;
      try {
        localStorage.setItem(KEY, JSON.stringify({
          p: location.pathname, a: cur.id, n: name, v: cur.id.slice(1), t: Date.now()
        }));
      } catch (x) {}
    };
    window.addEventListener('scroll', function () { clearTimeout(timer); timer = setTimeout(save, 700); }, { passive: true });
    setTimeout(save, 2500);
  }

  // Laman Utama: kad "Sambung bacaan".
  var slot = document.getElementById('nv-resume');
  if (slot) {
    try {
      var d = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (d && d.p && /^\/[a-z0-9-]+\/([0-9]+-[0-9]+\/)?$/.test(d.p) && /^a[0-9]+$/.test(d.a)) {
        var a = document.createElement('a');
        a.className = 'nv-resume';
        a.href = d.p + '#' + d.a;
        var nm = document.createElement('b');
        nm.textContent = 'Surah ' + String(d.n || '').slice(0, 40) + ' · ';
        var lm = document.createElement('span'); lm.className = 'lm'; lm.textContent = 'ayat ' + d.v;
        var le = document.createElement('span'); le.className = 'le'; le.lang = 'en'; le.textContent = 'verse ' + d.v;
        nm.appendChild(lm); nm.appendChild(le);
        a.innerHTML = '<span class="nv-r1">▶ <span class="lm">Sambung bacaan terakhir</span><span class="le" lang="en">Continue where you left off</span></span>';
        a.appendChild(nm);
        slot.appendChild(a);
        slot.hidden = false;
      }
    } catch (x) {}
  }
})();
