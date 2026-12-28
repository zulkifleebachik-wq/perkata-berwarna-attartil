#!/usr/bin/env python3
"""QA rujukan ayat pada halaman Ilmu Bahasa (ilmu/).

  python3 qa/rujukan.py [ilmu/.../index.html ...]   # lalai: semua halaman ilmu; kod keluar 1 jika ada RALAT

Menyemak tiga perkara terhadap kad ayat di halaman surah:
  1. contoh (.ex)      : setiap kalimah contoh mesti ada dalam ayat yang dilabel
  2. kad (.words+.ref) : setiap kalimah kad mesti ada dalam ayat yang dilabel
  3. pautan berlabel   : nombor ayat pada label mesti sama dengan ayat yang dibuka
Kalimah dibandingkan utuh bersama barisnya. Tidak menyemak: sama ada huraian memang tentang kalimah itu,
nukilan ulama atau terjemahan. Itu tugas ATV (baca contoh DAN kotak yang dipautkan).
Pautan "Baca kotak" boleh menuju ayat lain dalam surah yang sama (tempat kotak diletakkan),
tetapi ayat sasarannya mesti wujud.
"""
import glob, html, os, re, sys, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
REF = re.compile(r'(\d{1,3}):(\d{1,3})(?:\s*[–-]\s*(\d{1,3}))?((?:\s*(?:,|dan|and|&amp;|&)\s*\d{1,3}(?![:\d]))*)')
SEC = re.compile(r'<section class="ay" id="a(\d+)"[^>]*>(.*?)</section>', re.S)
AR = re.compile(r'<p class="ar[^"]*"[^>]*>(.*?)</p>', re.S)
OVL = re.compile(r'<span class="(?:cwo|sjo)[^"]*"[^>]*>[^<]*</span>')
TAG = re.compile(r'<[^>]+>')


def teks(h):
    return re.sub(r'\s+', ' ', html.unescape(TAG.sub('', h))).strip()


TANWIN = str.maketrans({'\u0656': '\u064d', '\u0657': '\u064b', '\u065e': '\u064c'})


def kalimah(t):
    """Senarai kalimah berbaris: tanda waqf, tatwil dan kod tanwin mushaf diselaraskan sahaja."""
    t = unicodedata.normalize('NFD', teks(OVL.sub('', t))).translate(TANWIN)
    t = re.sub('[\u0640\u06d6-\u06dc\u06de\u06e9\u200b-\u200f\u00a0]', '', t)
    t = re.sub('[^\u0621-\u065f\u0670\u0671\u06df-\u06ed\\s]', ' ', t)
    out = []
    for w in t.split():
        # susunan tanda pada satu huruf tidak dikira; syaddah idgham di awal kalimah diabaikan
        g = re.findall('[\u0621-\u064a\u0671][^\u0621-\u064a\u0671]*', w)
        g = [x[0] + ''.join(sorted(x[1:])) for x in g]
        if g: g[0] = g[0].replace('\u0651', '')
        out.append(''.join(g))
    return [w for w in out if w]


def indeks():
    ayat, lokasi = {}, {}
    for f in glob.glob('**/index.html', recursive=True):
        if f.startswith(('ilmu/', 'qa/')):
            continue
        s = open(f, encoding='utf8').read()
        m = re.search(r'Surah ke-(\d+)', s)
        if not m:
            continue
        for a, b in SEC.findall(s):
            k = (int(m[1]), int(a))
            ayat[k] = [w for x in AR.findall(b.split('<p class="tr"')[0]) for w in kalimah(x)]
            lokasi[(os.path.dirname(f), int(a))] = k
    return ayat, lokasi


def julat(t):
    """'83:9 dan 20' -> {(83,9),(83,20)}; '86:5–6' -> {(86,5),(86,6)}"""
    out = set()
    for su, a, z, lagi in REF.findall(teks(t)):
        out |= {(int(su), i) for i in range(int(a), int(z or a) + 1)}
        out |= {(int(su), int(x)) for x in re.findall(r'\d+', lagi)}
    return out


def tiada(kal, rs, ayat):
    """Setiap frasa (dipisah «…») mesti ada utuh dan berturutan dalam satu ayat yang dilabel."""
    for fr in re.split('…|\\.\\.\\.', teks(OVL.sub('', kal))):
        f = kalimah(fr)
        if f and not any(f == a[i:i + len(f)] for a in (ayat.get(r, []) for r in rs) for i in range(len(a))):
            return True
    return False


def sasaran(p, h, a, lokasi):
    """Ayat sebenar yang dibuka oleh pautan, atau None jika tiada."""
    d = re.sub(r'^https?://[^/]+/', '', h) if h.startswith('http') else os.path.join(os.path.dirname(p), h)
    return lokasi.get((os.path.normpath(d), int(a)))


def main(args):
    ayat, lokasi = indeks()
    if len(ayat) != 6236:
        print(f'RALAT indeks: {len(ayat)} ayat, sepatutnya 6236'); return 1
    ral, tanpa, n = [], [], [0, 0, 0]
    for p in args or sorted(glob.glob('ilmu/**/*.html', recursive=True)):
        s = open(p, encoding='utf8').read()
        for e in re.findall(r'<div class="ex[^"]*">(.*?)</div>', s, re.S):
            r = re.search(r'<span class="(?:ref|rf)">(.*?)</span>\s*(?:—|–|<b>|<a)', e, re.S)
            q = re.search(r'class="tb-q"[^>]*>(.*)</span>\s*$', re.sub(r'(</span>)\s*</span>\s*$', r'\1', e[:r.start()]), re.S) if r else None
            rs = julat(r[1]) if r else set()
            if not rs:
                ral.append((p, 'contoh tanpa rujukan ayat (tidak dapat disemak)', teks(e)[:60])); continue
            surah = {x[0] for x in rs}
            for h, a in re.findall(r'<a[^>]*href="([^"#]*)#a(\d+)', e[r.end():]):
                k = sasaran(p, h, a, lokasi)
                if not k or k[0] not in surah: ral.append((p, 'Baca kotak', f'{h}#a{a} -> {k}', teks(r[1])))
            if not q:
                tanpa.append((p, teks(r[1])))
            if q:
                n[0] += 1
                t = tiada(q[1], rs, ayat)
                if t: ral.append((p, 'contoh', teks(q[1]), teks(r[1])))
        for w, r in re.findall(r'<div class="words[^"]*"[^>]*>(.*?)</div></div>\s*<p class="ref">(.*?)</p>', s, re.S):
            rs = julat(r)
            if rs:
                n[1] += 1
                w = re.sub(r'<div class="w gh".*?(?=<div class="w|$)', ' … ', w, flags=re.S)  # kata tersirat, bukan lafaz ayat
                k = ' … '.join(' '.join(AR.findall(x)) for x in w.split(' … '))
                if tiada(k, rs, ayat): ral.append((p, 'kad', teks(k), teks(r)))
        for h, a, t in re.findall(r'<a[^>]*href="([^"#]*)#a(\d+)(?:-[a-z]+)?"[^>]*>(.*?)</a>', s, re.S):
            rs = julat(t)
            if not rs or (h.startswith('http') and 'attartil' not in h):
                continue
            n[2] += 1
            k = sasaran(p, h, a, lokasi)
            if k not in rs: ral.append((p, 'pautan', f'{h}#a{a} -> {k}', teks(t)))
    for r in tanpa: print('NOTA contoh tanpa kalimah Arab', *r, sep=' | ')
    for r in ral: print('RALAT', *r, sep=' | ')
    print(f'Disemak: {n[0]} contoh, {n[1]} kad, {n[2]} pautan berlabel. RALAT: {len(ral)}')
    return 1 if ral else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
