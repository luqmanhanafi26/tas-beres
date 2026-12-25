/**
 * halaman.js — layar masuk dan halaman Bunda/Ortu: Beranda, Tempel Pesan, Kalender, Checklist Besok, Tagihan,
 * Keluarga & Penerima, Langganan, Lainnya, dan wizard setup 3 langkah. Data hanya lewat Q() (baca) dan T() (tulis).
 */

/* ============================== LAYAR MASUK ============================== */
/** Revisi 1: tombol "Masuk dengan Google" (Google Identity Services). Client ID diambil dari info.publik (diatur admin). */
var Google = {
  _skrip: null,
  cid: function () {
    var lama = ''; try { lama = localStorage.getItem('tb_gcid') || ''; } catch (e) { }
    var segar = API.panggil('info.publik', {}, { diam: true }).then(function (d) { var c = d.google_client_id || ''; try { localStorage.setItem('tb_gcid', c); } catch (e) { } return c; }, function () { return lama; });
    return lama ? Promise.resolve(lama) : segar;
  },
  muatSkrip: function () {
    if (window.google && google.accounts && google.accounts.id) return Promise.resolve();
    if (this._skrip) return this._skrip;
    this._skrip = new Promise(function (ok, gagal) {
      var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = function () { ok(); }; s.onerror = function () { Google._skrip = null; gagal(new Error('Google tidak dapat dimuat.')); };
      document.head.appendChild(s);
    });
    return this._skrip;
  },
  /** Pasang tombol Google di wadah el. mode 'bunda' | 'admin'. */
  pasang: function (el, mode) {
    if (!el) return;
    Google.cid().then(function (cid) {
      if (!cid || !document.body.contains(el)) return;
      return Google.muatSkrip().then(function () {
        google.accounts.id.initialize({ client_id: cid, callback: function (r) { Google.masuk(r.credential, mode); }, ux_mode: 'popup', auto_select: false, cancel_on_tap_outside: true });
        el.hidden = false;
        google.accounts.id.renderButton(el.querySelector('.g-tombol'), { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', locale: 'id', width: Math.min(360, el.clientWidth || 320) });
      });
    }).catch(function () { });
  },
  masuk: function (credential, mode) {
    Muat.mulai();
    return Sesi.masuk('auth.google', { credential: credential, mode: mode }).then(function (r) {
      Muat.selesai();
      if (r && r.perluWa) { Layar._google = r; return Layar.masuk('', r); }
      Layar._google = null; location.hash = mode === 'admin' ? '#/admin' : ''; App.pasang();
    }, function (e) { Muat.selesai(); toast(e.message, 'galat'); });
  }
};
var BLOK_GOOGLE = '<div class="g-blok" hidden><div class="atau"><span>atau</span></div><div class="g-tombol"></div></div>';

var Layar = {
  _google: null,
  masuk: function (wa, g) {
    API.hangatkan('masuk');
    g = g || null; if (!g) Layar._google = null;
    var app = document.getElementById('app');
    app.innerHTML = '<div class="masuk"><div class="kotak"><img class="hero-img" src="img/tas-3d.webp" alt="Ilustrasi tas sekolah 3D" width="170" height="170">' +
      '<span class="pil ungu pita">Tas Beres · Semester Tenang</span><div class="kartu" style="padding:24px"><h1 class="h-lg">' + (g ? 'Satu langkah lagi' : 'Masuk ke Tas Beres') + '</h1>' +
      (g ? '<p class="kecil mt8" style="margin-bottom:18px">Akun Google <b>' + esc(g.email) + '</b> belum terhubung. Masukkan nomor WhatsApp Bunda sekali saja; checklist malam dikirim ke nomor ini.</p>'
        : '<p class="kecil mt8" style="margin-bottom:18px">Sekolah anak beres, tanpa grup WA yang ribut.</p>') +
      '<form id="fWa" novalidate><label class="field"><span>Nomor WhatsApp Bunda</span><div class="input-ikon"><span class="awal">+62</span>' +
      '<input id="wa" name="wa" type="tel" inputmode="numeric" autocomplete="tel" placeholder="812 3456 7890" value="' + esc(wa || '') + '" required></div><span class="galat" id="gWa" hidden></span></label>' +
      '<button class="btn penuh" type="submit">' + ic('whatsapp', 'sm') + ' Kirim Kode ke WhatsApp</button></form>' +
      (g ? '<button type="button" class="btn sekunder penuh mt8" id="batalG">Batal, pakai cara lain</button>'
        : BLOK_GOOGLE + '<div class="atau"><span>mau coba dulu?</span></div><button type="button" class="btn sekunder penuh" id="cobaDemo">' + ic('sparkle', 'sm') + ' Coba Akun Demo Orang Tua</button><p class="cap mt8" style="text-align:center">Langsung coba semua fitur (akun Bunda Rina) tanpa daftar &amp; tanpa nomor WA.</p>') +
      '<p class="cap mt16" style="text-align:center">Bunda memegang salinan lengkap data keluarga di Google Sheet sendiri.</p></div>' +
      '<p class="cap mt16" style="text-align:center"><a href="#/admin-masuk" id="keAdmin">Masuk sebagai tim admin</a>' + (DEMO ? ' · <a href="#" id="demoReset">Atur ulang data demo</a>' : '') + '</p></div></div>';
    var f = document.getElementById('fWa');
    if (DEMO && !wa && !g) document.getElementById('wa').value = '812 8890 4412';
    f.onsubmit = function (e) {
      e.preventDefault();
      var v = document.getElementById('wa').value.replace(/\D/g, ''), gw = document.getElementById('gWa');
      if (!/^(0?8|628)\d{7,12}$/.test(v)) { gw.textContent = 'Nomor WhatsApp tidak valid'; gw.hidden = false; return; }
      gw.hidden = true;
      tombolSibuk(f.querySelector('button'), function () { return T('auth.otpMinta', { wa: v }); }).then(function (r) { Layar.otp(v, r); }, function (e) { gw.textContent = e.message; gw.hidden = false; });
    };
    document.getElementById('keAdmin').onclick = function (e) { e.preventDefault(); Layar.adminMasuk(); };
    var bg = document.getElementById('batalG'); if (bg) bg.onclick = function () { Layar.masuk(); };
    var cd = document.getElementById('cobaDemo'); if (cd) cd.onclick = function () { tombolSibuk(cd, function () { return Demo.masukOrtu(); }).catch(galatKe); };
    var dr = document.getElementById('demoReset'); if (dr) dr.onclick = function (e) { e.preventDefault(); Demo.reset(); };
    if (!g) Google.pasang(app.querySelector('.g-blok'), 'bunda');
  },
  /** Revisi 1: satu kolom kode (bukan 6 kotak) agar isi-otomatis keyboard, tempel, dan hapus di HP berjalan mulus. */
  otp: function (wa, info) {
    var app = document.getElementById('app'), sisa = info.berlaku || 300, bisaTempel = !!(navigator.clipboard && navigator.clipboard.readText && window.isSecureContext);
    app.innerHTML = '<div class="masuk"><div class="kotak"><img class="hero-img" src="img/tas-3d.webp" alt="" width="170" height="170"><div class="kartu" style="padding:24px">' +
      '<h1 class="h-lg">Masukkan Kode 6 Digit</h1><p class="kecil mt8">Kode dikirim ke WhatsApp <b>' + esc(info.wa) + '</b>. Buka WhatsApp, salin kodenya, lalu kembali ke sini.</p>' +
      (info.kode_demo ? '<p class="pil kuning mt8">Mode demo · kode: ' + esc(info.kode_demo) + '</p>' : '') +
      '<form id="fOtp" class="mt16" novalidate><label class="field"><span>Kode dari WhatsApp</span>' +
      '<div class="otp-wrap"><input id="kodeOtp" class="otp-input" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="one-time-code" maxlength="6" placeholder="••••••" aria-label="Kode 6 digit dari WhatsApp" enterkeyhint="done">' +
      (bisaTempel ? '<button type="button" class="btn sekunder kecil" id="tempelKode">' + ic('paste', 'sm') + ' Tempel</button>' : '') + '</div></label>' +
      '<div class="antara mt12"><span class="kecil num" id="timer">Berlaku 05:00</span><button type="button" class="btn sekunder kecil" id="ulang">Kirim ulang</button></div>' +
      '<span class="galat" id="gOtp" hidden></span><button class="btn penuh mt16" type="submit">Verifikasi &amp; Masuk</button>' +
      '<button type="button" class="btn sekunder penuh mt8" id="ganti">Ganti nomor</button></form></div></div></div>';
    var inp = document.getElementById('kodeOtp'), f = document.getElementById('fOtp'), kirim = false;
    function rapikan(v) { return String(v || '').replace(/\D/g, '').slice(0, 6); }
    inp.addEventListener('input', function () { var v = rapikan(inp.value); if (v !== inp.value) inp.value = v; if (v.length === 6) kirimKode(); });
    inp.addEventListener('focus', function () { setTimeout(function () { inp.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 300); });
    var tp = document.getElementById('tempelKode');
    if (tp) tp.onclick = function () { navigator.clipboard.readText().then(function (t) { var m = String(t).match(/\d{6}/); if (!m) return toast('Tidak ada kode 6 digit di papan klip.', 'galat'); inp.value = m[0]; kirimKode(); }, function () { inp.focus(); toast('Tekan lama kolom kode lalu pilih Tempel.', ''); }); };
    if (info.kode_demo) inp.value = info.kode_demo;
    inp.focus();
    var t = setInterval(function () { sisa--; var el = document.getElementById('timer'); if (!el) return clearInterval(t); el.textContent = sisa > 0 ? 'Berlaku ' + String(Math.floor(sisa / 60)).padStart(2, '0') + ':' + String(sisa % 60).padStart(2, '0') : 'Kode kedaluwarsa'; if (sisa <= 0) clearInterval(t); }, 1000);
    document.getElementById('ulang').onclick = function () { tombolSibuk(this, function () { return T('auth.otpMinta', { wa: wa }); }).then(function (r) { clearInterval(t); toast('Kode baru dikirim', 'ok'); Layar.otp(wa, r); }, galatKe); };
    document.getElementById('ganti').onclick = function () { clearInterval(t); Layar.masuk(wa, Layar._google); };
    function kirimKode() {
      var kode = rapikan(inp.value), g = document.getElementById('gOtp');
      if (kode.length !== 6) { g.textContent = 'Kode harus 6 angka.'; g.hidden = false; return; }
      if (kirim) return;
      kirim = true; inp.blur();
      var p = { wa: wa, kode: kode }; if (Layar._google) p.tiket = Layar._google.tiket;
      tombolSibuk(f.querySelector('[type=submit]'), function () { return Sesi.masuk('auth.otpCek', p); }).then(function () {
        clearInterval(t); Layar._google = null; location.hash = ''; App.pasang();
      }, function (er) { kirim = false; g.textContent = er.message; g.hidden = false; inp.value = ''; inp.focus(); });
    }
    f.onsubmit = function (e) { if (e && e.preventDefault) e.preventDefault(); kirimKode(); };
  },
  adminMasuk: function () {
    var app = document.getElementById('app');
    app.innerHTML = '<div class="masuk"><div class="kotak"><div class="kartu" style="padding:24px"><div class="flex"><div class="logo-bulat"><img src="img/tas-3d.webp" alt=""></div><div><h1 class="h-md">Panel Admin</h1><p class="cap">Tim internal Tas Beres</p></div></div>' +
      '<form id="fAdm" class="mt16"><label class="field"><span>Email</span><input class="input" name="email" type="email" autocomplete="username" required></label>' +
      '<label class="field"><span>Sandi</span><input class="input" name="sandi" type="password" autocomplete="current-password" required></label>' +
      '<label class="field"><span>PIN 6 digit</span><input class="input" name="pin" inputmode="numeric" maxlength="6" required></label><span class="galat" id="gAdm" hidden></span>' +
      '<button class="btn penuh" type="submit">Masuk</button>' + BLOK_GOOGLE + (DEMO ? '<button type="button" class="btn sekunder penuh mt8" id="demoAdm">Masuk demo admin (tanpa sandi)</button>' : '') +
      '<button type="button" class="btn sekunder penuh mt8" id="kembali">Kembali</button></form></div></div></div>';
    var f = document.getElementById('fAdm');
    f.onsubmit = function (e) {
      e.preventDefault();
      tombolSibuk(f.querySelector('[type=submit]'), function () { return Sesi.masuk('auth.adminMasuk', bacaForm(f)); }).then(function () { location.hash = '#/admin'; App.pasang(); },
        function (er) { var g = document.getElementById('gAdm'); g.textContent = er.message; g.hidden = false; });
    };
    document.getElementById('kembali').onclick = function () { location.hash = ''; Layar.masuk(); };
    var d = document.getElementById('demoAdm'); if (d) d.onclick = function () { tombolSibuk(d, function () { return Sesi.masuk('demo.tokenAdmin', {}); }).then(function () { location.hash = '#/admin'; App.pasang(); }, galatKe); };
    Google.pasang(app.querySelector('.g-blok'), 'admin');
  }
};

/* ============================== POTONGAN UI ============================== */
function kepalaHal(judul, sub, kanan, kembali) {
  return '<header class="kepala"><div class="kiri">' + (kembali ? '<a class="btn-ikon" href="' + kembali + '" aria-label="Kembali">' + ic('back') + '</a>' : '') +
    '<div><h1 class="h-md">' + judul + '</h1>' + (sub ? '<p class="cap" style="margin:2px 0 0">' + sub + '</p>' : '') + '</div></div>' + (kanan || '') + '</header>';
}
function pilStatus(s) {
  var m = { terkirim: ['mint', 'Terkirim'], terjadwal: ['ungu', 'Terjadwal'], antri: ['kuning', 'Antre'], gagal: ['merah', 'Gagal'], terlambat: ['merah', 'Terlambat'], belum: ['abu', 'Belum disusun'],
    lunas: ['mint', 'Lunas'], lewat: ['merah', 'Lewat'], menunggu_verifikasi: ['kuning', 'Menunggu verifikasi'], ditolak: ['merah', 'Ditolak'],
    aktif: ['mint', 'Aktif'], habis: ['merah', 'Habis'], refund: ['abu', 'Dikembalikan'], dihapus: ['abu', 'Dihapus'], selesai: ['mint', 'Selesai'], baru: ['kuning', 'Baru'] }[s] || ['abu', s];
  return '<span class="pil ' + m[0] + '">' + esc(m[1]) + '</span>';
}
function pilAnak(id) { if (!id) return '<span class="pil ungu">Semua anak</span>'; var w = warnaAnak(id); return '<span class="pil ' + (w === 'mint' ? 'mint' : w === 'kuning' ? 'kuning' : w === 'pink' ? 'pink' : w === 'ungu' ? 'ungu' : 'biru') + '">' + esc(namaAnak(id)) + '</span>'; }
function kosong(teks, aksi) { return '<div class="kosong"><img src="img/tas-3d.webp" alt="" width="96" height="96"><p>' + teks + '</p>' + (aksi || '') + '</div>'; }
function opsiAnak(pilih, denganSemua) {
  return (denganSemua ? '<option value="">Semua anak</option>' : '') + (App.boot.anak || []).map(function (a) { return '<option value="' + a.id + '"' + (a.id === pilih ? ' selected' : '') + '>' + esc(a.nama) + '</option>'; }).join('');
}
function opsiJenis(pilih) { return App.boot.jenis.map(function (j) { return '<option value="' + j.id + '"' + (j.id === pilih ? ' selected' : '') + '>' + esc(j.label) + '</option>'; }).join('') + '<option value="__baru">+ Jenis baru…</option>'; }
/* Revisi 1: jenis agenda kustom per keluarga */
var IKON_JENIS = ['star', 'book', 'music', 'school', 'car', 'bag', 'shirt', 'sun', 'pencil', 'edit', 'wallet', 'event', 'family', 'chat', 'clock', 'calendar'];
function segarkanJenis() { return T('auth.boot', {}, { diam: true }).then(function (b) { Sesi.terapkanBoot(b); }); }
function formJenis(j, selesai, batal) {
  j = j || {}; var ok = false;
  var l = lembar({ judul: j.id ? 'Ubah jenis agenda' : 'Jenis agenda baru', isi: '<form id="fJe"><label class="field"><span>Nama jenis</span><input class="input" name="label" value="' + esc(j.label || '') + '" placeholder="Mengaji / Renang / Posyandu" maxlength="30" required></label>' +
    '<div class="field"><span>Ikon</span><div class="ikon-pilih">' + IKON_JENIS.map(function (x) { return '<label><input type="radio" name="ikon" value="' + x + '"' + ((j.ikon || 'star') === x ? ' checked' : '') + '><span aria-label="' + x + '">' + ic(x) + '</span></label>'; }).join('') + '</div></div>' +
    '<span class="galat" id="gJe" hidden></span></form>',
    kaki: (j.id ? '<button class="btn bahaya" data-hapus>' + ic('trash', 'sm') + '</button>' : '<button class="btn sekunder" data-tutup>Batal</button>') + '<button class="btn" data-ok>Simpan</button>',
    saatTutup: function () { if (!ok && batal) batal(); } });
  var f = l.el.querySelector('#fJe');
  function simpan(e) {
    if (e) e.preventDefault();
    var d = bacaForm(f), g = l.el.querySelector('#gJe'); d.id = j.id; g.hidden = true;
    if (!String(d.label || '').trim()) { g.textContent = 'Nama jenis wajib diisi'; g.hidden = false; return; }
    tombolSibuk(l.el.querySelector('[data-ok]'), function () { return T('jenis.simpan', d); }).then(function (r) {
      ok = true; l.tutup(); toast('Jenis "' + r.label + '" disimpan', 'ok');
      var ada = App.boot.jenis.filter(function (x) { return x.id === r.id; })[0];
      if (ada) Object.assign(ada, r); else App.boot.jenis.push(r);
      segarkanJenis(); if (selesai) selesai(r);
    }, function (er) { g.textContent = er.message; g.hidden = false; });
  }
  f.onsubmit = simpan; l.el.querySelector('[data-ok]').onclick = simpan;
  var hp = l.el.querySelector('[data-hapus]');
  if (hp) hp.onclick = function () { konfirmasi('Hapus jenis "' + esc(j.label) + '"?', 'Agenda lama yang memakai jenis ini tetap tersimpan dan tampil sebagai "Lainnya".', { ok: 'Hapus', bahaya: true }).then(function (y) {
    if (y) T('jenis.hapus', { id: j.id }).then(function () { ok = true; l.tutup(); App.boot.jenis = App.boot.jenis.filter(function (x) { return x.id !== j.id; }); toast('Jenis dihapus', 'ok'); segarkanJenis(); if (selesai) selesai(null); }, galatKe);
  }); };
}
/** Pilihan "+ Jenis baru…" di select jenis: buka form kecil, lalu pilih jenis baru itu. */
function pasangJenisBaru(sel) {
  var lama = sel.value === '__baru' ? (App.boot.jenis[0] || {}).id : sel.value;
  sel.addEventListener('change', function () {
    if (sel.value !== '__baru') { lama = sel.value; return; }
    formJenis({}, function (r) { var o = document.createElement('option'); o.value = r.id; o.textContent = r.label; sel.insertBefore(o, sel.querySelector('[value="__baru"]')); sel.value = r.id; lama = r.id; }, function () { sel.value = lama; });
  });
}
var CENTANG = [{ id: 'tas_siap', label: 'Tas siap' }, { id: 'dijemput', label: 'Sudah dijemput' }, { id: 'pr_sudah', label: 'PR sudah' }];

/* Grafik batang bertumpuk per anak (SVG/CSS buatan sendiri, tanpa pustaka) */
function grafikPekan(pekan, hariIni) {
  var maks = Math.max(3, Math.max.apply(null, pekan.map(function (p) { return Object.keys(p.per).reduce(function (s, k) { return s + p.per[k]; }, 0); })));
  return '<div class="batang" role="img" aria-label="Agenda per hari pekan ini">' + pekan.map(function (p, i) {
    var seg = Object.keys(p.per).map(function (k) { return '<div class="seg-b w-' + (k === '-' ? 'ungu' : warnaAnak(k)) + '" style="height:' + (p.per[k] / maks * 100) + '%" title="' + esc(k === '-' ? 'Semua' : namaAnak(k)) + ': ' + p.per[k] + '"></div>'; }).join('');
    return '<div class="kol"><div class="tumpuk-b" style="height:100%">' + seg + '</div><span class="lbl"' + (p.tanggal === hariIni ? ' style="color:var(--ungu)"' : '') + '>' + HARI3[i + 1] + '</span></div>';
  }).join('') + '</div><div class="flex bungkus mt12 kecil">' + (App.boot.anak || []).map(function (a) { return '<span class="flex"><span class="titik w w-' + a.warna + '"></span>' + esc(a.nama) + '</span>'; }).join('') + '</div>';
}

/* ============================== BERANDA ============================== */
Router.daftar('beranda', {
  judul: 'Beranda', muat: function () { return [['beranda.data', {}]]; },
  render: function (ctx) {
    return ambilSemua(this).then(function (h) {
      var d = h[0], k = d.keluarga, b = App.boot, s = d.stat, sm = d.statusMalam;
      var ringkas = []; if (d.hero.barang) ringkas.push(d.hero.barang + ' barang'); if (d.hero.les) ringkas.push(d.hero.les + ' les'); if (d.hero.jemput) ringkas.push(d.hero.jemput);
      var namaAnakStr = (b.anak || []).map(function (a) { return a.nama; }).join(' & ');
      // Revisi 2 & 3: centang pengasuh hari ini tampil sebagai checklist per anak dengan foto & karakter lucu
      var centangHtml = (b.anak || []).map(function (a) {
        var sudah = 0, isi = CENTANG.map(function (c) {
          var x = d.centangHariIni.filter(function (y) { return y.item === c.id && y.anak_id === a.id; })[0]; if (x) sudah++;
          return '<button type="button" class="cek-item' + (x ? ' ya' : '') + '" role="checkbox" aria-checked="' + (x ? 'true' : 'false') + '" data-aksi="centang" data-anak="' + a.id + '" data-item="' + c.id + '" data-nilai="' + (x ? '0' : '1') + '">' +
            '<span class="kotak">' + ic('cek', 'sm') + '</span><span class="teks"><b>' + c.label + '</b><small>' + (x ? esc(x.oleh) + ' · ' + jam(x.waktu) : 'Belum dicentang') + '</small></span></button>';
        }).join('');
        return '<div class="cek-grup"><div class="cek-kepala"><button type="button" class="cek-anak-btn" data-aksi="avatarAnak" data-id="' + a.id + '" aria-label="Ubah foto atau karakter ' + esc(a.nama) + '">' +
          avatarAnak(a, 'md') + '<span class="cek-anak-nm"><b>' + esc(a.nama) + '</b><small>' + ic('camera', 'sm') + ' ' + (a.foto ? 'Ganti foto &amp; karakter' : 'Upload foto / karakter') + '</small></span></button>' +
          '<span class="pil ' + (sudah === CENTANG.length ? 'mint' : 'abu') + '" data-hitung>' + sudah + '/' + CENTANG.length + '</span></div>' + isi + '</div>';
      }).join('');
      var besokHtml = d.itemBesok.length ? d.itemBesok.slice(0, 6).map(function (x, i) {
        return '<div class="baris"><div class="kiri"><span class="nomor">' + (i + 1) + '</span><div><p class="b1">' + esc(x.judul) + '</p><p class="b2">' + esc(namaAnak(x.anak_id)) + (x.jam_mulai ? ' · ' + jam(x.jam_mulai) : '') +
          (x.barang && x.barang.length ? ' · ' + esc(x.barang.join(', ')) : '') + '</p></div></div>' + (x.bentrok ? '<span class="pil merah">Bentrok</span>' : '') + '</div>';
      }).join('') : kosong('Belum ada agenda khusus besok.');
      ctx.el.innerHTML =
        '<header class="kepala"><div class="kiri"><div class="logo-bulat"><img src="img/tas-3d.webp" alt=""></div><div><h1 class="h-md">Hai, ' + esc(k.nama_bunda) + '!</h1><p class="cap" style="margin:2px 0 0">' +
        Tgl.indo(d.hariIni, true) + ' · ' + (b.anak || []).length + ' anak aktif</p></div></div><div class="flex"><a class="btn-ikon" href="#/checklist" aria-label="Checklist besok">' + ic('bell') +
        (sm.gagal ? '<span class="badge">' + sm.gagal + '</span>' : '') + '</a><div class="avatar">' + esc(inisial(k.nama_bunda)) + '</div></div></header>' +
        (k.status !== 'aktif' ? '<div class="banner kuning" style="margin-bottom:16px"><div class="kiri"><div class="ik">' + ic('crown') + '</div><div><p class="tebal">Paket belum aktif</p><p class="kecil">Checklist WA malam mulai terkirim setelah paket aktif.</p></div></div><a class="btn kecil" href="#/langganan">Aktifkan</a></div>' : '') +
        '<section class="hero"><div class="isi"><h2>' + (ringkas.length ? 'Besok: ' + esc(ringkas.join(', ')) : 'Besok aman, belum ada agenda khusus') + '</h2><p>' +
        (namaAnakStr ? 'Info grup kelas ' + esc(namaAnakStr) + ' sudah dirapikan. ' : '') + 'Checklist malam dikirim ' + jam(sm.jam) + '.</p><a class="btn" href="#/tempel">' + ic('plus', 'sm') + ' Tempel Pesan</a></div>' +
        '<img src="img/tas-3d.webp" alt="Ilustrasi tas sekolah 3D" width="168" height="168"></section>' +
        '<section class="statgrid" aria-label="Ringkasan besok">' +
        statK('biru', 'event', 'Agenda besok', s.agendaBesok, s.dariAi ? '+' + s.dariAi + ' dari grup WA' : 'Termasuk jadwal rutin', '#/kalender') +
        statK('pink', 'bag', 'Barang dibawa', s.barang, s.barangContoh.join(', ') || 'Belum ada', '#/checklist') +
        statK('kuning', 'wallet', 'Tagihan dekat', s.tagihanDekat, 'Jatuh tempo ≤ 3 hari', '#/tagihan') +
        statK('mint', 'chat', 'Checklist terkirim', s.checklistTerkirim, s.tepatPersen + '% tepat waktu', '#/langganan') + '</section>' +
        '<div class="grid2 mt16"><article class="kartu"><div class="judul-bagian"><h2 class="t-md">Checklist Pengasuh Hari Ini</h2><a class="kecil tebal" href="#/keluarga">Lihat Tautan</a></div><div class="cek-daftar">' +
        (centangHtml || kosong('Tambahkan anak dulu.')) + '</div></article>' +
        '<article class="kartu"><div class="judul-bagian"><h2 class="t-md">Ringkasan Besok · ' + Tgl.indo(d.besok, true) + '</h2>' + (sm.sudahDisusun ? '<span class="pil mint">Terjadwal</span>' : '<span class="pil ungu">' + jam(sm.jam) + '</span>') + '</div><div class="baris-list">' + besokHtml + '</div>' +
        '<a class="btn sekunder penuh mt12" href="#/checklist">Lihat pratinjau WA</a></article></div>' +
        '<section class="banner mt16 ' + (sm.gagal ? 'merah' : sm.sudahDisusun ? '' : 'ungu') + '"><div class="kiri"><div class="ik">' + ic('clock') + '</div><div><p class="tebal">Checklist malam ini dijadwalkan ' + jam(sm.jam) + '</p><p class="kecil">Dikirim ke ' +
        sm.penerima + ' penerima via WhatsApp' + (sm.gagal ? ' · ' + sm.gagal + ' gagal' : '') + '</p></div></div>' + (sm.sudahDisusun ? '<span class="pil ' + (sm.gagal ? 'merah' : 'mint') + '">' + sm.terjadwal + '/' + sm.penerima + '</span>' : '<span class="pil ungu">Disusun ' + jam(sm.jamSusun || '19:00') + '</span>') + '</section>' +
        '<article class="kartu mt16"><div class="judul-bagian"><h2 class="t-md">Agenda per hari pekan ini</h2><a class="kecil tebal" href="#/kalender?v=minggu">Kalender</a></div>' + grafikPekan(d.pekan, d.hariIni) + '</article>';
      ctx.aksi('centang', function (t) {
        var nilai = t.dataset.nilai === '1';
        t.classList.toggle('ya', nilai); t.setAttribute('aria-checked', nilai ? 'true' : 'false'); t.dataset.nilai = nilai ? '0' : '1';   // optimistis
        t.querySelector('small').textContent = nilai ? 'Baru saja' : 'Belum dicentang';
        var g = t.parentNode, hit = g.querySelector('[data-hitung]'), n = g.querySelectorAll('.cek-item.ya').length, tot = g.querySelectorAll('.cek-item').length;
        if (hit) { hit.textContent = n + '/' + tot; hit.className = 'pil ' + (n === tot ? 'mint' : 'abu'); }
        T('centang.set', { anak_id: t.dataset.anak, item: t.dataset.item, nilai: nilai }, { sesudah: [['beranda.data', {}]] }).then(function () { ctx.ulang(); }, function (e) { galatKe(e); ctx.ulang(); });
      });
      ctx.aksi('avatarAnak', function (t) {
        var a = (App.boot.anak || []).filter(function (x) { return x.id === t.dataset.id; })[0];
        if (a) formAvatarAnak(a, function () { ctx.ulang(); });
      });
    });
  }
});
/** Revisi 3: lembar upload foto anak & pilih karakter lucu (langsung dari Checklist Pengasuh atau Profil Anak). */
function formAvatarAnak(a, selesai) {
  var fotoBaru = '', hapusFoto = false, kar = a.karakter || KARAKTER[0].id;
  var l = lembar({ judul: 'Foto & Karakter ' + a.nama, isi: '<div class="av-pratinjau"><div id="avPrev">' + avatarAnak({ nama: a.nama, foto: a.foto, karakter: kar }, 'lg') + '</div>' +
    '<div class="av-aksi"><label class="btn kecil" style="cursor:pointer">' + ic('camera', 'sm') + ' <span>' + (a.foto ? 'Ganti foto anak' : 'Upload foto anak') + '</span><input type="file" accept="image/*" id="fotoAnakIn" hidden></label>' +
    '<button type="button" class="btn garis kecil" id="hapusFotoAnak"' + (a.foto ? '' : ' hidden') + '>Hapus foto</button>' +
    '<p class="cap" style="margin:4px 0 0">Foto otomatis dipotong persegi &amp; tampil bersama lencana karakter lucu.</p></div></div>' +
    '<div class="field mt16"><span>Pilih karakter lucu</span><div class="kar-grid">' + KARAKTER.map(function (k) {
      return '<label class="kar-pilih"><input type="radio" name="karakter" value="' + k.id + '"' + (k.id === kar ? ' checked' : '') + '><span>' + karakterSvg(k.id) + '<small>' + k.nama + '</small></span></label>';
    }).join('') + '</div></div><span class="galat" id="gAv" hidden></span>',
    kaki: '<button class="btn sekunder" data-tutup>Batal</button><button class="btn" data-ok>Simpan</button>' });
  var prev = l.el.querySelector('#avPrev'), hp = l.el.querySelector('#hapusFotoAnak');
  function perbarui() {
    var f = hapusFoto ? '' : (fotoBaru || a.foto || '');
    prev.innerHTML = avatarAnak({ nama: a.nama, foto: f, karakter: kar }, 'lg');
    hp.hidden = !f;
  }
  l.el.querySelectorAll('input[name=karakter]').forEach(function (inp) { inp.onchange = function () { kar = this.value; perbarui(); }; });
  l.el.querySelector('#fotoAnakIn').onchange = function () {
    var fl = this.files[0]; if (!fl) return;
    potongFotoPersegi(fl, 280).then(function (url) { fotoBaru = url; hapusFoto = false; perbarui(); }, galatKe);
  };
  hp.onclick = function () { fotoBaru = ''; hapusFoto = true; perbarui(); };
  l.el.querySelector('[data-ok]').onclick = function () {
    var g = l.el.querySelector('#gAv'); g.hidden = true;
    var p = { id: a.id, karakter: kar };
    if (fotoBaru) p.foto = fotoBaru;
    if (hapusFoto) p.hapusFoto = true;
    tombolSibuk(this, function () { return T('anak.avatar', p, { sesudah: [['auth.boot', {}], ['beranda.data', {}], ['keluarga.data', {}]] }); }).then(function (r) {
      if (App.boot && App.boot.anak) App.boot.anak.forEach(function (x) { if (x.id === a.id) { x.karakter = r.karakter; x.foto = r.foto; } });
      Sesi.terapkanBoot(App.boot);
      l.tutup(); toast('Foto & karakter ' + a.nama + ' disimpan', 'ok'); if (selesai) selesai(r);
    }, function (e) { g.textContent = e.message; g.hidden = false; });
  };
}
function statK(w, ikon, lbl, angka, sub, href) {
  return '<a class="statk w-' + w + ' kartu-int" href="' + href + '" style="color:inherit"><div class="ik">' + ic(ikon) + '</div><span class="lbl">' + lbl + '</span><span class="stat">' + angka + '</span><span class="sub">' + esc(sub) + '</span></a>';
}

/* ============================== TEMPEL PESAN ============================== */
Router.daftar('tempel', {
  judul: 'Tempel Pesan', muat: function () { return [['tempel.antrean', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.kartu = st.kartu || null; st.teks = st.teks || '';
    return ambilSemua(this).then(function (h) {
      var antre = h[0] || [];
      function gambar() {
        var terima = (st.kartu || []).filter(function (k) { return k._s === 'terima'; }).length, aktif = (st.kartu || []).filter(function (k) { return k._s !== 'buang'; }).length;
        ctx.el.innerHTML = kepalaHal('Tempel Pesan Grup WA', 'AI ubah pengumuman jadi agenda rapi', '', '#/beranda') +
          (antre.length ? '<section class="kartu" style="margin-bottom:16px"><div class="judul-bagian"><h2 class="t-md">Pesan diteruskan ke nomor Tas Beres</h2><span class="pil kuning">' + antre.length + '</span></div>' +
            antre.map(function (m) { return '<div class="baris"><div><p class="b1" style="font-weight:600">' + esc(m.teks.slice(0, 120)) + (m.teks.length > 120 ? '…' : '') + '</p><p class="b2">' + esc(m.waktu) + '</p></div><div class="flex"><button class="btn kecil" data-aksi="bacaAntre" data-id="' + m.id + '">Baca</button><button class="btn-ikon datar" data-aksi="buangAntre" data-id="' + m.id + '" aria-label="Buang">' + ic('trash', 'sm') + '</button></div></div>'; }).join('') + '</section>' : '') +
          '<section class="kartu"><label for="tempelTeks" class="t-md" style="display:block;margin-bottom:10px">Tempel pesan dari grup kelas</label>' +
          '<textarea id="tempelTeks" class="input" rows="6" maxlength="8000" placeholder="Tempel pesan dari grup kelas di sini...">' + esc(st.teks) + '</textarea>' +
          '<div class="antara cap mt8"><span>Maksimal 8.000 karakter</span><span class="num" id="hitung">' + st.teks.length + '/8.000</span></div>' +
          (st.foto ? '<div class="flex mt12"><img src="' + st.foto + '" alt="Foto pengumuman" style="width:64px;height:64px;object-fit:cover;border-radius:12px"><span class="kecil">Foto siap dibaca</span><button class="btn-ikon datar" data-aksi="hapusFoto" aria-label="Hapus foto">' + ic('close', 'sm') + '</button></div>' : '') +
          '<div class="dua mt12"><label class="btn sekunder" style="cursor:pointer">' + ic('camera', 'sm') + ' Unggah Foto<input type="file" accept="image/*" id="fotoIn" hidden></label>' +
          '<button class="btn" data-aksi="baca">' + ic('sparkle', 'sm') + ' Baca dengan AI</button></div></section>' +
          (st.galat ? '<div class="banner kuning mt16"><div class="kiri"><div class="ik">' + ic('info') + '</div><p class="kecil">' + esc(st.galat) + '</p></div><button class="btn kecil" data-aksi="manual">Isi manual</button></div>' : '') +
          (st.kartu ? '<section class="mt24"><div class="antara" style="margin-bottom:12px"><h2 class="t-md">Hasil Bacaan AI (' + aktif + ' Agenda)</h2><span class="pil kuning">Periksa sebelum simpan</span></div>' +
            (st.kartu.length ? st.kartu.map(kartuAi).join('') : kosong('AI tidak menemukan agenda di pesan ini.', '<button class="btn sekunder mt8" data-aksi="manual">Tambah manual</button>')) +
            '<button class="btn sekunder penuh mt12" data-aksi="manual">' + ic('plus', 'sm') + ' Tambah kartu manual</button>' +
            '<div class="lekat-bawah"><button class="btn penuh" data-aksi="simpan"' + (aktif ? '' : ' disabled') + ' style="min-height:52px;box-shadow:0 10px 24px rgba(91,75,214,.3)">Simpan ke Agenda (' + aktif + ')</button></div></section>' : '');
        var ta = ctx.el.querySelector('#tempelTeks');
        ta.addEventListener('input', function () { st.teks = ta.value; ctx.el.querySelector('#hitung').textContent = ta.value.length + '/8.000'; });
        ctx.el.querySelector('#fotoIn').addEventListener('change', function (e) {
          var f = e.target.files[0]; if (!f) return;
          kompresFoto(f).then(function (url) { st.foto = url; gambar(); }, galatKe);
        });
      }
      function kartuAi(k, i) {
        var w = warnaAnak(k.anak_id), j = jenisInfo(k.jenis);
        var peringatan = [];
        if (k.cek_tanggal) peringatan.push('<span class="pil kuning">Tanggal perlu dicek</span>');
        if (k.lampau) peringatan.push('<span class="pil merah">Tanggal sudah lewat</span>');
        if (k.cek_anak && (App.boot.anak || []).length > 1) peringatan.push('<span class="pil kuning">Pilih anak</span>');
        return '<article class="kartu kartu-ai w-' + w + (k._s === 'buang' ? ' dibuang' : k._s === 'terima' ? ' diterima' : '') + '"><div class="antara bungkus">' + pilAnak(k.anak_id) +
          '<span class="pil ungu">' + ic(j.ikon, 'sm') + ' ' + esc(j.label) + '</span></div><h3 class="t-md mt8">' + esc(k.judul) + '</h3><p class="kecil" style="margin:4px 0 0">' +
          (k.tanggal ? Tgl.relatif(k.tanggal) + (/^(Hari ini|Besok|Kemarin)$/.test(Tgl.relatif(k.tanggal)) ? ', ' + Tgl.indo(k.tanggal) : '') : 'Tanggal belum jelas') + (k.jam_mulai ? ' · ' + jam(k.jam_mulai) + (k.jam_selesai ? '–' + jam(k.jam_selesai) : '') : '') +
          (k.nominal ? ' · ' + rp(k.nominal) : '') + (k.penanggung_jawab ? ' · ' + esc(k.penanggung_jawab) : '') + '</p>' +
          (k.barang && k.barang.length ? '<div class="tag-list">' + k.barang.map(function (b) { return '<span class="pil pink">' + esc(b) + '</span>'; }).join('') + '</div>' : '') +
          (peringatan.length ? '<div class="tag-list">' + peringatan.join('') + '</div>' : '') +
          '<div class="aksi"><button class="btn kecil ' + (k._s === 'terima' ? 'mint' : '') + '" data-aksi="terima" data-i="' + i + '">' + (k._s === 'terima' ? ic('check', 'sm') + ' Diterima' : 'Terima') + '</button>' +
          '<button class="btn kecil sekunder" data-aksi="edit" data-i="' + i + '">Edit</button><button class="btn kecil bahaya" data-aksi="buang" data-i="' + i + '">' + (k._s === 'buang' ? 'Batal' : 'Buang') + '</button></div></article>';
      }
      function baca(teks, foto, pesanId) {
        st.galat = '';
        return T('tempel.baca', { teks: teks, foto: foto || '', pesan_id: pesanId || '' }).then(function (r) {
          st.pesan_id = r.pesan_id; st.kartu = r.kartu.map(function (k) { k._asli = JSON.stringify(k); k._s = 'terima'; return k; });
          st.galat = r.galat_ai; gambar();
          setTimeout(function () { var s = ctx.el.querySelector('.mt24'); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50);
        });
      }
      gambar();
      ctx.aksi('baca', function (t) {
        if (!st.teks.trim() && !st.foto) return toast('Tempel pesan atau unggah foto dulu.', 'galat');
        tombolSibuk(t, function () { return baca(st.teks, st.foto); }).catch(galatKe);
      });
      ctx.aksi('hapusFoto', function () { st.foto = ''; gambar(); });
      ctx.aksi('bacaAntre', function (t) { var m = antre.filter(function (x) { return x.id === t.dataset.id; })[0]; st.teks = m.teks; tombolSibuk(t, function () { return baca(m.teks, '', m.id); }).catch(galatKe); });
      ctx.aksi('buangAntre', function (t) { T('tempel.buang', { id: t.dataset.id }).then(function () { ctx.ulang(); }, galatKe); });
      ctx.aksi('terima', function (t) { var k = st.kartu[t.dataset.i]; k._s = k._s === 'terima' ? '' : 'terima'; gambar(); });
      ctx.aksi('buang', function (t) { var k = st.kartu[t.dataset.i]; k._s = k._s === 'buang' ? '' : 'buang'; gambar(); });
      ctx.aksi('edit', function (t) { formAgenda(st.kartu[t.dataset.i], function (baru) { baru._s = 'terima'; baru._asli = st.kartu[t.dataset.i]._asli; st.kartu[t.dataset.i] = baru; gambar(); }); });
      ctx.aksi('manual', function () {
        formAgenda({ tanggal: App.boot.besok, jenis: 'sekolah', anak_id: (App.boot.anak[0] || {}).id }, function (baru) { baru._s = 'terima'; st.kartu = (st.kartu || []).concat([baru]); st.galat = ''; gambar(); });
      });
      ctx.aksi('simpan', function (t) {
        var items = st.kartu.filter(function (k) { return k._s !== 'buang'; });
        var belumAnak = items.filter(function (k) { return !k.anak_id && (App.boot.anak || []).length > 1 && k.jenis !== 'libur'; });
        if (belumAnak.length && !st.konfirmAnak) { st.konfirmAnak = 1; return toast(belumAnak.length + ' kartu belum memilih anak. Tekan Simpan lagi untuk "Semua anak".', 'galat'); }
        var tanpaEdit = items.filter(function (k) { if (!k._asli) return false; var c = {}; Object.keys(k).forEach(function (x) { if (x !== '_s' && x !== '_asli') c[x] = k[x]; }); var a = JSON.parse(k._asli); delete a._s; return JSON.stringify(c) === JSON.stringify(a); }).length;
        tombolSibuk(t, function () { return T('agenda.simpanBanyak', { pesan_id: st.pesan_id || '', items: items, tanpa_edit: tanpaEdit, total: (st.kartu || []).length }); }).then(function (r) {
          toast(r.tersimpan + ' agenda tersimpan' + (r.tagihan ? ' · ' + r.tagihan + ' tagihan dibuat' : ''), 'ok');
          HST.tempel = {}; Router.ke('#/kalender');
        }, galatKe);
      });
    });
  }
});

/** Form agenda (dipakai Tempel, Kalender). selesai(objek) dipanggil dengan data baru; simpanLangsung → kirim ke server. */
function formAgenda(a, selesai, simpanLangsung) {
  a = a || {};
  var l = lembar({ judul: a.id && simpanLangsung ? 'Ubah agenda' : 'Agenda', isi: '<form id="fAg">' +
    '<label class="field"><span>Judul</span><input class="input" name="judul" value="' + esc(a.judul || '') + '" required maxlength="100"></label>' +
    '<div class="dua"><label class="field"><span>Anak</span><select class="input" name="anak_id">' + opsiAnak(a.anak_id, true) + '</select></label>' +
    '<label class="field"><span>Jenis</span><select class="input" name="jenis">' + opsiJenis(a.jenis || 'sekolah') + '</select></label></div>' +
    '<label class="field"><span>Tanggal</span><input class="input" type="date" name="tanggal" value="' + esc(a.tanggal || App.boot.besok) + '" required></label>' +
    '<div class="dua"><label class="field"><span>Jam mulai</span><input class="input" type="time" name="jam_mulai" value="' + esc(a.jam_mulai || '') + '"></label>' +
    '<label class="field"><span>Jam selesai</span><input class="input" type="time" name="jam_selesai" value="' + esc(a.jam_selesai || '') + '"></label></div>' +
    '<label class="field"><span>Barang dibawa (pisahkan dengan koma)</span><input class="input" name="barang" value="' + esc((a.barang || []).join(', ')) + '"></label>' +
    '<div class="dua"><label class="field"><span>Siapa antar/jemput</span><input class="input" name="penanggung_jawab" value="' + esc(a.penanggung_jawab || '') + '" placeholder="Ayah antar"></label>' +
    '<label class="field"><span>Nominal (iuran)</span><input class="input" name="nominal" inputmode="numeric" value="' + (a.nominal || '') + '" placeholder="0"></label></div>' +
    '<label class="field"><span>Catatan</span><input class="input" name="catatan" value="' + esc(a.catatan || '') + '"></label></form>',
    kaki: (a.id && simpanLangsung ? '<button class="btn bahaya" data-hapus>' + ic('trash', 'sm') + '</button>' : '<button class="btn sekunder" data-tutup>Batal</button>') + '<button class="btn" data-ok>Simpan</button>' });
  pasangJenisBaru(l.el.querySelector('#fAg [name=jenis]'));
  l.el.querySelector('[data-ok]').onclick = function () {
    var f = l.el.querySelector('#fAg'), d = bacaForm(f);
    if (!d.judul.trim()) return toast('Judul wajib diisi', 'galat');
    d.barang = d.barang.split(',').map(function (x) { return x.trim(); }).filter(String); d.nominal = Number(String(d.nominal).replace(/\D/g, '')) || 0;
    var hasil = Object.assign({}, a, d, { cek_tanggal: false, lampau: d.tanggal < App.boot.hariIni, cek_anak: false });
    if (!simpanLangsung) { l.tutup(); return selesai(hasil); }
    tombolSibuk(this, function () { return T('agenda.simpan', Object.assign({ id: a.id }, d)); }).then(function (r) { l.tutup(); toast('Agenda tersimpan', 'ok'); selesai(r); }, galatKe);
  };
  var hp = l.el.querySelector('[data-hapus]');
  if (hp) hp.onclick = function () { tombolSibuk(hp, function () { return T('agenda.hapus', { id: a.id }); }).then(function () { l.tutup(); toast('Agenda dihapus', 'ok'); selesai(null); }, galatKe); };
}

/* ============================== KALENDER ============================== */
Router.daftar('kalender', {
  judul: 'Kalender', kerangka: '<div class="sk" style="height:56px;margin-bottom:12px"></div><div class="sk" style="height:46px;margin-bottom:12px"></div><div class="sk" style="height:320px"></div>',
  rentang: function (st) {
    var t = st.tgl || App.boot.hariIni;
    if (st.v === 'bulan') { var awal = t.slice(0, 8) + '01'; var s = Tgl.senin(awal); return { dari: s, sampai: Tgl.tambah(s, 41) }; }
    var m = Tgl.senin(t); return { dari: m, sampai: Tgl.tambah(m, 6) };
  },
  muat: function (q) {
    var st = HST.kalender || {}; st = Object.assign({}, st, { v: q.v || st.v || 'hari' });
    var r = this.rentang(st); return [['kalender.data', r], ['beranda.data', {}]];
  },
  render: function (ctx) {
    var st = ctx.st, self = this; st.v = ctx.q.v || st.v || 'hari'; st.tgl = st.tgl || App.boot.hariIni; st.anak = st.anak || '';
    if (ctx.q.v) { history.replaceState(null, '', '#/kalender'); }
    return Promise.all(this.muat({ v: st.v }).map(function (x) { return Q(x[0], x[1]); })).then(function (h) {
      var d = h[0], ber = h[1];
      function saring(arr) { return (arr || []).filter(function (x) { return !st.anak || !x.anak_id || x.anak_id === st.anak; }); }
      var judul = st.v === 'bulan' ? BULAN_P[Number(st.tgl.slice(5, 7))] + ' ' + st.tgl.slice(0, 4) : 'Pekan ' + Tgl.indo(d.dari) + '–' + Tgl.indo(d.sampai);
      var isi = '';
      if (st.v === 'hari') {
        var items = saring(d.hari[st.tgl]), bentrok = items.filter(function (x) { return x.bentrok; }).length;
        var hariNav = Object.keys(d.hari).map(function (t) { var n = saring(d.hari[t]).length; return '<button class="chip' + (t === st.tgl ? ' aktif' : '') + '" data-aksi="tgl" data-t="' + t + '">' + HARI3[Tgl.hariKe(t)] + ' ' + Number(t.slice(8)) + (n ? ' · ' + n : '') + '</button>'; }).join('');
        isi = '<div class="chips mt12">' + hariNav + '</div><section class="kartu mt12"><div class="judul-bagian"><h2 class="t-md">' + Tgl.relatif(st.tgl) + (Tgl.relatif(st.tgl).indexOf(',') < 0 ? ', ' + Tgl.indo(st.tgl, true) : '') + '</h2>' +
          (bentrok ? '<span class="pil merah">' + ic('alert', 'sm') + ' ' + Math.ceil(bentrok / 2) + ' Bentrok</span>' : '') + '</div>' +
          (items.length ? '<p class="cap" style="margin:0 0 8px">Ketuk agenda atau jadwal rutin untuk mengubahnya.</p><div class="linimasa">' + items.map(function (x) {
            var j = jenisInfo(x.jenis), cen = d.centang.filter(function (c) { return c.tanggal === st.tgl && c.anak_id === x.anak_id; });
            return '<div class="lini"><span class="jam">' + (x.jam_mulai ? jam(x.jam_mulai) : '—') + '</span><div class="blok bisa-ubah w-' + warnaAnak(x.anak_id) + (x.bentrok ? ' bentrok' : '') + '" data-aksi="ubah" data-id="' + esc(x.id) + '" role="button" tabindex="0" aria-label="Ubah ' + esc(x.judul) + '"><div><p class="b1">' + esc(x.judul) +
              (x.asal === 'rutin' ? ' <span class="pil abu" style="font-size:10px">rutin</span>' : '') + (x.bentrok ? ' <span class="pil merah" style="font-size:10px">Bentrok</span>' : '') + '</p><p class="b2">' + esc(namaAnak(x.anak_id)) +
              (x.jam_selesai ? ' · s.d. ' + jam(x.jam_selesai) : '') + (x.penanggung_jawab ? ' · ' + esc(x.penanggung_jawab) : '') + '</p>' + (x.barang && x.barang.length ? '<p class="b2">Bawa: ' + esc(x.barang.join(', ')) + '</p>' : '') +
              (x.nominal ? '<p class="b2">' + rp(x.nominal) + '</p>' : '') + '</div><span class="blok-ik"><span style="color:var(--wa)">' + ic(j.ikon) + '</span><span class="ubah-ik">' + ic('edit', 'sm') + '</span></span></div></div>';
          }).join('') + '</div>' : kosong('Tidak ada agenda di hari ini.')) + '</section>';
      } else if (st.v === 'minggu') {
        isi = '<section class="kartu mt12"><div class="pekan">' + Object.keys(d.hari).map(function (t) {
          var it = saring(d.hari[t]);
          return '<div class="hr' + (t === App.boot.hariIni ? ' ini' : '') + '" data-aksi="tglHari" data-t="' + t + '"><span class="cap">' + HARI3[Tgl.hariKe(t)] + '</span><b>' + Number(t.slice(8)) + '</b><div>' +
            it.slice(0, 6).map(function (x) { return '<span class="titik w w-' + warnaAnak(x.anak_id) + '" title="' + esc(x.judul) + '"></span>'; }).join('') + '</div>' + (it.some(function (x) { return x.bentrok; }) ? '<span class="cap merah">bentrok</span>' : '') + '</div>';
        }).join('') + '</div></section><section class="kartu mt12"><h2 class="t-md" style="margin-bottom:4px">Rincian pekan</h2><p class="cap" style="margin:0 0 4px">Ketuk agenda atau jadwal rutin untuk mengubahnya.</p>' + Object.keys(d.hari).map(function (t) {
          var it = saring(d.hari[t]); if (!it.length) return '';
          return '<p class="over mt12">' + Tgl.indo(t, true) + '</p>' + it.map(function (x) { return '<div class="baris bisa-ubah" data-aksi="ubah" data-id="' + esc(x.id) + '" role="button" tabindex="0"><div class="kiri"><span class="titik w w-' + warnaAnak(x.anak_id) + '"></span><div><p class="b1">' + esc(x.judul) + (x.asal === 'rutin' ? ' <span class="pil abu" style="font-size:10px">rutin</span>' : '') + '</p><p class="b2">' + esc(namaAnak(x.anak_id)) + (x.jam_mulai ? ' · ' + jam(x.jam_mulai) : '') + '</p></div></div><span class="ubah-ik">' + ic('edit', 'sm') + '</span></div>'; }).join('');
        }).join('') + '</section>';
      } else {
        var bln = st.tgl.slice(0, 7);
        isi = '<section class="kartu mt12"><p class="cap" style="margin:0 0 8px">' + (App.boot.anak || []).map(function (a) { return 'Titik ' + (a.warna === 'biru' ? 'biru' : a.warna) + ' = ' + esc(a.nama); }).join(' · ') + '</p><div class="bulan">' +
          ['S', 'S', 'R', 'K', 'J', 'S', 'M'].map(function (x) { return '<span class="kp">' + x + '</span>'; }).join('') + Object.keys(d.hari).map(function (t) {
            var it = saring(d.hari[t]);
            return '<div class="tg' + (t.slice(0, 7) !== bln ? ' lain' : '') + (t === App.boot.hariIni ? ' ini' : '') + '" data-aksi="tglHari" data-t="' + t + '">' + Number(t.slice(8)) + '<div class="tt">' +
              it.slice(0, 4).map(function (x) { return '<span class="titik w w-' + warnaAnak(x.anak_id) + '"></span>'; }).join('') + '</div></div>';
          }).join('') + '</div></section>';
      }
      // Donat jenis agenda bulan ini
      var jb = d.jenisBulan || {}, total = Object.keys(jb).reduce(function (s, k) { return s + jb[k]; }, 0), warna = ['#7C6CF2', '#F25F7A', '#F2CF6B', '#7FD3A6', '#9DB7F5', '#C9B8FF', '#FFB38A'], off = 0;
      var donat = total ? '<div class="donat-wrap"><svg viewBox="0 0 36 36" role="img" aria-label="Jenis agenda bulan ini">' + Object.keys(jb).map(function (k, i) {
        var p = jb[k] / total * 100, c = '<circle cx="18" cy="18" r="14" fill="none" stroke="' + warna[i % 7] + '" stroke-width="6" stroke-dasharray="' + p + ' ' + (100 - p) + '" stroke-dashoffset="' + (-off + 25) + '" pathLength="100"></circle>'; off += p; return c;
      }).join('') + '<text x="18" y="20" text-anchor="middle" font-size="7" font-weight="800" fill="#1E1B4B">' + total + '</text></svg><div class="legenda">' + Object.keys(jb).map(function (k, i) {
        return '<div><span><span class="titik" style="background:' + warna[i % 7] + '"></span>' + esc(jenisInfo(k).label) + '</span><b>' + Math.round(jb[k] / total * 100) + '%</b></div>';
      }).join('') + '</div></div>' : '<p class="kecil">Belum ada agenda bulan ini.</p>';
      ctx.el.innerHTML = kepalaHal('Kalender Anak', judul, '<div class="flex"><button class="btn-ikon" data-aksi="geser" data-n="-1" aria-label="Sebelumnya">' + ic('back', 'sm') + '</button><button class="btn-ikon" data-aksi="geser" data-n="1" aria-label="Berikutnya">' + ic('next', 'sm') + '</button></div>') +
        '<div class="seg" role="tablist">' + ['hari', 'minggu', 'bulan'].map(function (v) { return '<button class="' + (st.v === v ? 'aktif' : '') + '" data-aksi="v" data-v="' + v + '">' + v.charAt(0).toUpperCase() + v.slice(1) + '</button>'; }).join('') + '</div>' +
        '<div class="chips mt12"><button class="chip' + (!st.anak ? ' aktif' : '') + '" data-aksi="anak" data-id="">Semua (' + (App.boot.anak || []).length + ')</button>' + (App.boot.anak || []).map(function (a) { return '<button class="chip' + (st.anak === a.id ? ' aktif' : '') + '" data-aksi="anak" data-id="' + a.id + '"><span class="titik w w-' + a.warna + '"></span>' + esc(a.nama) + '</button>'; }).join('') +
        '<button class="chip" data-aksi="tambah">' + ic('plus', 'sm') + ' Agenda</button></div>' + isi +
        '<div class="grid2 mt16"><article class="kartu"><div class="judul-bagian"><h2 class="t-md">Agenda per hari pekan ini</h2><span class="pil ungu">Pekan Ini</span></div>' + grafikPekan(ber.pekan, ber.hariIni) + '</article>' +
        '<article class="kartu"><h2 class="t-md" style="margin-bottom:12px">Jenis agenda bulan ini</h2>' + donat + '</article></div>';
      var semua = []; Object.keys(d.hari).forEach(function (t) { semua = semua.concat(d.hari[t]); });
      ctx.aksi('v', function (t) { st.v = t.dataset.v; ctx.ulang(); });
      ctx.aksi('anak', function (t) { st.anak = t.dataset.id; ctx.ulang(); });
      ctx.aksi('tgl', function (t) { st.tgl = t.dataset.t; ctx.ulang(); });
      ctx.aksi('tglHari', function (t) { st.tgl = t.dataset.t; st.v = 'hari'; ctx.ulang(); });
      ctx.aksi('geser', function (t) {
        var n = Number(t.dataset.n);
        if (st.v === 'bulan') { var a = st.tgl.split('-').map(Number), m = a[1] + n, y = a[0]; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } st.tgl = y + '-' + String(m).padStart(2, '0') + '-01'; }
        else st.tgl = Tgl.tambah(st.tgl, 7 * n);
        ctx.ulang();
      });
      ctx.aksi('tambah', function () { formAgenda({ tanggal: st.tgl, anak_id: st.anak }, function () { ctx.ulang(); }, true); });
      ctx.aksi('ubah', function (t) {
        var a = semua.filter(function (x) { return x.id === t.dataset.id; })[0]; if (!a) return;
        if (a.asal !== 'rutin') return formAgenda(a, function () { ctx.ulang(); }, true);
        // Revisi 2: jadwal rutin di kalender juga bisa diedit (berlaku untuk setiap pekan)
        Q('keluarga.data', {}).then(function (kd) {
          var r = (kd.rutin || []).filter(function (x) { return x.id === a.rutin_id; })[0];
          if (!r) return toast('Jadwal rutin tidak ditemukan. Muat ulang halaman.', 'galat');
          formRutin(r, function () { ctx.ulang(); });
        }, galatKe);
      });
      ctx.on('keydown', '.bisa-ubah', function (e, t) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t.click(); } });
      // ambil lebih dulu pekan berikutnya/sebelumnya
      ctx.nanti(function () { var r = self.rentang({ v: st.v, tgl: Tgl.tambah(st.tgl, st.v === 'bulan' ? 31 : 7) }); Data.prefetch([['kalender.data', r]]); });
    });
  }
});

/* ============================== CHECKLIST BESOK ============================== */
Router.daftar('checklist', {
  judul: 'Checklist Besok', muat: function () { return [['checklist.pratinjau', {}]]; },
  render: function (ctx) {
    return ambilSemua(this).then(function (h) {
      var d = h[0], bunda = App.boot.me.peran !== 'ortu2';
      ctx.el.innerHTML = kepalaHal(Tgl.relatif(d.tanggal) + ', ' + Tgl.indo(d.tanggal, true), 'Pratinjau pesan WhatsApp per penerima', '<span class="pil ungu">Dijadwalkan ' + jam(d.jam_kirim) + '</span>', '#/beranda') +
        (!d.aktif ? '<div class="banner kuning" style="margin-bottom:16px"><div class="kiri"><div class="ik">' + ic('info') + '</div><p class="kecil">Paket belum aktif: checklist belum dikirim otomatis.</p></div><a class="btn kecil" href="#/langganan">Aktifkan</a></div>' : '') +
        '<div class="grid2">' + (d.penerima.length ? d.penerima.map(function (p) {
          return '<article class="kartu"><div class="antara"><div class="flex"><div class="avatar" style="background:' + (p.peran === 'bunda' ? 'var(--ungu)' : 'var(--ungu-terang)') + '">' + esc(inisial(p.nama)) + '</div><div><p class="tebal" style="margin:0">' + esc(p.nama) + '</p>' +
            '<span class="cap">' + esc(p.peran === 'bunda' ? 'Ortu Utama' : p.peran) + ' · ' + (p.lengkap ? 'Lengkap' : 'Tanpa nominal tagihan') + '</span></div></div>' + pilStatus(p.status) + '</div>' +
            '<div class="gelembung mt12">' + formatWa(p.pesan) + '</div><div class="dua mt12"><button class="btn sekunder kecil" data-aksi="ulang" data-id="' + p.id + '">' + ic('send', 'sm') + ' Kirim Ulang</button>' +
            '<button class="btn garis kecil" data-aksi="salin" data-i="' + esc(p.id) + '">' + ic('copy', 'sm') + ' Salin teks</button></div></article>';
        }).join('') : '<div class="kartu">' + kosong('Belum ada penerima checklist.', '<a class="btn mt8" href="#/keluarga">Tambah penerima</a>') + '</div>') + '</div>' +
        (bunda ? '<section class="kartu mt16"><h2 class="t-md" style="margin-bottom:12px">Pengaturan Kirim Malam (Bunda)</h2>' +
          '<div class="baris jam-baris"><div style="min-width:0"><span>Jam kirim otomatis</span><p class="cap" style="margin:2px 0 0">Atur sendiri 12.00–21.30 WIB (kelipatan 5 menit)</p></div>' +
            '<form id="fJam" class="jam-kirim"><input class="input" type="time" id="jamKirim" min="12:00" max="21:30" step="300" value="' + esc(d.jam_kirim) + '" aria-label="Jam kirim checklist (WIB)" required><button class="btn kecil" type="submit">Simpan</button></form></div>' +
          '<div class="chips jam-cepat">' + ['18:00', '19:00', '19:30', '20:00', '20:30'].map(function (j) { return '<button type="button" class="chip' + (d.jam_kirim === j ? ' aktif' : '') + '" data-aksi="jamCepat" data-j="' + j + '">' + jam(j) + '</button>'; }).join('') + '</div><p class="galat-teks" id="gJam" hidden></p>' +
          '<div class="baris"><span>Sertakan pengingat PR</span><input type="checkbox" class="toggle" id="pr"' + (d.sertakan_pr ? ' checked' : '') + '></div>' +
          '<div class="baris"><span>Bunda ikut menerima checklist</span><input type="checkbox" class="toggle" id="bt"' + (d.bunda_terima ? ' checked' : '') + '></div></section>' : '') +
        '<section class="kartu mt16"><h2 class="t-md" style="margin-bottom:8px">Riwayat kirim</h2>' + (d.riwayat.length ? d.riwayat.slice(0, 8).map(function (r) {
          return '<div class="baris"><div><p class="b1">' + esc(r.nama) + '</p><p class="b2">Checklist ' + Tgl.indo(r.tanggal, true) + ' · ' + jam(String(r.jam).slice(11, 16)) + '</p></div>' + pilStatus(r.status) + '</div>';
        }).join('') : '<p class="kecil">Belum ada riwayat.</p>') + '</section>';
      ctx.aksi('ulang', function (t) {
        konfirmasi('Kirim ulang sekarang?', 'Checklist dikirim langsung ke WhatsApp penerima ini.', { ok: 'Kirim' }).then(function (y) {
          if (y) tombolSibuk(t, function () { return T('checklist.kirimUlang', { id: t.dataset.id, tanggal: d.tanggal }, { sesudah: [['checklist.pratinjau', {}]] }); }).then(function () { toast('Masuk antrean kirim', 'ok'); ctx.ulang(); }, galatKe);
        });
      });
      ctx.aksi('salin', function (t) { var p = d.penerima.filter(function (x) { return x.id === t.dataset.i; })[0]; salin(p.pesan); });
      function atur(o) { T('keluarga.atur', o, { sesudah: [['checklist.pratinjau', {}]] }).then(function () { toast('Pengaturan disimpan', 'ok'); ctx.ulang(); }, galatKe); }
      // Revisi 2: jam kirim bisa diatur manual
      function simpanJam(v, btn) {
        var g = ctx.el.querySelector('#gJam'); g.hidden = true;
        tombolSibuk(btn, function () { return T('keluarga.atur', { jam_kirim: v }); })
          .then(function () { toast('Checklist dikirim pukul ' + jam(v) + ' WIB', 'ok'); ctx.ulang(); }, function (e) { g.textContent = e.message; g.hidden = false; });
      }
      ctx.on('submit', '#fJam', function (e, f) { e.preventDefault(); var v = f.querySelector('#jamKirim').value; if (v) simpanJam(v, f.querySelector('[type=submit]')); });
      ctx.aksi('jamCepat', function (t) { ctx.el.querySelector('#jamKirim').value = t.dataset.j; simpanJam(t.dataset.j, t); });
      ctx.on('change', '#pr', function (e, t) { atur({ sertakan_pr: t.checked }); });
      ctx.on('change', '#bt', function (e, t) { atur({ bunda_terima: t.checked }); });
    });
  }
});
function formatWa(s) { return esc(s).replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/_([^_\n]+)_/g, '<i>$1</i>'); }

/* ============================== TAGIHAN ============================== */
Router.daftar('tagihan', {
  judul: 'Tagihan', muat: function () { return [['tagihan.list', {}]]; },
  render: function (ctx) {
    return ambilSemua(this).then(function (h) {
      var d = h[0], grup = {};
      d.tagihan.forEach(function (t) { (grup[t.anak_id || '-'] = grup[t.anak_id || '-'] || []).push(t); });
      var urut = (App.boot.anak || []).map(function (a) { return a.id; }).concat(['-']).filter(function (k) { return grup[k]; });
      ctx.el.innerHTML = kepalaHal('Tagihan Sekolah &amp; Les', 'Pengingat WA otomatis H-3 &amp; H-0', '<button class="btn kecil" data-aksi="tambah">' + ic('plus', 'sm') + ' Tagihan</button>') +
        '<section class="statgrid" style="grid-template-columns:repeat(3,1fr);margin-top:0">' +
        '<div class="statk w-kuning" style="min-height:auto"><span class="lbl">Belum Dibayar</span><span class="stat" style="font-size:22px">' + rpSingkat(d.ringkasan.belum) + '</span></div>' +
        '<div class="statk w-mint" style="min-height:auto"><span class="lbl">Lunas Bulan Ini</span><span class="stat" style="font-size:22px">' + rpSingkat(d.ringkasan.lunasBulanIni) + '</span></div>' +
        '<div class="statk w-pink" style="min-height:auto"><span class="lbl">Lewat Tempo</span><span class="stat" style="font-size:22px">' + d.ringkasan.lewat + '</span></div></section>' +
        (urut.length ? urut.map(function (k) {
          var a = (App.boot.anak || []).filter(function (x) { return x.id === k; })[0];
          return '<section class="kartu mt16"><div class="flex" style="margin-bottom:8px"><span class="titik w w-' + (a ? a.warna : 'ungu') + '"></span><h2 class="t-md">' + (a ? esc(a.nama) + (a.sekolah ? ' · ' + esc(a.sekolah) + ' ' + esc(a.kelas) : '') : 'Umum') + '</h2></div>' +
            grup[k].map(function (t) {
              return '<div class="baris"><div data-aksi="ubah" data-id="' + t.id + '" style="cursor:pointer;min-width:0"><p class="b1">' + esc(t.nama) + '</p><p class="b2">' + (t.status === 'lunas' ? 'Dibayar ' + Tgl.indo(t.dibayar_pada) : 'Jatuh tempo ' + Tgl.indo(t.jatuh_tempo)) + ' · ' + rp(t.nominal) + '</p></div>' +
                '<div class="flex">' + pilStatus(t.status) + (t.status !== 'lunas' ? '<button class="btn kecil" data-aksi="lunas" data-id="' + t.id + '">Tandai Lunas</button>' : '') + '</div></div>';
            }).join('') + '</section>';
        }).join('') : '<div class="kartu mt16">' + kosong('Belum ada tagihan. Iuran dari pesan grup otomatis masuk ke sini.') + '</div>');
      ctx.aksi('lunas', function (t) {
        t.textContent = '✓'; t.classList.add('mint');
        T('tagihan.lunas', { id: t.dataset.id }, { sesudah: [['tagihan.list', {}]] }).then(function () { toast('Ditandai lunas', 'ok'); ctx.ulang(); }, function (e) { galatKe(e); ctx.ulang(); });
      });
      ctx.aksi('tambah', function () { formTagihan({}, ctx); });
      ctx.aksi('ubah', function (t) { formTagihan(d.tagihan.filter(function (x) { return x.id === t.dataset.id; })[0], ctx); });
    });
  }
});
function formTagihan(t, ctx) {
  var l = lembar({ judul: t.id ? 'Ubah tagihan' : 'Tagihan baru', isi: '<form id="fTg"><label class="field"><span>Nama tagihan</span><input class="input" name="nama" value="' + esc(t.nama || '') + '" placeholder="SPP Januari" required></label>' +
    '<label class="field"><span>Anak</span><select class="input" name="anak_id">' + opsiAnak(t.anak_id, true) + '</select></label><div class="dua"><label class="field"><span>Nominal (Rp)</span><input class="input" name="nominal" inputmode="numeric" value="' + (t.nominal || '') + '" required></label>' +
    '<label class="field"><span>Jatuh tempo</span><input class="input" type="date" name="jatuh_tempo" value="' + esc(t.jatuh_tempo || App.boot.hariIni) + '" required></label></div>' +
    (t.status === 'lunas' ? '<button type="button" class="btn sekunder penuh" data-batal>Batalkan status lunas</button>' : '') + '</form>',
    kaki: (t.id ? '<button class="btn bahaya" data-hapus>' + ic('trash', 'sm') + '</button>' : '<button class="btn sekunder" data-tutup>Batal</button>') + '<button class="btn" data-ok>Simpan</button>' });
  l.el.querySelector('[data-ok]').onclick = function () {
    var d = bacaForm(l.el.querySelector('#fTg')); d.nominal = Number(String(d.nominal).replace(/\D/g, '')); d.id = t.id;
    tombolSibuk(this, function () { return T('tagihan.simpan', d, { sesudah: [['tagihan.list', {}]] }); }).then(function () { l.tutup(); toast('Tagihan disimpan', 'ok'); ctx.ulang(); }, galatKe);
  };
  var hp = l.el.querySelector('[data-hapus]'); if (hp) hp.onclick = function () { tombolSibuk(hp, function () { return T('tagihan.hapus', { id: t.id }, { sesudah: [['tagihan.list', {}]] }); }).then(function () { l.tutup(); ctx.ulang(); }, galatKe); };
  var bt = l.el.querySelector('[data-batal]'); if (bt) bt.onclick = function () { T('tagihan.lunas', { id: t.id, batal: true }, { sesudah: [['tagihan.list', {}]] }).then(function () { l.tutup(); ctx.ulang(); }, galatKe); };
}

/* ============================== KELUARGA & PENERIMA ============================== */
var PERAN_P = [['ART', 'ART'], ['sopir', 'Sopir'], ['nenek', 'Nenek/Eyang'], ['kakek', 'Kakek'], ['ayah', 'Ayah'], ['lainnya', 'Lainnya']];
Router.daftar('keluarga', {
  judul: 'Keluarga', muat: function () { return [['keluarga.data', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.hari = st.hari || 1;
    return ambilSemua(this).then(function (h) {
      var d = h[0], k = d.keluarga, boleh = d.boleh;
      var rutinHari = d.rutin.filter(function (r) { return r.hari.indexOf(st.hari) > -1; }).sort(function (a, b) { return (a.jam_mulai || '99') < (b.jam_mulai || '99') ? -1 : 1; });
      ctx.el.innerHTML = kepalaHal('Keluarga &amp; Penerima', 'Profil anak, jadwal rutin, dan tautan pengasuh', boleh.atur ? '<a class="btn sekunder kecil" href="#/langganan">' + ic('crown', 'sm') + ' Langganan</a>' : '') +
        '<div class="banner ungu"><span class="kecil tebal">Kuota aktif: ' + d.anak.length + ' dari ' + k.kuota_anak + ' anak</span>' + (d.anak.length >= k.kuota_anak && boleh.atur ? '<a class="kecil tebal" href="#/langganan">Tambah anak ke-3</a>' : '<button class="btn kecil" data-aksi="anak">' + ic('plus', 'sm') + ' Anak</button>') + '</div>' +
        '<section class="grid2 mt16">' + d.anak.map(function (a) {
          return '<article class="kartu" style="margin:0"><div class="antara"><div class="flex"><button type="button" class="av-tombol" data-aksi="avatarAnak" data-id="' + a.id + '" aria-label="Ubah foto atau karakter ' + esc(a.nama) + '">' + avatarAnak(a, 'md') + '</button><div><h2 class="t-md">' + esc(a.nama) + '</h2><p class="kecil" style="margin:0">' + esc(a.sekolah || '-') + ' · ' + esc(a.kelas || '-') + '</p></div></div>' +
            '<button class="btn-ikon datar" data-aksi="anak" data-id="' + a.id + '" aria-label="Edit ' + esc(a.nama) + '">' + ic('edit', 'sm') + '</button></div></article>';
        }).join('') + '</section>' +
        '<section class="kartu mt16"><div class="judul-bagian"><h2 class="t-md">Jadwal Rutin</h2><button class="btn kecil sekunder" data-aksi="rutin">' + ic('plus', 'sm') + ' Rutin</button></div><div class="chips">' +
        [1, 2, 3, 4, 5, 6, 7].map(function (x) { return '<button class="chip' + (st.hari === x ? ' aktif' : '') + '" data-aksi="hari" data-h="' + x + '">' + HARI3[x] + '</button>'; }).join('') + '</div><div class="baris-list mt8">' +
        (rutinHari.length ? rutinHari.map(function (r) {
          return '<div class="baris" data-aksi="rutin" data-id="' + r.id + '" style="cursor:pointer"><div class="kiri"><span class="titik w w-' + warnaAnak(r.anak_id) + '"></span><div><p class="b1">' + (r.jam_mulai ? jam(r.jam_mulai) + ' · ' : '') + esc(r.judul) + '</p><p class="b2">' + esc(namaAnak(r.anak_id)) + (r.barang ? ' · ' + esc(r.barang) : '') + (r.penanggung_jawab ? ' · ' + esc(r.penanggung_jawab) : '') + '</p></div></div>' + pilAnak(r.anak_id) + '</div>';
        }).join('') : '<p class="kecil">Belum ada jadwal rutin hari ' + HARI[st.hari] + '.</p>') + '</div></section>' +
        '<section class="kartu mt16" id="bagJenis"><div class="judul-bagian"><h2 class="t-md">Jenis Agenda</h2><button class="btn kecil sekunder" data-aksi="jenisBaru">' + ic('plus', 'sm') + ' Jenis</button></div>' +
        '<p class="cap" style="margin:0 0 8px">Jenis bawaan tetap ada. Tambahkan jenis sendiri, misalnya Mengaji atau Renang.</p><div class="chips bungkus">' +
        App.boot.jenis.map(function (j) { return j.kustom ? '<button class="chip jenis-chip kustom" data-aksi="jenisUbah" data-id="' + esc(j.id) + '">' + ic(j.ikon || 'star', 'sm') + ' ' + esc(j.label) + ' ' + ic('edit', 'sm') + '</button>' : '<span class="chip jenis-chip">' + ic(j.ikon || 'event', 'sm') + ' ' + esc(j.label) + '</span>'; }).join('') + '</div></section>' +
        '<section class="kartu mt16"><div class="judul-bagian"><h2 class="t-md">Penerima Checklist</h2>' + (boleh.kelolaPenerima ? '<button class="btn kecil" data-aksi="penerima">' + ic('useradd', 'sm') + ' Tambah Penerima</button>' : '') + '</div>' +
        (d.penerima.length ? d.penerima.map(function (p) {
          return '<article class="kartu" style="background:#fff;box-shadow:none;margin-top:10px"><div class="antara"><div><div class="flex"><p class="tebal" style="margin:0">' + esc(p.nama) + '</p><span class="pil ungu">' + esc(p.peran) + '</span>' + (p.opt_out ? '<span class="pil merah">Balas STOP</span>' : '') + '</div>' +
            '<p class="kecil" style="margin:2px 0 0">' + esc(p.wa) + ' · ' + (p.anak.length ? p.anak.map(namaAnak).join(', ') : 'Semua anak') + '</p></div>' +
            (boleh.kelolaPenerima ? '<input type="checkbox" class="toggle" data-terima="' + p.id + '"' + (p.terima && !p.opt_out ? ' checked' : '') + ' aria-label="Terima checklist ' + esc(p.nama) + '">' : pilStatus(p.terima ? 'aktif' : 'belum')) + '</div>' +
            (boleh.kelolaPenerima ? '<div class="flex bungkus mt12">' + (p.punya_tautan ? '<button class="btn sekunder kecil" data-aksi="salinT" data-u="' + esc(p.tautan) + '">' + ic('copy', 'sm') + ' Salin Tautan Pengasuh</button><button class="btn bahaya kecil" data-aksi="cabut" data-id="' + p.id + '">Cabut Akses</button>'
              : '<button class="btn sekunder kecil" data-aksi="tautanBaru" data-id="' + p.id + '">' + ic('link', 'sm') + ' Buat tautan baru</button>') + '<button class="btn-ikon datar" data-aksi="penerima" data-id="' + p.id + '" aria-label="Ubah">' + ic('edit', 'sm') + '</button></div>' : '') + '</article>';
        }).join('') : kosong('Tambahkan ART, sopir, nenek, atau Ayah agar ikut menerima checklist.')) + '</section>' +
        (boleh.atur ? '<section class="kartu mt16"><div class="judul-bagian"><h2 class="t-md">Ortu Kedua (bisa masuk app)</h2><button class="btn kecil sekunder" data-aksi="ortu">' + ic('useradd', 'sm') + ' Undang</button></div>' +
          d.ortu.map(function (u) { return '<div class="baris"><div><p class="b1">' + esc(u.nama) + '</p><p class="b2">' + (u.peran === 'bunda' ? 'Ortu Utama' : 'Ortu Kedua') + ' · ' + esc(u.wa) + '</p></div>' + (u.peran === 'ortu2' ? '<button class="btn bahaya kecil" data-aksi="hapusOrtu" data-id="' + u.id + '">Cabut</button>' : '') + '</div>'; }).join('') + '</section>' +
          '<section class="kartu mt16"><h2 class="t-md" style="margin-bottom:12px">Profil &amp; Salinan Google Sheet</h2><form id="fProfil"><label class="field"><span>Nama panggilan Bunda</span><input class="input" name="nama_bunda" value="' + esc(k.nama_bunda) + '"></label>' +
          '<label class="field"><span>Email Google (untuk salinan Sheet)</span><input class="input" type="email" name="email_google" value="' + esc(k.email_google || '') + '" placeholder="bunda@gmail.com"></label><button class="btn" type="submit">Simpan profil</button></form></section>' : '');
      ctx.aksi('hari', function (t) { st.hari = Number(t.dataset.h); ctx.ulang(); });
      ctx.aksi('jenisBaru', function () { formJenis({}, function () { ctx.ulang(); }); });
      ctx.aksi('jenisUbah', function (t) { formJenis(App.boot.jenis.filter(function (j) { return j.id === t.dataset.id; })[0], function () { ctx.ulang(); }); });
      ctx.aksi('anak', function (t) { formAnak(d.anak.filter(function (a) { return a.id === t.dataset.id; })[0] || {}, function () { ctx.ulang(); }); });
      ctx.aksi('avatarAnak', function (t) { var a = d.anak.filter(function (x) { return x.id === t.dataset.id; })[0]; if (a) formAvatarAnak(a, function () { ctx.ulang(); }); });
      ctx.aksi('rutin', function (t) { formRutin(d.rutin.filter(function (r) { return r.id === t.dataset.id; })[0] || { hari: [st.hari] }, function () { ctx.ulang(); }); });
      ctx.aksi('penerima', function (t) { formPenerima(d.penerima.filter(function (p) { return p.id === t.dataset.id; })[0] || {}, function () { ctx.ulang(); }); });
      ctx.aksi('salinT', function (t) { salin(tautanP(t.dataset.u)); });
      ctx.aksi('cabut', function (t) { konfirmasi('Cabut akses tautan?', 'Tautan lama langsung tidak bisa dibuka. Anda bisa membuat tautan baru kapan saja.', { ok: 'Cabut', bahaya: true }).then(function (y) { if (y) T('penerima.cabut', { id: t.dataset.id }, { sesudah: [['keluarga.data', {}]] }).then(function () { toast('Akses dicabut', 'ok'); ctx.ulang(); }, galatKe); }); });
      ctx.aksi('tautanBaru', function (t) { T('penerima.tautanBaru', { id: t.dataset.id }, { sesudah: [['keluarga.data', {}]] }).then(function (r) { salin(tautanP(r.tautan)); ctx.ulang(); }, galatKe); });
      ctx.aksi('ortu', function () { formOrtu(function () { ctx.ulang(); }); });
      ctx.aksi('hapusOrtu', function (t) { konfirmasi('Cabut akses ortu kedua?', 'Orang ini tidak bisa masuk app lagi.', { ok: 'Cabut', bahaya: true }).then(function (y) { if (y) T('ortu.hapus', { id: t.dataset.id }, { sesudah: [['keluarga.data', {}]] }).then(function () { ctx.ulang(); }, galatKe); }); });
      ctx.on('change', '[data-terima]', function (e, t) { T('penerima.terima', { id: t.dataset.terima, terima: t.checked }, { sesudah: [['keluarga.data', {}]] }).then(function () { toast(t.checked ? 'Akan menerima checklist' : 'Tidak menerima checklist', 'ok'); }, function (er) { galatKe(er); ctx.ulang(); }); });
      ctx.on('submit', '#fProfil', function (e, f) { e.preventDefault(); tombolSibuk(f.querySelector('button'), function () { return T('keluarga.atur', bacaForm(f), { sesudah: [['keluarga.data', {}], ['auth.boot', {}]] }); }).then(function () { toast('Profil disimpan', 'ok'); T('auth.boot', {}, { diam: true }).then(function (b) { Sesi.terapkanBoot(b); }); ctx.ulang(); }, galatKe); });
    });
  }
});
/** Tautan pengasuh: bila APP_URL belum diatur (atau mode demo), pakai alamat app yang sedang dibuka. */
function tautanP(u) { var i = String(u || '').indexOf('pengasuh.html'); if (i < 0) return u; return (DEMO || !/^https?:\/\//.test(u)) ? location.href.split('#')[0].split('?')[0].replace(/[^\/]*$/, '') + u.slice(i) + (DEMO ? '' : '') : u; }
function formAnak(a, selesai) {
  var l = lembar({ judul: a.id ? 'Ubah ' + a.nama : 'Tambah anak', isi: '<form id="fAn"><label class="field"><span>Nama panggilan</span><input class="input" name="nama" value="' + esc(a.nama || '') + '" required></label>' +
    '<div class="dua"><label class="field"><span>Sekolah</span><input class="input" name="sekolah" value="' + esc(a.sekolah || '') + '"></label><label class="field"><span>Kelas</span><input class="input" name="kelas" value="' + esc(a.kelas || '') + '"></label></div>' +
    '<div class="field"><span>Warna label anak</span><div class="chips">' + ['biru', 'pink', 'kuning', 'mint', 'ungu'].map(function (w) { return '<label class="chip"><input type="radio" name="warna" value="' + w + '"' + ((a.warna || 'biru') === w ? ' checked' : '') + '><span class="titik w w-' + w + '"></span>' + w.charAt(0).toUpperCase() + w.slice(1) + '</label>'; }).join('') + '</div></div></form>',
    kaki: (a.id ? '<button class="btn bahaya" data-hapus>Nonaktifkan</button>' : '<button class="btn sekunder" data-tutup>Batal</button>') + '<button class="btn" data-ok>Simpan</button>' });
  l.el.querySelector('[data-ok]').onclick = function () {
    var d = bacaForm(l.el.querySelector('#fAn')); d.id = a.id;
    tombolSibuk(this, function () { return T('anak.simpan', d, { sesudah: [['keluarga.data', {}], ['auth.boot', {}]] }); }).then(function (r, x) { l.tutup(); toast('Data anak disimpan', 'ok'); return T('auth.boot', {}, { diam: true }).then(function (b) { Sesi.terapkanBoot(b); selesai(r); }); }, galatKe);
  };
  var hp = l.el.querySelector('[data-hapus]'); if (hp) hp.onclick = function () { konfirmasi('Nonaktifkan ' + esc(a.nama) + '?', 'Agenda anak ini tidak lagi masuk checklist.', { ok: 'Nonaktifkan', bahaya: true }).then(function (y) { if (y) T('anak.hapus', { id: a.id }).then(function () { l.tutup(); T('auth.boot', {}, { diam: true }).then(function (b) { Sesi.terapkanBoot(b); selesai(); }); }, galatKe); }); };
}
function formRutin(r, selesai) {
  var l = lembar({ judul: r.id ? 'Ubah jadwal rutin' : 'Jadwal rutin baru', isi: '<form id="fRu"><label class="field"><span>Judul</span><input class="input" name="judul" value="' + esc(r.judul || '') + '" placeholder="Les Matematika / Seragam Batik" required></label>' +
    '<div class="dua"><label class="field"><span>Anak</span><select class="input" name="anak_id">' + opsiAnak(r.anak_id, true) + '</select></label><label class="field"><span>Jenis</span><select class="input" name="jenis">' + opsiJenis(r.jenis || 'les') + '</select></label></div>' +
    '<div class="field"><span>Hari</span><div class="hari-pilih">' + [1, 2, 3, 4, 5, 6, 7].map(function (x) { return '<label><input type="checkbox" name="hari" data-multi="1" value="' + x + '"' + ((r.hari || []).indexOf(x) > -1 ? ' checked' : '') + '><span>' + HARI3[x] + '</span></label>'; }).join('') + '</div></div>' +
    '<div class="dua"><label class="field"><span>Jam mulai</span><input class="input" type="time" name="jam_mulai" value="' + esc(r.jam_mulai || '') + '"></label><label class="field"><span>Jam selesai</span><input class="input" type="time" name="jam_selesai" value="' + esc(r.jam_selesai || '') + '"></label></div>' +
    '<label class="field"><span>Barang dibawa</span><input class="input" name="barang" value="' + esc(r.barang || '') + '" placeholder="Buku kotak, botol minum"></label><label class="field"><span>Siapa antar/jemput</span><input class="input" name="penanggung_jawab" value="' + esc(r.penanggung_jawab || '') + '"></label></form>',
    kaki: (r.id ? '<button class="btn bahaya" data-hapus>' + ic('trash', 'sm') + '</button>' : '<button class="btn sekunder" data-tutup>Batal</button>') + '<button class="btn" data-ok>Simpan</button>' });
  pasangJenisBaru(l.el.querySelector('#fRu [name=jenis]'));
  l.el.querySelector('[data-ok]').onclick = function () {
    var d = bacaForm(l.el.querySelector('#fRu')); d.id = r.id; d.hari = (d.hari || []).map(Number);
    tombolSibuk(this, function () { return T('rutin.simpan', d, { sesudah: [['keluarga.data', {}]] }); }).then(function () { l.tutup(); toast('Jadwal rutin disimpan', 'ok'); selesai(); }, galatKe);
  };
  var hp = l.el.querySelector('[data-hapus]'); if (hp) hp.onclick = function () { T('rutin.hapus', { id: r.id }, { sesudah: [['keluarga.data', {}]] }).then(function () { l.tutup(); selesai(); }, galatKe); };
}
function formPenerima(p, selesai) {
  var l = lembar({ judul: p.id ? 'Ubah penerima' : 'Tambah penerima', isi: '<form id="fPn"><label class="field"><span>Nama</span><input class="input" name="nama" value="' + esc(p.nama || '') + '" placeholder="Mbak Sari" required></label>' +
    '<div class="dua"><label class="field"><span>Peran</span><select class="input" name="peran">' + PERAN_P.map(function (x) { return '<option value="' + x[0] + '"' + (p.peran === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' +
    '<label class="field"><span>Nomor WhatsApp</span><input class="input" name="wa" type="tel" inputmode="numeric" value="' + esc(p.wa || '') + '" placeholder="0857..." required></label></div>' +
    '<div class="field"><span>Anak yang diurus (kosong = semua)</span><div class="chips bungkus">' + (App.boot.anak || []).map(function (a) { return '<label class="chip"><input type="checkbox" name="anak" data-multi="1" value="' + a.id + '"' + ((p.anak || []).indexOf(a.id) > -1 ? ' checked' : '') + '>' + esc(a.nama) + '</label>'; }).join('') + '</div></div>' +
    '<p class="cap">Pengasuh menerima checklist tanpa nominal tagihan, plus tautan pribadi untuk mencentang "tas siap", "sudah dijemput", dan "PR sudah".</p></form>',
    kaki: (p.id ? '<button class="btn bahaya" data-hapus>' + ic('trash', 'sm') + '</button>' : '<button class="btn sekunder" data-tutup>Batal</button>') + '<button class="btn" data-ok>Simpan</button>' });
  l.el.querySelector('[data-ok]').onclick = function () {
    var d = bacaForm(l.el.querySelector('#fPn')); d.id = p.id;
    tombolSibuk(this, function () { return T('penerima.simpan', d, { sesudah: [['keluarga.data', {}]] }); }).then(function (r) { l.tutup(); toast('Penerima disimpan', 'ok'); if (r.tautan) salin(tautanP(r.tautan)); selesai(); }, galatKe);
  };
  var hp = l.el.querySelector('[data-hapus]'); if (hp) hp.onclick = function () { konfirmasi('Hapus penerima?', 'Penerima ini tidak lagi menerima checklist dan tautannya tidak berlaku.', { ok: 'Hapus', bahaya: true }).then(function (y) { if (y) T('penerima.hapus', { id: p.id }, { sesudah: [['keluarga.data', {}]] }).then(function () { l.tutup(); selesai(); }, galatKe); }); };
}
function formOrtu(selesai) {
  var l = lembar({ judul: 'Undang ortu kedua', isi: '<form id="fOr"><label class="field"><span>Nama</span><input class="input" name="nama" placeholder="Ayah Andi" required></label><label class="field"><span>Nomor WhatsApp</span><input class="input" name="wa" type="tel" inputmode="numeric" required></label>' +
    '<p class="cap">Ortu kedua bisa mengelola agenda, tagihan, dan jadwal, tetapi tidak bisa mengubah langganan, pembayaran, atau menghapus data.</p></form>', kaki: '<button class="btn sekunder" data-tutup>Batal</button><button class="btn" data-ok>Undang</button>' });
  l.el.querySelector('[data-ok]').onclick = function () { var d = bacaForm(l.el.querySelector('#fOr')); tombolSibuk(this, function () { return T('ortu.undang', d, { sesudah: [['keluarga.data', {}]] }); }).then(function () { l.tutup(); toast('Undangan dikirim lewat WhatsApp', 'ok'); selesai(); }, galatKe); };
}

/* ============================== LANGGANAN ============================== */
Router.daftar('langganan', {
  judul: 'Langganan', peran: ['bunda', 'admin'], muat: function () { return [['langganan.data', {}]]; },
  render: function (ctx) {
    return ambilSemua(this).then(function (h) {
      var d = h[0], k = d.keluarga, aktif = k.status === 'aktif', paket = d.produk.filter(function (p) { return p.jenis === 'paket'; }), addon = d.produk.filter(function (p) { return p.jenis !== 'paket'; });
      var persen = aktif ? Math.max(4, Math.min(100, Math.round(k.sisa_hari / 183 * 100))) : 0;
      var kreditHari = d.kredit.reduce(function (s, x) { return s + x.hari; }, 0);
      // Revisi 2: tampilan Langganan ditata ulang (kartu status, kartu harga, add-on, garansi, riwayat) dan mahkota tidak lagi menutupi tulisan.
      var namaPaket = (d.produk.filter(function (p) { return p.id === k.paket; })[0] || { nama: 'Semester Tenang' }).nama;
      var hero = aktif
        ? '<section class="lg-hero aktif"><div class="lg-atas"><div class="lg-teks"><span class="pil lg-pil">' + ic('checkc', 'sm') + ' Paket aktif</span><h2>' + esc(namaPaket) + '</h2>' +
          '<p>Berlaku sampai ' + Tgl.indo(k.berlaku_sampai, true) + ' · maks. ' + k.kuota_anak + ' anak</p></div><div class="lg-mahkota"><img src="img/mahkota-3d.webp" alt="" width="72" height="72"></div></div>' +
          '<div class="lg-sisa"><div><b>' + k.sisa_hari + '</b><span>hari tersisa</span></div><div class="lg-bar"><div class="progres"><div style="width:' + persen + '%"></div></div><span>' + persen + '%</span></div></div></section>'
        : '<section class="lg-hero belum"><div class="lg-atas"><div class="lg-teks"><span class="pil lg-pil">' + (k.status === 'habis' ? 'Masa aktif habis' : 'Belum berlangganan') + '</span><h2>Aktifkan Semester Tenang</h2>' +
          '<p>Checklist WhatsApp malam mulai terkirim ke seisi rumah setelah paket aktif.</p></div><div class="lg-mahkota"><img src="img/mahkota-3d.webp" alt="" width="72" height="72"></div></div></section>';
      var batasRefund = (d.refund && d.refund.batasHari) || Number(App.boot.setting.REFUND_MALAM) || 21;
      var fitur = ['Checklist WhatsApp tiap malam', 'Info grup kelas dirapikan AI', 'Garansi Jam 8 Malam', 'Uang kembali ' + batasRefund + ' hari pertama'];
      var kursiPersen = d.kursi.total ? Math.round(d.kursi.terjual / d.kursi.total * 100) : 0;
      var paketHtml = aktif ? '' : '<section class="mt16"><div class="judul-bagian"><h2 class="t-md">Pilih paket</h2><span class="cap">' + d.kursi.sisa + ' dari ' + d.kursi.total + ' kursi pendiri tersisa</span></div>' +
        '<div class="lg-kursi"><div style="width:' + kursiPersen + '%"></div></div><div class="lg-harga">' + paket.map(function (p) {
          var unggul = p.id === 'semester_pendiri', per = p.hari >= 150 ? '/ semester' : '/ bulan', harian = p.hari ? Math.round(p.harga / p.hari) : 0;
          return '<article class="lg-hk' + (unggul ? ' unggul' : '') + (p.tersedia ? '' : ' habis') + '">' + '<span class="lg-lencana">' + (unggul ? 'Paling hemat · kursi pendiri' : p.id === 'bulanan' ? 'Coba dulu' : 'Harga normal') + '</span>' +
            '<h3>' + esc(p.nama) + '</h3><p class="lg-nominal">' + rp(p.harga) + ' <small>' + per + '</small></p>' + (harian ? '<p class="cap" style="margin:0">± ' + rp(harian) + ' per hari · ' + p.hari + ' hari</p>' : '') +
            '<ul class="lg-fitur">' + fitur.map(function (f) { return '<li>' + ic('checkc', 'sm') + esc(f) + '</li>'; }).join('') + '</ul>' +
            '<button class="btn penuh' + (unggul ? '' : ' sekunder') + '" data-aksi="beli" data-p="' + p.id + '"' + (p.tersedia ? '' : ' disabled') + '>' + (p.tersedia ? 'Pilih paket ini' : 'Kursi habis') + '</button></article>';
        }).join('') + '</div></section>';
      var IKON_ADDON = { anak_ketiga: 'useradd' };
      var addonHtml = addon.length ? '<section class="mt16"><div class="judul-bagian"><h2 class="t-md">Add-on</h2><span class="cap">Tambahkan kapan saja</span></div><div class="lg-addon">' + addon.map(function (p) {
        return '<article class="lg-ao"><div class="lg-ao-ik w-biru">' + ic(IKON_ADDON[p.id] || 'plus') + '</div><div class="lg-ao-teks"><b>' + esc(p.nama) + '</b><span class="tebal">' + rp(p.harga) + '</span></div>' +
          '<button class="btn kecil sekunder" data-aksi="beli" data-p="' + p.id + '">Tambah</button></article>';
      }).join('') + '</div></section>' : '';
      var garansiHtml = '<section class="kartu lg-garansi"><div class="antara"><div class="flex"><span class="lg-ik-bulat">' + ic('shield') + '</span><div><h2 class="t-md">Garansi Jam 8 Malam</h2><p class="cap" style="margin:0">Terlambat lewat ' + jam(App.boot.setting.GARANSI_BATAS || '20:15') + ' = kredit 7 hari gratis</p></div></div>' +
        '<span class="pil mint">' + kreditHari + ' hari kredit</span></div>' +
        (d.garansi.length ? '<div class="lg-malam mt12">' + d.garansi.map(function (g) {
          return '<div class="lg-m' + (g.tepat ? '' : ' telat') + '" title="' + esc(Tgl.indo(g.tanggal) + ' · ' + jam(g.jam)) + '"><span>' + Tgl.indo(g.tanggal) + '</span><b>' + jam(g.jam) + '</b><i>' + (g.tepat ? 'Tepat' : 'Telat') + '</i></div>';
        }).join('') + '</div>' : '<p class="cap mt8" style="margin-bottom:0">Riwayat muncul setelah checklist pertama terkirim.</p>') + '</section>';
      var riwayatHtml = '<section class="kartu mt16"><h2 class="t-md" style="margin-bottom:4px">Riwayat Pembayaran</h2>' + (d.pembayaran.length ? '<div class="baris-list">' + d.pembayaran.map(function (b) {
        return '<div class="baris lg-rw"><div class="kiri"><span class="lg-ik-kecil">' + ic('receipt', 'sm') + '</span><div><p class="b1">' + esc(b.nama) + '</p><p class="b2">' + esc(String(b.dibayar || b.dibuat).slice(0, 10)) +
          (b.metode_dipakai ? ' · ' + esc(b.metode_dipakai) : '') + (b.promo ? ' · ' + esc(b.promo) : '') + (b.refund ? ' · Refund ' + esc(b.refund) : '') + '</p></div></div>' +
          '<div class="lg-rw-kanan"><b>' + rp(b.nominal) + '</b>' + pilStatus(b.status) + '</div></div>';
      }).join('') + '</div>' : '<p class="kecil">Belum ada pembayaran.</p>') + '</section>';
      var dataHtml = '<section class="kartu mt16 lg-data"><h2 class="t-md">Data &amp; privasi</h2>' +
        (d.refund.boleh ? '<button class="btn garis penuh mt12" data-aksi="refund">Minta Uang Kembali (hari ke-' + d.refund.malamKe + ' dari ' + batasRefund + ')</button>'
          : d.refund.status ? '<div class="banner kuning mt12"><p class="kecil">Permintaan uang kembali: <b>' + esc(d.refund.status) + '</b></p></div>'
          : d.refund.habis ? '<p class="cap mt12">Masa garansi uang kembali ' + batasRefund + ' hari sudah habis (uang tidak dapat dikembalikan).</p>' : '') +
        '<button class="btn sekunder penuh mt12" data-aksi="salinan">' + ic('download', 'sm') + ' Unduh Semua Data (Google Sheet)</button>' +
        '<button class="lg-hapus" data-aksi="hapusData">' + ic('trash', 'sm') + ' Hapus seluruh data keluarga</button></section>';
      ctx.el.innerHTML = kepalaHal('Langganan &amp; Garansi', 'Paket, garansi, dan riwayat pembayaran', '', '#/keluarga') + hero +
        '<div class="lg-grid"><div>' + paketHtml + addonHtml + '</div><div>' + garansiHtml + riwayatHtml + dataHtml + '</div></div>';
      ctx.aksi('beli', function (t) { bayar(t.dataset.p, ctx, t); });
      ctx.aksi('refund', function () {
        var l = lembar({ judul: 'Minta uang kembali', isi: '<p class="kecil">Sesuai garansi, uang kembali penuh dalam ' + batasRefund + ' hari pertama. Setelah ' + batasRefund + ' hari garansi habis, uang tidak dapat dikembalikan. Tim kami memproses paling lambat 3 hari kerja.</p><label class="field"><span>Alasan (boleh dikosongkan)</span><textarea class="input" id="alasan" style="min-height:90px"></textarea></label>', kaki: '<button class="btn sekunder" data-tutup>Batal</button><button class="btn bahaya" data-ok>Kirim permintaan</button>' });
        l.el.querySelector('[data-ok]').onclick = function () { tombolSibuk(this, function () { return T('langganan.refund', { alasan: l.el.querySelector('#alasan').value }, { sesudah: [['langganan.data', {}]] }); }).then(function () { l.tutup(); toast('Permintaan terkirim', 'ok'); ctx.ulang(); }, galatKe); };
      });
      ctx.aksi('salinan', function (t) { tombolSibuk(t, function () { return T('data.salinan', {}); }).then(function (r) { toast('Salinan Google Sheet diperbarui', 'ok'); window.open(r.url, '_blank', 'noopener'); }, galatKe); });
      ctx.aksi('hapusData', function () {
        var l = lembar({ judul: 'Hapus seluruh data keluarga', isi: '<p class="kecil">Semua anak, agenda, jadwal, penerima, dan tagihan akan dihapus permanen. Catatan pembayaran tetap disimpan untuk keperluan kwitansi. Ketik <b>HAPUS</b> untuk mengonfirmasi.</p><input class="input" id="ketik" autocomplete="off">', kaki: '<button class="btn sekunder" data-tutup>Batal</button><button class="btn bahaya" data-ok>Hapus permanen</button>' });
        l.el.querySelector('[data-ok]').onclick = function () { tombolSibuk(this, function () { return T('data.hapusSemua', { konfirmasi: l.el.querySelector('#ketik').value.trim() }); }).then(function () { l.tutup(); Sesi.hapus(); App.layarMasuk(); toast('Data keluarga sudah dihapus', 'ok'); }, galatKe); };
      });
    });
  }
});
/** Lembar bayar. Revisi 1: metode bayar + kode promo. Revisi 2: hanya MEMBACA (bayar.siapkan, tanpa "menunggu bayar"),
 *  QRIS dinamis bernominal digambar di HP, baris pembayaran baru dibuat saat bukti diunggah. */
function bayar(produk, ctx, btn, promo) {
  var p = { produk: produk }; if (promo) p.promo = promo;
  return tombolSibuk(btn, function () { return Q('bayar.siapkan', p); }).then(function (r) { lembarBayar(r, ctx, produk, promo || ''); }, galatKe);
}
function gambarQris(el) {
  muatJs('js/lib/qrcode.min.js?v=' + CFG.VERSI).then(function () {
    el.querySelectorAll('[data-qris]').forEach(function (w) {
      var q = qrcode(0, 'M'); q.addData(w.getAttribute('data-qris')); q.make();
      w.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); w.classList.add('siap');
    });
  }, function () { el.querySelectorAll('[data-qris]').forEach(function (w) { w.innerHTML = '<p class="kecil">QRIS belum bisa ditampilkan. Periksa koneksi lalu buka ulang.</p>'; }); });
}
/** Revisi 3: unduh gambar PNG QRIS dinamis (beresolusi tajam + nominal) atau QRIS statis untuk customer yang akan bayar. */
function simpanUnduhan(url, namaBerkas) {
  var a = document.createElement('a'); a.href = url; a.download = namaBerkas; a.rel = 'noopener';
  document.body.appendChild(a); a.click();
  setTimeout(function () { if (/^blob:/.test(url)) URL.revokeObjectURL(url); a.remove(); }, 1000);
}
function unduhQrisDinamis(payload, nama, nominal) {
  return muatJs('js/lib/qrcode.min.js?v=' + CFG.VERSI).then(function () {
    var q = qrcode(0, 'M'); q.addData(payload); q.make();
    var n = q.getModuleCount(), pad = 44, qSize = 560, cell = Math.floor(qSize / n), real = cell * n;
    var w = real + pad * 2, h = real + pad * 2 + 170;
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var g = c.getContext('2d');
    g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#5B4BD6'; g.fillRect(0, 0, w, 86);
    g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.font = '700 26px "Plus Jakarta Sans", system-ui, sans-serif';
    g.fillText(nama || 'QRIS Tas Beres', w / 2, 42);
    g.font = '600 16px "Plus Jakarta Sans", system-ui, sans-serif';
    g.fillText('Scan dari m-banking / e-wallet · nominal terisi otomatis', w / 2, 68);
    var ox = Math.floor((w - real) / 2), oy = 86 + pad;
    g.fillStyle = '#1E1B4B';
    for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(ox + k * cell, oy + r * cell, cell, cell);
    g.fillStyle = '#1E1B4B'; g.font = '800 32px "Plus Jakarta Sans", system-ui, sans-serif';
    g.fillText(rp(nominal), w / 2, oy + real + 52);
    g.fillStyle = '#5D5982'; g.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif';
    g.fillText('Tas Beres · Semester Tenang', w / 2, oy + real + 82);
    var berkas = 'QRIS-TasBeres-' + (nominal || 'bayar') + '.png';
    if (c.toBlob) c.toBlob(function (b) { simpanUnduhan(URL.createObjectURL(b), berkas); toast('QRIS diunduh', 'ok'); }, 'image/png');
    else { simpanUnduhan(c.toDataURL('image/png'), berkas); toast('QRIS diunduh', 'ok'); }
  });
}
function unduhQrisGambar(src, nama, nominal) {
  var berkas = 'QRIS-TasBeres-' + (nominal || 'bayar') + '.png';
  if (/^data:image\//.test(src)) { simpanUnduhan(src, berkas); toast('QRIS diunduh', 'ok'); return; }
  fetch(src).then(function (r) { return r.blob(); }).then(function (b) { simpanUnduhan(URL.createObjectURL(b), berkas); toast('QRIS diunduh', 'ok'); })
    .catch(function () { window.open(src, '_blank', 'noopener'); });
}
function lembarBayar(r, ctx, produk, promo) {
  var b = r.bayar, ins = r.instruksi, metode = ins.metode || [], tunggu = b.status === 'menunggu_verifikasi';
  var daftarMetode = metode.length ? '<div class="metode" role="radiogroup" aria-label="Metode pembayaran">' + metode.map(function (m, i) {
    return '<label class="m"><input type="radio" name="metode" value="' + esc(m.id) + '"' + (i === 0 ? ' checked' : '') + '><div><p class="tebal" style="margin:0">' + esc(m.nama) + ' <span class="pil ungu">' + esc(m.jenis_label) + '</span>' +
      (m.qris ? ' <span class="pil mint">Nominal otomatis</span>' : '') + '</p>' +
      (m.nomor ? '<p class="kecil" style="margin:4px 0 0"><span class="salin-no">' + esc(m.nomor) + '</span> <button type="button" class="btn-ikon datar" data-salin-no="' + esc(m.nomor) + '" aria-label="Salin nomor">' + ic('copy', 'sm') + '</button>' + (m.atas_nama ? '<br>a.n. ' + esc(m.atas_nama) : '') + '</p>' : '') +
      (m.qris ? '<div class="qris-dinamis" data-qris="' + esc(m.qris) + '" role="img" aria-label="QRIS ' + esc(m.nama) + ' senilai ' + rp(ins.nominal) + '"><span class="sk" style="display:block;width:100%;height:100%"></span></div><p class="cap" style="margin:4px 0 0;text-align:center">Scan dengan m-banking / e-wallet · nominal ' + rp(ins.nominal) + ' sudah terisi</p>' +
        '<div class="qris-aksi"><button type="button" class="btn sekunder kecil" data-unduh-qris="' + esc(m.qris) + '" data-nama="' + esc(m.nama) + '">' + ic('download', 'sm') + ' Unduh QRIS</button></div>'
        : m.gambar ? '<img class="qris" src="' + m.gambar + '" alt="' + esc(m.nama) + '">' + (m.jenis === 'qris' ? '<div class="qris-aksi"><button type="button" class="btn sekunder kecil" data-unduh-gbr="' + esc(m.id) + '" data-nama="' + esc(m.nama) + '">' + ic('download', 'sm') + ' Unduh QRIS</button></div>' : '') : '') +
      (m.petunjuk ? '<p class="cap" style="margin:6px 0 0">' + esc(m.petunjuk) + '</p>' : '') + '</div></label>';
  }).join('') + '</div>'
    : (ins.qris_url ? '<img src="' + esc(ins.qris_url) + '" alt="QRIS Tas Beres" style="width:220px;max-width:100%;margin:8px auto;display:block;border-radius:12px"><div class="qris-aksi"><button type="button" class="btn sekunder kecil" data-unduh-url="' + esc(ins.qris_url) + '">' + ic('download', 'sm') + ' Unduh QRIS</button></div>' : '<p class="kecil">' + ic('qr') + ' Metode pembayaran belum diatur admin.</p>') + (ins.rekening ? '<p class="kecil">' + esc(ins.rekening) + '</p>' : '');
  var l = lembar({ judul: 'Bayar ' + b.nama, isi: '<div class="kartu" style="background:#fff;text-align:center"><p class="over">Total bayar (dengan kode unik)</p>' +
    (b.promo ? '<p class="harga-coret" style="margin:4px 0 0">' + rp(b.harga_awal) + '</p>' : '') + '<p class="stat" style="margin:4px 0">' + rp(ins.nominal) + '</p>' +
    (b.promo ? '<span class="pil mint">' + ic('tag', 'sm') + ' ' + esc(b.promo) + ' · hemat ' + rp(b.potongan) + '</span>' : '') + '</div>' +
    (!tunggu ? '<form id="fPromo" class="promo-baris"><input class="input" id="kodePromo" placeholder="Punya kode promo?" value="' + esc(b.promo || '') + '" autocomplete="off" autocapitalize="characters" maxlength="30">' +
      '<button class="btn sekunder" type="submit">' + (b.promo ? 'Ganti' : 'Pakai') + '</button>' + (b.promo ? '<button class="btn garis" type="button" id="lepasPromo">Lepas</button>' : '') + '</form><span class="galat" id="gPromo" hidden></span>' : '') +
    '<h3 class="t-md mt16">Pilih metode pembayaran</h3>' + daftarMetode +
    '<ol class="kecil mt12" style="padding-left:18px">' + ins.langkah.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' +
    (tunggu ? '<div class="banner kuning"><p class="kecil">Bukti sudah diunggah, sedang diverifikasi. Salah foto? Unggah ulang di bawah.</p></div>' : '') +
    '<label class="btn penuh" style="cursor:pointer">' + ic('upload', 'sm') + ' <span>' + (tunggu ? 'Unggah Ulang Bukti' : 'Unggah Bukti Bayar') + '</span><input type="file" accept="image/*" id="bukti" hidden></label>',
    kaki: '<button class="btn sekunder" data-tutup>Tutup</button>' });
  if (l.el.querySelector('[data-qris]')) gambarQris(l.el);
  l.el.addEventListener('click', function (e) {
    var s = e.target.closest('[data-salin-no]'); if (s) { e.preventDefault(); salin(s.dataset.salinNo); return; }
    var uq = e.target.closest('[data-unduh-qris]'); if (uq) { e.preventDefault(); tombolSibuk(uq, function () { return unduhQrisDinamis(uq.dataset.unduhQris, uq.dataset.nama, ins.nominal); }).catch(galatKe); return; }
    var ug = e.target.closest('[data-unduh-gbr]'); if (ug) { e.preventDefault(); var mt = metode.filter(function (x) { return x.id === ug.dataset.unduhGbr; })[0]; if (mt && mt.gambar) unduhQrisGambar(mt.gambar, ug.dataset.nama, ins.nominal); return; }
    var uu = e.target.closest('[data-unduh-url]'); if (uu) { e.preventDefault(); unduhQrisGambar(uu.dataset.unduhUrl, 'QRIS Tas Beres', ins.nominal); }
  });
  var fp = l.el.querySelector('#fPromo');
  function pakai(kode) {
    var g = l.el.querySelector('#gPromo'); g.hidden = true;
    var arg = { produk: produk }; if (kode) arg.promo = kode;
    tombolSibuk(fp.querySelector('[type=submit]'), function () { return Q('bayar.siapkan', arg); }).then(function (r2) {
      if (r2.gratis) {                                               // promo 100% → langsung aktif tanpa bukti
        return T('bayar.buat', arg, { sesudah: [['langganan.data', {}]] }).then(function () {
          l.tutup(); toast('Kode promo dipakai penuh. Paket langsung aktif!', 'ok'); ctx.ulang(); T('auth.boot', {}, { diam: true }).then(function (bt) { Sesi.terapkanBoot(bt); });
        });
      }
      l.tutup(); toast(kode ? 'Kode promo dipakai' : 'Kode promo dilepas', 'ok'); lembarBayar(r2, ctx, produk, kode);
    }).catch(function (e) { g.textContent = e.message; g.hidden = false; });
  }
  if (fp) {
    fp.onsubmit = function (e) { e.preventDefault(); var k = l.el.querySelector('#kodePromo').value.trim().toUpperCase(); if (!k) return l.el.querySelector('#kodePromo').focus(); pakai(k); };
    var lp = l.el.querySelector('#lepasPromo'); if (lp) lp.onclick = function () { pakai(''); };
  }
  var inp = l.el.querySelector('#bukti');
  if (inp) inp.onchange = function () {
    var f = inp.files[0]; if (!f) return;
    var lbl = inp.parentNode, m = l.el.querySelector('input[name=metode]:checked'), teks = lbl.querySelector('span').textContent;
    lbl.classList.add('sibuk'); lbl.querySelector('span').textContent = 'Mengunggah…';
    kompresFoto(f, 1400).then(function (url) { return T('bayar.bukti', { produk: produk, promo: promo || '', foto: url, metode_id: m ? m.value : '' }, { sesudah: [['langganan.data', {}]] }); })
      .then(function () { l.tutup(); toast('Bukti terkirim. Kami verifikasi maks 1x24 jam.', 'ok'); ctx.ulang(); }, function (e) { lbl.classList.remove('sibuk'); lbl.querySelector('span').textContent = teks; inp.value = ''; galatKe(e); });
  };
}

/* ============================== LAINNYA (HP) ============================== */
Router.daftar('lainnya', {
  judul: 'Lainnya', render: function (ctx) {
    var b = App.boot, utama = { beranda: 1, kalender: 1, tempel: 1, tagihan: 1 };
    var menu = b.menu.filter(function (m) { return !utama[m.id]; });
    ctx.el.innerHTML = kepalaHal('Menu Lainnya', b.keluarga ? esc(b.keluarga.nama_bunda) + ' · ' + (b.keluarga.status === 'aktif' ? 'Paket aktif' : 'Paket belum aktif') : esc(b.me.nama)) +
      '<section class="kartu">' + menu.map(function (m) { return '<a class="baris" href="#/' + m.id + '" style="color:inherit"><div class="kiri"><span class="ik" style="width:40px;height:40px;border-radius:12px;background:var(--ungu-l);color:var(--ungu);display:grid;place-items:center">' + ic(m.ikon) + '</span><p class="b1">' + esc(m.label) + '</p></div>' + ic('next', 'sm') + '</a>'; }).join('') + '</section>' +
      (b.me.peran === 'admin' && b.keluarga ? '<button class="btn sekunder penuh mt16" data-aksi="admin">' + ic('back', 'sm') + ' Kembali ke panel admin</button>' : '') +
      '<button class="btn bahaya penuh mt16" data-aksi="keluar">' + ic('logout', 'sm') + ' Keluar</button><p class="cap mt16" style="text-align:center">Tas Beres v' + esc(b.versi) + (DEMO ? ' · mode demo' : '') + '</p>' +
      (DEMO ? '<button class="btn garis penuh mt8" data-aksi="resetDemo">Atur ulang data demo</button>' : '');
    ctx.aksi('keluar', function () {
      if (DEMO && CFG.GAS_API_URL) return Demo.keluarKeAsli();
      konfirmasi('Keluar dari Tas Beres?', 'Anda perlu memasukkan kode WhatsApp lagi untuk masuk.', { ok: 'Keluar' }).then(function (y) { if (y) { Sesi.hapus(); App.layarMasuk(); } });
    });
    ctx.aksi('admin', function () { App.bukaKeluarga(''); });
    ctx.aksi('resetDemo', function () { Demo.reset(); });
  }
});

/* ============================== WIZARD SETUP 3 LANGKAH ============================== */
Router.daftar('mulai', {
  judul: 'Setup', muat: function () { return [['keluarga.data', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.l = st.l || 1;
    return ambilSemua(this).then(function (h) {
      var d = h[0], judul = ['', 'Data Anak', 'Jadwal Rutin', 'Penerima Checklist'];
      var isi = '';
      if (st.l === 1) isi = '<h2 class="t-md">Profil anak</h2><p class="kecil">Paket mencakup ' + d.keluarga.kuota_anak + ' anak. Warna label membedakan agenda tiap anak.</p>' +
        d.anak.map(function (a) { return '<div class="baris"><div class="kiri"><span class="titik w w-' + a.warna + '"></span><div><p class="b1">' + esc(a.nama) + '</p><p class="b2">' + esc(a.sekolah || '-') + ' · ' + esc(a.kelas || '-') + '</p></div></div><button class="btn-ikon datar" data-aksi="anak" data-id="' + a.id + '">' + ic('edit', 'sm') + '</button></div>'; }).join('') +
        (d.anak.length < d.keluarga.kuota_anak ? '<button class="btn sekunder penuh mt12" data-aksi="anak">' + ic('plus', 'sm') + ' Tambah anak</button>' : '');
      if (st.l === 2) isi = '<h2 class="t-md">Jadwal rutin mingguan</h2><p class="kecil">Les, ekskul, dan seragam per hari otomatis masuk checklist tiap malam.</p>' +
        d.rutin.map(function (r) { return '<div class="baris"><div class="kiri"><span class="titik w w-' + warnaAnak(r.anak_id) + '"></span><div><p class="b1">' + esc(r.judul) + '</p><p class="b2">' + r.hari.map(function (x) { return HARI3[x]; }).join(', ') + (r.jam_mulai ? ' · ' + jam(r.jam_mulai) : '') + (r.barang ? ' · ' + esc(r.barang) : '') + '</p></div></div><button class="btn-ikon datar" data-aksi="rutin" data-id="' + r.id + '">' + ic('edit', 'sm') + '</button></div>'; }).join('') +
        '<button class="btn sekunder penuh mt12" data-aksi="rutin">' + ic('plus', 'sm') + ' Tambah jadwal rutin</button>';
      if (st.l === 3) isi = '<h2 class="t-md">Siapa yang menerima checklist?</h2><p class="kecil">ART, sopir, nenek, atau Ayah. Mereka tidak perlu memasang app.</p>' +
        d.penerima.map(function (p) { return '<div class="baris"><div><p class="b1">' + esc(p.nama) + ' <span class="pil ungu">' + esc(p.peran) + '</span></p><p class="b2">' + esc(p.wa) + '</p></div></div>'; }).join('') +
        (d.boleh.kelolaPenerima ? '<button class="btn sekunder penuh mt12" data-aksi="penerima">' + ic('useradd', 'sm') + ' Tambah penerima</button>' : '');
      ctx.el.innerHTML = '<div style="max-width:560px;margin:0 auto">' + kepalaHal('Setup 3 Langkah', 'Selesai dalam 3 menit, sesudah itu tinggal tempel pesan') +
        '<div class="wizard-langkah">' + [1, 2, 3].map(function (i) { return '<div class="' + (i === st.l ? 'aktif' : i < st.l ? 'selesai' : '') + '">' + judul[i] + '</div>'; }).join('') + '</div>' +
        '<section class="kartu">' + isi + '<div class="dua mt16"><button class="btn sekunder" data-aksi="mundur"' + (st.l === 1 ? ' disabled' : '') + '>Kembali</button><button class="btn" data-aksi="maju">' + (st.l === 3 ? 'Selesai' : 'Lanjut') + '</button></div></section>' +
        '<p class="cap mt16" style="text-align:center"><a href="#/beranda" data-aksi="lewati">Lewati dulu, isi nanti</a></p></div>';
      ctx.aksi('anak', function (t) { formAnak(d.anak.filter(function (a) { return a.id === t.dataset.id; })[0] || {}, function () { ctx.ulang(); }); });
      ctx.aksi('avatarAnak', function (t) { var a = d.anak.filter(function (x) { return x.id === t.dataset.id; })[0]; if (a) formAvatarAnak(a, function () { ctx.ulang(); }); });
      ctx.aksi('rutin', function (t) { formRutin(d.rutin.filter(function (r) { return r.id === t.dataset.id; })[0] || { hari: [1] }, function () { ctx.ulang(); }); });
      ctx.aksi('penerima', function () { formPenerima({}, function () { ctx.ulang(); }); });
      ctx.aksi('mundur', function () { st.l = Math.max(1, st.l - 1); ctx.ulang(); });
      ctx.aksi('maju', function (t) {
        if (st.l === 1 && !d.anak.length) return toast('Tambahkan minimal satu anak dulu.', 'galat');
        if (st.l < 3) { st.l++; return ctx.ulang(); }
        tombolSibuk(t, function () { return T('onboarding.selesai', {}); }).then(function () { return T('auth.boot', {}); }).then(function (b) { Sesi.terapkanBoot(b); toast('Setup selesai! Sekarang coba tempel pesan grup kelas.', 'ok'); HST.mulai = {}; Router.ke('#/beranda'); }, galatKe);
      });
      ctx.aksi('lewati', function () {
        if (!d.anak.length) return toast('Tambahkan minimal satu anak dulu.', 'galat');
        T('onboarding.selesai', {}).then(function () { return T('auth.boot', {}); }).then(function (b) { Sesi.terapkanBoot(b); Router.ke('#/beranda'); }, galatKe);
      });
    });
  }
});
