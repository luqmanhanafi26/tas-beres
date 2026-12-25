/**
 * inti.js — mesin app Tas Beres (pola gas-scale-turbo2 §4 + gas-instant-ux-pro):
 * API (POST text/plain tanpa preflight, ulang otomatis untuk baca), Data (SWR + dedupe + batcher per tik + prefetch),
 * Sesi (boot tersimpan → buka ulang tanpa menunggu), Router instan (skeleton hanya bila > 90 ms), dan komponen UI.
 */
var CFG = window.CONFIG || {};
var DEMO_PAKSA = !CFG.GAS_API_URL || /[?&]demo=1/.test(location.search);
var DEMO = DEMO_PAKSA || (function () { try { return sessionStorage.getItem('tb_mode_demo') === '1'; } catch (e) { return false; } })();

/* ============================== UTIL ============================== */
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function hashData(d) { var s = JSON.stringify(d) || '', h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
var HARI = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'], HARI3 = ['', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
var BULAN = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
var BULAN_P = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
var Tgl = {
  hariKe: function (t) { var a = t.split('-').map(Number); return new Date(Date.UTC(a[0], a[1] - 1, a[2])).getUTCDay() || 7; },
  tambah: function (t, n) { var a = t.split('-').map(Number), d = new Date(Date.UTC(a[0], a[1] - 1, a[2] + n)); return d.toISOString().slice(0, 10); },
  selisih: function (a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); },
  indo: function (t, panjang) { if (!t) return ''; var a = t.split('-'); return (panjang ? HARI[Tgl.hariKe(t)] + ', ' : '') + Number(a[2]) + ' ' + BULAN[Number(a[1])]; },
  relatif: function (t) { var h = App.boot && App.boot.hariIni; if (!h) return Tgl.indo(t, true); var s = Tgl.selisih(h, t); return s === 0 ? 'Hari ini' : s === 1 ? 'Besok' : s === -1 ? 'Kemarin' : Tgl.indo(t, true); },
  senin: function (t) { return Tgl.tambah(t, 1 - Tgl.hariKe(t)); }
};
function jam(j) { return String(j || '').replace(':', '.'); }
function rp(n) { n = Math.round(Number(n) || 0); return 'Rp' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function rpSingkat(n) { n = Number(n) || 0; return n >= 1e6 ? 'Rp' + (n / 1e6).toFixed(n % 1e6 ? 1 : 0).replace('.', ',') + 'jt' : n >= 1e3 ? 'Rp' + Math.round(n / 1e3) + 'rb' : rp(n); }
function inisial(n) { return String(n || '?').replace(/^(bunda|ayah|mbak|pak|bu|eyang)\s+/i, '').split(/\s+/).map(function (x) { return x[0]; }).join('').slice(0, 2).toUpperCase(); }
function warnaAnak(id) { var a = (App.boot && App.boot.anak || []).filter(function (x) { return x.id === id; })[0]; return a ? a.warna : 'ungu'; }
function namaAnak(id) { var a = (App.boot && App.boot.anak || []).filter(function (x) { return x.id === id; })[0]; return a ? a.nama : 'Semua anak'; }
function jenisInfo(id) { return ((App.boot && App.boot.jenis) || []).filter(function (j) { return j.id === id; })[0] || { id: id, label: /^k_/.test(id) ? 'Lainnya' : id, ikon: 'event' }; }

/* ============================== UMPAN BALIK ============================== */
var Muat = { n: 0, el: null,
  mulai: function () { this.el = this.el || document.getElementById('bilah'); if (!this.el) return; if (this.n++ === 0) { this.el.className = ''; void this.el.offsetWidth; this.el.className = 'jalan'; } },
  selesai: function () { if (!this.el) return; if (--this.n <= 0) { this.n = 0; this.el.className = 'selesai'; } } };
var _toastT;
function toast(pesan, jenis) {
  var el = document.getElementById('toast'); if (!el) return;
  el.innerHTML = (jenis === 'ok' ? ic('checkc', 'sm') : jenis === 'galat' ? ic('alert', 'sm') : '') + '<span>' + esc(pesan) + '</span>';
  el.className = 'tampil ' + (jenis || ''); clearTimeout(_toastT); _toastT = setTimeout(function () { el.className = ''; }, jenis === 'galat' ? 4200 : 2600);
}
/** Lembar bawah (HP) / dialog (desktop). Mengembalikan { el, tutup }. */
function lembar(o) {
  var lap = document.createElement('div'); lap.className = 'lapisan';
  lap.innerHTML = '<div class="lembar" role="dialog" aria-modal="true"><div class="pegangan"></div><div class="antara" style="margin-bottom:12px"><h2 class="h-md">' + esc(o.judul || '') +
    '</h2><button class="btn-ikon datar" data-tutup aria-label="Tutup">' + ic('close') + '</button></div><div class="isi-lembar">' + (o.isi || '') + '</div>' + (o.kaki ? '<div class="kaki">' + o.kaki + '</div>' : '') + '</div>';
  document.body.appendChild(lap); requestAnimationFrame(function () { lap.classList.add('tampil'); });
  var tutup = function () { lap.classList.remove('tampil'); setTimeout(function () { lap.remove(); }, 200); document.removeEventListener('keydown', esck); if (o.saatTutup) o.saatTutup(); };
  var esck = function (e) { if (e.key === 'Escape') tutup(); };
  document.addEventListener('keydown', esck);
  lap.addEventListener('click', function (e) { if (e.target === lap || e.target.closest('[data-tutup]')) tutup(); });
  var f = lap.querySelector('input,select,textarea'); if (f && window.innerWidth > 720) setTimeout(function () { f.focus(); }, 250);
  return { el: lap, tutup: tutup };
}
function konfirmasi(judul, pesan, o) {
  o = o || {};
  return new Promise(function (ok) {
    var ya = false;
    var l = lembar({ judul: judul, isi: '<p style="margin:0 0 8px">' + pesan + '</p>', kaki: '<button class="btn sekunder" data-tutup>Batal</button><button class="btn ' + (o.bahaya ? 'bahaya' : '') + '" data-ya>' + esc(o.ok || 'Ya, lanjutkan') + '</button>',
      saatTutup: function () { ok(ya); } });
    l.el.querySelector('[data-ya]').onclick = function () { ya = true; l.tutup(); };
  });
}
function bacaForm(form) {
  var o = {};
  Array.prototype.forEach.call(form.elements, function (el) {
    if (!el.name || el.disabled) return;
    if (el.type === 'checkbox') { if (el.dataset.multi) { o[el.name] = o[el.name] || []; if (el.checked) o[el.name].push(el.value); } else o[el.name] = el.checked; }
    else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
    else o[el.name] = el.value;
  });
  return o;
}
function tombolSibuk(btn, jalan) {
  if (!btn) return jalan();
  btn.classList.add('sibuk'); var lama = btn.innerHTML;
  return Promise.resolve().then(jalan).then(function (r) { btn.classList.remove('sibuk'); btn.innerHTML = lama; return r; },
    function (e) { btn.classList.remove('sibuk'); btn.innerHTML = lama; throw e; });
}
function galatKe(e) { toast((e && e.message) || 'Terjadi kesalahan.', 'galat'); }
function salin(teks) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(teks).then(function () { toast('Tautan disalin', 'ok'); });
  var t = document.createElement('textarea'); t.value = teks; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); toast('Tautan disalin', 'ok'); } catch (e) { } t.remove();
  return Promise.resolve();
}
/** Kompres foto di browser (maks 1.600 px, JPEG) sebelum diunggah. */
function kompresFoto(file, maks) {
  maks = maks || 1600;
  return new Promise(function (ok, gagal) {
    if (file.size > 15 * 1024 * 1024) return gagal(new Error('Foto terlalu besar.'));
    var r = new FileReader();
    r.onload = function () {
      var img = new Image();
      img.onload = function () {
        var s = Math.min(1, maks / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        var url = c.toDataURL('image/jpeg', .82);
        if (url.length > 6800000) return gagal(new Error('Foto masih terlalu besar setelah dikompres.'));
        ok(url);
      };
      img.onerror = function () { gagal(new Error('Berkas bukan gambar.')); };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  });
}
/** Revisi 3: potong tengah & kecilkan foto anak menjadi persegi (280×280 JPEG) agar ringan dan proporsional. */
function potongFotoPersegi(file, uk) {
  uk = uk || 280;
  return new Promise(function (ok, gagal) {
    if (file.size > 15 * 1024 * 1024) return gagal(new Error('Foto terlalu besar.'));
    var r = new FileReader();
    r.onload = function () {
      var img = new Image();
      img.onload = function () {
        var sisi = Math.min(img.width, img.height), sx = (img.width - sisi) / 2, sy = (img.height - sisi) / 2;
        var c = document.createElement('canvas'); c.width = uk; c.height = uk;
        c.getContext('2d').drawImage(img, sx, sy, sisi, sisi, 0, 0, uk, uk);
        ok(c.toDataURL('image/jpeg', .85));
      };
      img.onerror = function () { gagal(new Error('Berkas bukan gambar.')); };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  });
}

/* Muat skrip pustaka sekali saja, saat dibutuhkan (mis. pembuat/pembaca QR) */
var _muatJs = {};
function muatJs(src) {
  if (!_muatJs[src]) _muatJs[src] = new Promise(function (ok, gagal) {
    var s = document.createElement('script'); s.src = src; s.async = true;
    s.onload = function () { ok(); }; s.onerror = function () { delete _muatJs[src]; gagal(new Error('Gagal memuat pustaka. Periksa koneksi.')); };
    document.head.appendChild(s);
  });
  return _muatJs[src];
}

/* ============================== API ============================== */
var BACA = {};
function aksiBaca(d) { d.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
aksiBaca('auth.boot beranda.data kalender.data keluarga.data tagihan.list checklist.pratinjau langganan.data tempel.antrean info.publik pengasuh.lihat ' +
  'admin.ringkasan admin.keluarga admin.log admin.pembayaran admin.garansi admin.pengaturan admin.ekspor ai.list notif.kuras admin.metode admin.promo promo.cek bayar.siapkan');   // notif.kuras tidak mengubah data tampilan → jangan basikan cache
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);
var API = {
  token: '', putus: false, lastMs: 0,
  panggil: function (action, payload, o) {
    o = o || {}; var self = this, req = { action: action, token: this.token, payload: payload || {} };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
      if (res.ms != null) self.lastMs = res.ms;
      if (res.nq > 0) kurasNotif();
      if (!res.ok) {
        var er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && !/^auth\./.test(action)) Sesi.berakhir(er.message);
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (err) { if (!o.diam) Muat.selesai(); throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.'); });
  },
  _kirim: function (req, o, coba) {
    var self = this, bolehUlang = BACA[req.action] || req.action === 'batch';
    var p = DEMO ? Demo.kirim(req) : (function () {
      var ctrl = window.AbortController ? new AbortController() : null, batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      return fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }, function (e) { clearTimeout(batas); throw e; })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons bukan JSON. Periksa URL /exec dan akses "Anyone".'); } });
    })();
    return p.then(function (res) {
      self.putus = false; Shell.offline(false);
      if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
      return res;
    }, function (err) {
      if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
      self.putus = true; Shell.offline(true);
      throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons. Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa sinyal.');
    });
  },
  hangatkan: function (l) {
    if (DEMO) return;
    try { var k = 'warm_' + l, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return; sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + l, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
  }
};
var kurasNotif = debounce(function () { API.panggil('notif.kuras', {}, { diam: true }).catch(function () { }); }, 600);

/* ============================== DATA (SWR) ============================== */
var SIMPAN_LOKAL = { 'beranda.data': 1, 'kalender.data': 1, 'checklist.pratinjau': 1, 'keluarga.data': 1 };   // tetap terbuka saat sinyal lemah
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) { if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true); return Promise.resolve(e.d); }
    if (e && e.tulis && !o.paksa && API.putus) return Promise.resolve(e.d);
    return this._jaringan(a, p, k, false);
  },
  ada: function (a, p) { var e = this.c[this.kunci(a, p)]; return e && !e.tulis ? e.d : null; },
  _jaringan: function (a, p, k, latar) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];
    var pr = this._antre(a, p, latar).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;
      var lama = self.c[k], h = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: h };
      self.simpan();
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) }).then(function (hasil) {
          paket.forEach(function (j, i) {
            var r = hasil[i] || {};
            if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
            if (r.ok) j.ok(r.data); else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
          });
        }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  setelahTulis: function (minta, hasil) {
    this.epoch++; var c = this.c, self = this;
    Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
    this.simpan(); this.segarkanLatar();
  },
  // Revisi 2 (kecepatan): setelah menulis, segarkan di latar (1 batch) data yang baru dipakai,
  // agar pindah menu berikutnya langsung tampil tanpa menunggu server.
  LEWATI_LATAR: { 'admin.ekspor': 1, 'notif.kuras': 1, 'info.publik': 1, 'bayar.siapkan': 1, 'promo.cek': 1, 'auth.boot': 1 },
  segarkanLatar: debounce(function () {
    var self = Data;
    Object.keys(self.c).filter(function (k) { return self.c[k].tulis && self.dipakai[k] && !self.inflight[k] && !self.LEWATI_LATAR[k.split('|')[0]]; })
      .sort(function (a, b) { return self.c[b].t - self.c[a].t; }).slice(0, 8)
      .forEach(function (k) { var i = k.indexOf('|'), p; try { p = JSON.parse(k.slice(i + 1)); } catch (e) { return; } self._jaringan(k.slice(0, i), p, k, true); });
  }, 700),
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid); localStorage.removeItem('swrl_' + Sesi.uid); } catch (e) { } },
  prefetch: function (daftar, segera) {
    var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  simpan: debounce(function () {
    try {
      var s = {}, l = {};
      Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 40).forEach(function (k) {
        s[k] = Data.c[k]; if (SIMPAN_LOKAL[k.split('|')[0]]) l[k] = Data.c[k];
      });
      sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(s));
      localStorage.setItem('swrl_' + Sesi.uid, JSON.stringify(l));
    } catch (e) { }
  }, 1200),
  pulihkan: function () {
    try {
      var s = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || 'null') || JSON.parse(localStorage.getItem('swrl_' + Sesi.uid) || '{}');
      Object.keys(s).forEach(function (k) { s[k].basi = true; delete s[k].tulis; Data.c[k] = s[k]; });
    } catch (e) { }
  }
};
function Q(a, p, o) { return Data.ambil(a, p, o); }
function T(a, p, o) { return API.panggil(a, p, o); }

/* ============================== SESI ============================== */
var Sesi = {
  uid: '',
  muat: function () { try { var s = JSON.parse(localStorage.getItem('tb_sesi') || 'null'); if (s && s.token) { API.token = s.token; this.uid = s.uid; return s; } } catch (e) { } return null; },
  simpan: function (token, me) { API.token = token; this.uid = me.id + (me.kid ? '_' + me.kid : ''); localStorage.setItem('tb_sesi', JSON.stringify({ token: token, uid: this.uid, me: me })); },
  simpanToken: function (t) { try { var s = JSON.parse(localStorage.getItem('tb_sesi') || '{}'); s.token = t; localStorage.setItem('tb_sesi', JSON.stringify(s)); } catch (e) { } },
  terapkanBoot: function (b) { App.boot = b; try { localStorage.setItem('tb_boot_' + this.uid, JSON.stringify(b)); } catch (e) { } },
  bootTersimpan: function () { try { return JSON.parse(localStorage.getItem('tb_boot_' + this.uid) || 'null'); } catch (e) { return null; } },
  hapus: function () { Data.hapusSemua(); try { localStorage.removeItem('tb_boot_' + this.uid); localStorage.removeItem('tb_sesi'); } catch (e) { } API.token = ''; this.uid = ''; App.boot = null; },
  berakhir: function (pesan) { if (!API.token) return; this.hapus(); toast(pesan || 'Sesi berakhir. Silakan masuk lagi.', 'galat'); App.layarMasuk(); },
  /** Login → boot → data halaman awal dalam SATU panggilan (_sesudah). */
  masuk: function (aksi, payload) {
    Data.hapusSemua();
    var muat = (Halaman.beranda.muat || function () { return []; })({});
    return T(aksi, payload, { lengkap: true, sesudah: [['auth.boot', {}]].concat(muat) }).then(function (res) {
      if (res.data && res.data.perluWa) return res.data;            // Revisi 1: login Google pertama → minta nomor WA dulu
      Sesi.simpan(res.data.token, res.data.me);
      var boot = res.sesudah && res.sesudah[0];
      (res.sesudah || []).slice(1).forEach(function (r, i) { var q = muat[i]; if (r && r.ok && q) Data.c[Data.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
      if (boot && boot.ok) { Sesi.terapkanBoot(boot.data); return boot.data; }
      return T('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); return b; });
    });
  }
};

/* ============================== ROUTER ============================== */
var Halaman = {}, HST = {};
var Router = {
  seq: 0, aktif: '', isi: null,
  daftar: function (id, def) { Halaman[id] = def; },
  parse: function () {
    var h = location.hash.replace(/^#\/?/, ''), bagian = h.split('?'), id = bagian[0] || '', q = {};
    (bagian[1] || '').split('&').forEach(function (kv) { if (!kv) return; var p = kv.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); });
    return { id: id, q: q };
  },
  ke: function (hash) { if (location.hash === hash) this.tampilkan(); else location.hash = hash; },
  tampilkan: function (opsi) {
    opsi = opsi || {};
    var r = this.parse(), id = r.id || App.halamanAwal(), def = Halaman[id];
    if (!def || (def.peran && def.peran.indexOf(App.boot.me.peran) < 0)) { id = App.halamanAwal(); def = Halaman[id]; }
    var seq = ++this.seq, self = this, wadah = document.getElementById('isi'); if (!wadah) return;
    var lama = wadah.firstElementChild, gulir = window.scrollY, ganti = id !== this.aktif;
    this.aktif = id; Shell.tandaiMenu(id);
    document.title = (def.judul || 'Tas Beres') + ' · Tas Beres';
    var el = document.createElement('div'); el.className = 'isi-hal'; el.dataset.hal = id;
    var pend = []; var ctx = {
      el: el, q: r.q, id: id, basi: function () { return seq !== self.seq; },
      on: function (ev, sel, fn) { el.addEventListener(ev, function (e) { var t = e.target.closest(sel); if (t && el.contains(t)) fn(e, t); }); },
      aksi: function (nama, fn) { el.addEventListener('click', function (e) { var t = e.target.closest('[data-aksi="' + nama + '"]'); if (t && el.contains(t)) { e.preventDefault(); fn(t, e); } }); },
      nanti: function (fn) { pend.push(fn); },
      ulang: function () { Router.segarkanDiam(true); },
      st: HST[id] = HST[id] || {}
    };
    var skel = null;
    if (!opsi.diam) skel = setTimeout(function () { if (seq === self.seq) { wadah.innerHTML = '<div class="kerangka-muat">' + (def.kerangka || kerangkaUmum()) + '</div>'; } }, 90);
    else if (lama) lama.classList.add('redup');
    Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
      clearTimeout(skel); if (seq !== self.seq) return;
      if (opsi.diam) el.style.animation = 'none';
      wadah.innerHTML = ''; wadah.appendChild(el);
      if (ganti && !opsi.diam) window.scrollTo(0, 0); else window.scrollTo(0, gulir);
      pend.forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
    }, function (e) {
      clearTimeout(skel); if (seq !== self.seq) return;
      console.error(e);
      wadah.innerHTML = '<div class="kartu kosong"><p class="t-md">Belum bisa memuat halaman</p><p class="kecil">' + esc(e.message || e) + '</p><button class="btn mt12" onclick="Router.tampilkan()">' + ic('refresh', 'sm') + ' Coba lagi</button></div>';
    });
  },
  segarkanDiam: debounce(function () { Router.tampilkan({ diam: true }); }, 120)
};
function kerangkaUmum() { return '<div class="sk" style="height:56px;margin-bottom:16px"></div><div class="sk" style="height:170px"></div><div class="statgrid"><div class="sk" style="height:120px"></div><div class="sk" style="height:120px"></div></div><div class="sk" style="height:200px;margin-top:16px"></div>'; }
/** Ambil semua data halaman sekaligus (otomatis jadi 1 batch). */
function ambilSemua(def, q) { return Promise.all(def.muat(q || {}).map(function (x) { return Q(x[0], x[1]); })); }

/* ============================== SHELL ============================== */
var Shell = {
  gambar: function () {
    var b = App.boot, menu = b.menu, me = b.me, k = b.keluarga;
    var nav = menu.map(function (m) { return '<a href="#/' + m.id + '" data-menu="' + m.id + '">' + ic(m.ikon) + '<span>' + esc(m.label) + '</span></a>'; }).join('');
    var premium = k ? '<div class="premium"><img src="img/mahkota-3d.webp" alt="" width="64" height="64"><b>' + (k.status === 'aktif' ? 'Semester Tenang' : 'Aktifkan paket') + '</b><div class="kecil" style="color:var(--teks2)">' +
      (k.status === 'aktif' ? 'Sisa ' + k.sisa_hari + ' hari · Garansi 20.15 aktif' : 'Checklist WA mulai terkirim setelah paket aktif') + '</div><a class="btn kecil" href="#/langganan">Lihat Paket</a></div>' : '';
    var bawah = me.peran === 'admin' && !k ? [['admin', 'dashboard', 'Ringkasan'], ['admin-keluarga', 'family', 'Keluarga'], ['admin-bayar', 'tengah', 'Bayar'], ['admin-log', 'send', 'Log'], ['lainnya', 'grid', 'Lainnya']]
      : [['beranda', 'home', 'Beranda'], ['kalender', 'calendar', 'Kalender'], ['tempel', 'tengah', 'Tempel'], ['tagihan', 'receipt', 'Tagihan'], ['lainnya', 'grid', 'Lainnya']];
    document.getElementById('app').innerHTML =
      '<div class="kerangka"><aside class="sidebar"><div class="profil"><div class="logo-bulat"><img src="img/tas-3d.webp" alt=""></div><div><b>Tas Beres</b><span>' +
      esc(k ? 'Hai, ' + k.nama_bunda + '!' : 'Tim Internal · ' + me.nama) + '</span></div></div><nav aria-label="Menu utama">' + nav + '</nav>' + premium +
      (me.peran === 'admin' && k ? '<button class="keluar" data-keluar-kel>' + ic('back', 'sm') + ' Kembali ke panel admin</button>' : '') +
      '<button class="keluar" data-keluar>' + ic('logout', 'sm') + ' Keluar</button></aside>' +
      '<main class="utama"><div class="panel-krem"><div id="isi"></div></div></main></div>' +
      '<nav class="navbawah" aria-label="Navigasi utama">' + bawah.map(function (x) {
        return x[1] === 'tengah' ? '<a href="#/' + x[0] + '" class="tengah" data-menu="' + x[0] + '" aria-label="' + x[2] + '"><span class="bulat">' + ic(x[0] === 'tempel' ? 'plus' : 'wallet') + '</span></a>'
          : '<a href="#/' + x[0] + '" data-menu="' + x[0] + '">' + ic(x[1]) + '<span>' + x[2] + '</span></a>';
      }).join('') + '</nav>';
    var app = document.getElementById('app');
    app.querySelector('[data-keluar]').onclick = function () {
      if (DEMO && CFG.GAS_API_URL) return Demo.keluarKeAsli();
      konfirmasi('Keluar dari Tas Beres?', 'Anda perlu memasukkan kode WhatsApp lagi untuk masuk.', { ok: 'Keluar' }).then(function (y) { if (y) { Sesi.hapus(); App.layarMasuk(); } });
    };
    var kk = app.querySelector('[data-keluar-kel]'); if (kk) kk.onclick = function () { App.bukaKeluarga(''); };
  },
  tandaiMenu: function (id) {
    var grup = { checklist: 'beranda', keluarga: 'lainnya', langganan: 'lainnya', mulai: 'beranda' };
    document.querySelectorAll('[data-menu]').forEach(function (a) {
      var m = a.getAttribute('data-menu'), di = a.closest('.navbawah');
      a.classList.toggle('aktif', m === id || (di && m === 'lainnya' && (grup[id] === 'lainnya' || (/^admin-/.test(id) && ['admin-keluarga', 'admin-log'].indexOf(id) < 0 && id !== 'admin-bayar'))));
    });
  },
  offline: function (ya) {
    var el = document.getElementById('offline');
    if (ya && !el) { el = document.createElement('div'); el.id = 'offline'; el.className = 'offline'; el.textContent = 'Sinyal lemah · menampilkan data tersimpan'; document.body.appendChild(el); }
    else if (!ya && el) el.remove();
  }
};

/* ============================== APP ============================== */
var App = {
  boot: null,
  halamanAwal: function () { var b = this.boot; if (!b) return 'beranda'; if (b.keluarga) return b.keluarga.status_setup !== 'selesai' && b.me.peran !== 'admin' ? 'mulai' : 'beranda'; return 'admin'; },
  mulai: function () {
    Demo.pita();
    window.addEventListener('hashchange', function () { if (App.boot) Router.tampilkan(); });
    var s = Sesi.muat(), bootLama = s && Sesi.bootTersimpan();
    if (location.hash.indexOf('#/admin-masuk') === 0) return Layar.adminMasuk();
    if (s && bootLama) {                                         // buka ulang: 0 menunggu
      Sesi.terapkanBoot(bootLama); Data.pulihkan(); this.pasang();
      API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
        if (hashData(b) !== hashData(bootLama)) { Sesi.terapkanBoot(b); App.pasang(true); }
      }).catch(function (er) { if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message); });
    } else if (s) {
      Muat.mulai(); T('auth.boot', {}).then(function (b) { Muat.selesai(); Sesi.terapkanBoot(b); App.pasang(); }, function (e) { Muat.selesai(); if (e.code !== 'AUTH_REQUIRED') { toast(e.message, 'galat'); } App.layarMasuk(); });
    } else this.layarMasuk();
  },
  pasang: function (diam) {
    Shell.gambar(); Router.tampilkan({ diam: !!diam });
    // Ambil lebih dulu menu teratas saat idle + per niat (kursor/jari mendekati menu)
    // Semua menu diambil dalam SATU batch segera setelah halaman pertama tampil → pindah menu 0 menunggu.
    var ids = (this.boot.menu || []).slice(0, 9).map(function (m) { return m.id; });
    setTimeout(function () { Data.prefetch(ids.reduce(function (a, id) { var d = Halaman[id]; return d && d.muat ? a.concat(d.muat({})) : a; }, []), true); }, 60);
  },
  layarMasuk: function () { location.hash = ''; Layar.masuk(); },
  bukaKeluarga: function (kid) {
    T('admin.bukaKeluarga', { kid: kid }).then(function (r) {
      Data.hapusSemua(); Sesi.simpan(r.token, r.me);
      return T('auth.boot', {});
    }).then(function (b) { Sesi.terapkanBoot(b); location.hash = kid ? '#/beranda' : '#/admin'; App.pasang(); }).catch(galatKe);
  }
};
var niat = {};
['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
  document.addEventListener(ev, function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !App.boot) return;
    var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0], d = Halaman[id];
    if (!d || !d.muat || Date.now() - (niat[id] || 0) < 30000) return;
    niat[id] = Date.now(); Data.prefetch(d.muat({}), true);
  }, { passive: true });
});
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && App.boot && API.token) Router.segarkanDiam(); });

/* ============================== DEMO ============================== */
/** Mode demo: kode backend .gs yang sama dijalankan di browser di atas tiruan GAS; data tersimpan di localStorage. */
var Demo = {
  siap: null, B: null, gas: null, LATENSI: 350,
  muat: function () {
    if (this.siap) return this.siap;
    var self = this;
    this.siap = new Promise(function (ok, gagal) {
      var s = document.createElement('script'); s.src = 'demo/backend-demo.js?v=' + (CFG.VERSI || '1');
      s.onload = function () {
        var st = null; try { st = JSON.parse(localStorage.getItem('tb_demo_state') || 'null'); } catch (e) { }
        self.gas = GASMock.buatGAS({ state: st || undefined });
        self.B = MuatBackend.jalankan(MuatBackend.rakit(BACKEND_SUMBER), self.gas);
        if (!st || !st.props.SPREADSHEET_ID) SeedDemo.seed(self.B);
        self.simpan(); ok();
      };
      s.onerror = function () { gagal(new Error('Berkas demo tidak ditemukan.')); };
      document.head.appendChild(s);
    });
    return this.siap;
  },
  simpan: debounce(function () { try { localStorage.setItem('tb_demo_state', JSON.stringify(Demo.gas.state)); } catch (e) { } }, 300),
  kirim: function (req) {
    var self = this, lat = Number(new URLSearchParams(location.search).get('latensi')) || this.LATENSI;
    return this.muat().then(function () { return jeda(lat); }).then(function () {
      self.B.resetEksekusi_();                          // tiap panggilan = eksekusi GAS baru (variabel global bersih)
      var out = JSON.parse(self.B.doPost({ postData: { contents: JSON.stringify(req) }, parameter: {} }).getContent());
      self.simpan(); return out;
    });
  },
  pita: function () {
    var lama = document.getElementById('demoPita'); if (lama) lama.remove();
    if (!DEMO) return;
    var el = document.createElement('div'); el.id = 'demoPita'; el.className = 'demo-pita';
    if (CFG.GAS_API_URL) {
      el.innerHTML = '<span>AKUN DEMO ORANG TUA</span><button type="button" id="keluarDemo">Keluar</button>';
      el.querySelector('#keluarDemo').onclick = function () { Demo.keluarKeAsli(); };
    } else el.textContent = 'MODE DEMO';
    document.body.appendChild(el);
  },
  /** Revisi 3: masuk akun demo orang tua (Bunda Rina) 1 klik tanpa daftar & tanpa menyentuh database produksi. */
  masukOrtu: function () {
    DEMO = true;
    try { sessionStorage.setItem('tb_mode_demo', '1'); } catch (e) { }
    Sesi.hapus();
    return Sesi.masuk('demo.tokenBunda', {}).then(function () {
      Demo.pita();
      location.hash = '#/beranda';
      App.pasang();
      toast('Masuk akun demo Bunda Rina (data contoh)', 'ok');
    });
  },
  keluarKeAsli: function () {
    try { sessionStorage.removeItem('tb_mode_demo'); } catch (e) { }
    Sesi.hapus();
    if (CFG.GAS_API_URL) {
      DEMO = false;
      if (/[?&]demo=1/.test(location.search)) history.replaceState(null, '', location.pathname);
    }
    Demo.pita();
    App.layarMasuk();
    toast('Kembali ke halaman masuk', 'ok');
  },
  reset: function () { localStorage.removeItem('tb_demo_state'); Sesi.hapus(); location.href = location.pathname + location.search; }
};
