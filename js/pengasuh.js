/**
 * pengasuh.js — halaman tanpa login untuk ART/sopir/nenek. Token pribadi ada di #t=… (fragmen URL tidak terkirim ke server web/log).
 * Hanya melihat agenda hari ini & besok (tanpa nominal) dan mencentang "Tas siap / Sudah dijemput / PR sudah".
 */
(function () {
  var t = (location.hash.match(/t=([\w.\-]+)/) || [])[1] || '', el = document.getElementById('app'), data = null;
  function salah(pesan) { el.innerHTML = '<div class="kartu kosong" style="margin-top:40px"><img src="img/tas-3d.webp" alt="" width="96" height="96"><p class="t-md">' + esc(pesan) + '</p><p class="kecil">Hubungi Bunda untuk meminta tautan baru.</p></div>'; }
  if (!t) return salah('Tautan tidak lengkap.');
  function daftar(items) {
    if (!items.length) return '<p class="besar">Tidak ada agenda khusus.</p>';
    return items.map(function (x) {
      var a = (data.anak.filter(function (y) { return y.id === x.anak_id; })[0] || {});
      return '<div class="baris"><div class="kiri"><span class="titik w w-' + (a.warna || 'ungu') + '"></span><div><p class="b1 besar">' + esc(x.judul) + '</p><p class="b2">' + esc(a.nama || 'Semua anak') +
        (x.jam_mulai ? ' · ' + jam(x.jam_mulai) : '') + (x.penanggung_jawab ? ' · ' + esc(x.penanggung_jawab) : '') + '</p>' + (x.barang && x.barang.length ? '<p class="b2">Bawa: ' + esc(x.barang.join(', ')) + '</p>' : '') + '</div></div></div>';
    }).join('');
  }
  function gambar() {
    var d = data;
    el.innerHTML = '<header class="kepala"><div class="kiri"><div class="logo-bulat"><img src="img/tas-3d.webp" alt=""></div><div><h1 class="h-md">Halo, ' + esc(d.nama) + '</h1><p class="cap" style="margin:2px 0 0">Checklist dari ' + esc(d.bunda) + ' · ' + Tgl.indo(d.hariIni, true) + '</p></div></div></header>' +
      d.anak.map(function (a) {
        return '<section class="kartu" style="margin-bottom:16px"><div class="flex" style="margin-bottom:12px">' + avatarAnak(a, 'md') + '<div><h2 class="t-md">' + esc(a.nama) + '</h2>' + (a.sekolah || a.kelas ? '<p class="cap" style="margin:2px 0 0">' + esc([a.sekolah, a.kelas].filter(Boolean).join(' · ')) + '</p>' : '') + '</div></div>' +
          d.centang.map(function (c) {
            var p = c.per.filter(function (x) { return x.anak_id === a.id; })[0] || {}, ya = !!p.waktu;
            return '<button class="btn-centang' + (ya ? ' ya' : '') + '" data-item="' + c.id + '" data-anak="' + a.id + '" aria-pressed="' + ya + '"><span>' + esc(c.label) + '</span><span class="kecil">' + (ya ? ic('checkc') + ' ' + jam(p.waktu) + (p.oleh ? ' · ' + esc(p.oleh) : '') : 'Ketuk jika sudah') + '</span></button>';
          }).join('') + '</section>';
      }).join('') +
      '<section class="kartu"><h2 class="t-md">Hari ini</h2>' + daftar(d.item.hari) + '</section><section class="kartu mt16"><h2 class="t-md">Besok · ' + Tgl.indo(d.besok, true) + '</h2>' + daftar(d.item.besok) + '</section>' +
      '<p class="cap mt16" style="text-align:center">Tas Beres · tautan ini pribadi, jangan dibagikan.</p>';
  }
  el.addEventListener('click', function (e) {
    var b = e.target.closest('.btn-centang'); if (!b) return;
    var nilai = !b.classList.contains('ya');
    b.classList.toggle('ya', nilai); b.setAttribute('aria-pressed', nilai);   // optimistis
    T('pengasuh.centang', { t: t, item: b.dataset.item, anak_id: b.dataset.anak, nilai: nilai }).then(function (r) {
      data.centang.forEach(function (c) { if (c.id === b.dataset.item) c.per.forEach(function (p) { if (p.anak_id === b.dataset.anak) { p.waktu = r.waktu; p.oleh = r.oleh || data.nama; } }); });
      gambar(); toast(nilai ? 'Tercatat. Terima kasih!' : 'Dibatalkan', 'ok');
    }, function (er) { b.classList.toggle('ya', !nilai); galatKe(er); });
  });
  var simpan = 'tb_pengasuh_' + t.split('.')[0];
  try { var lama = JSON.parse(localStorage.getItem(simpan) || 'null'); if (lama) { data = lama; App.boot = { anak: lama.anak, hariIni: lama.hariIni }; gambar(); } } catch (e) { }
  T('pengasuh.lihat', { t: t }).then(function (d) {
    data = d; App.boot = { anak: d.anak, hariIni: d.hariIni }; gambar();
    try { localStorage.setItem(simpan, JSON.stringify(d)); } catch (e) { }
  }, function (er) { if (!data || er.code === 'TAUTAN') salah(er.message); else toast(er.message, 'galat'); });
})();
