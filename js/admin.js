/**
 * admin.js — panel tim internal: Ringkasan, Keluarga & antrean setup, Log Kirim, Pembayaran, Metode Bayar, Kode Promo, Garansi, Pengaturan
 * (nilai umum, nomor WA admin, Client ID Google, token Fonnte di Script Properties, penyedia AI + failover, tugas manual, ekspor CSV, migrasi).
 */
function tabelAdm(kepala, baris, kosongTeks) {
  if (!baris.length) return '<p class="kecil">' + (kosongTeks || 'Belum ada data.') + '</p>';
  return '<div class="tabel-wrap"><table class="tabel"><thead><tr>' + kepala.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' +
    baris.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
}

/* ============================== RINGKASAN ============================== */
Router.daftar('admin', {
  judul: 'Ringkasan Admin', peran: ['admin'], muat: function () { return [['admin.ringkasan', {}]]; },
  render: function (ctx) {
    return ambilSemua(this).then(function (h) {
      var d = h[0], s = d.stat;
      var maks = 100, min = Math.min.apply(null, d.tren.map(function (t) { return t.persen; }).concat([90]));
      var tren = d.tren.length ? '<div class="batang" style="height:150px;grid-template-columns:repeat(' + d.tren.length + ',1fr);gap:6px" role="img" aria-label="Persentase tepat waktu per malam">' + d.tren.map(function (t) {
        var tinggi = Math.max(6, (t.persen - min + 2) / (maks - min + 2) * 100);
        return '<div class="kol" title="' + Tgl.indo(t.tanggal) + ': ' + t.persen + '% dari ' + t.total + '"><div class="tumpuk-b" style="height:100%"><div class="seg-b ' + (t.persen >= 98 ? 'w-mint' : t.persen >= 90 ? 'w-kuning' : 'w-pink') + '" style="height:' + tinggi + '%"></div></div><span class="lbl">' + Number(t.tanggal.slice(8)) + '</span></div>';
      }).join('') + '</div><p class="cap mt8">Persentase checklist terkirim sebelum batas garansi, 14 malam terakhir.</p>' : '<p class="kecil">Data muncul setelah checklist malam pertama.</p>';
      ctx.el.innerHTML = kepalaHal('Ringkasan Operasional', 'Panel admin Tas Beres · ' + Tgl.indo(App.boot.hariIni, true), '<button class="btn kecil sekunder" data-aksi="segar">' + ic('refresh', 'sm') + ' Segarkan</button>') +
        (s.menungguVerifikasi ? '<a class="banner kuning" href="#/admin-bayar" style="color:inherit;margin-bottom:16px"><div class="kiri"><div class="ik">' + ic('wallet') + '</div><p class="tebal">' + s.menungguVerifikasi + ' pembayaran menunggu verifikasi</p></div>' + ic('next', 'sm') + '</a>' : '') +
        (!d.pemicu.fonnte ? '<a class="banner merah" href="#/admin-atur" style="color:inherit;margin-bottom:16px"><div class="kiri"><div class="ik">' + ic('alert') + '</div><p class="tebal">Token Fonnte belum diisi: WA tidak akan terkirim.</p></div>' + ic('next', 'sm') + '</a>' : '') +
        '<section class="statgrid" style="margin-top:0">' +
        statK('biru', 'family', 'Keluarga aktif', s.keluargaAktif, '+' + s.baruPekanIni + ' daftar pekan ini', '#/admin-keluarga') +
        statK('mint', 'clock', 'Tepat waktu malam ini', s.tepatMalamIni == null ? '—' : s.tepatMalamIni + '%', s.terjadwalMalamIni + ' checklist terjadwal', '#/admin-log') +
        statK('pink', 'shield', 'Kredit garansi bulan ini', s.kreditHari + ' hari', s.kreditKali + ' kejadian', '#/admin-garansi') +
        statK('kuning', 'sparkle', 'Akurasi AI', s.akurasiAi == null ? '—' : s.akurasiAi + '%', s.kartuAi + ' kartu · target 80%', '#/admin-atur') + '</section>' +
        '<div class="grid2 mt16"><article class="kartu"><div class="judul-bagian"><h2 class="t-md">Tren tepat waktu</h2><span class="pil mint">Target 98%</span></div>' + tren + '</article>' +
        '<article class="kartu"><div class="judul-bagian"><h2 class="t-md">Kursi pendiri</h2><span class="pil ungu">' + s.kursiTerjual + '/' + s.kursiTotal + '</span></div><div class="progres" style="background:var(--ungu-l)"><div style="width:' + Math.min(100, s.kursiTerjual / Math.max(1, s.kursiTotal) * 100) + '%;background:var(--ungu)"></div></div>' +
        '<h3 class="t-md mt16" style="margin-bottom:6px">Jadwal malam ini</h3><div class="baris"><span>Checklist disusun (19.00)</span>' + pilStatus(d.jadwal.checklist === 'disusun' ? 'selesai' : 'belum') + '</div>' +
        '<div class="baris"><span>Cek garansi (20.20)</span>' + pilStatus(d.jadwal.garansi === 'selesai' ? 'selesai' : 'belum') + '</div><div class="baris"><span>Pemicu terakhir berjalan</span><span class="kecil num">' + esc(String(d.pemicu.terakhir || 'belum pernah').replace('T', ' ').slice(0, 16)) + '</span></div></article></div>' +
        '<article class="kartu mt16"><div class="judul-bagian"><h2 class="t-md">Antrean setup keluarga baru</h2><a class="kecil tebal" href="#/admin-keluarga">Semua</a></div>' +
        (d.antreanSetup.length ? d.antreanSetup.map(function (k) { return '<div class="baris"><div><p class="b1">' + esc(k.nama) + '</p><p class="b2">' + k.anak + ' anak · setup ' + esc(k.status) + '</p></div><div class="flex"><button class="btn kecil sekunder" data-aksi="buka" data-id="' + k.id + '">Buka</button><button class="btn kecil" data-aksi="setup" data-id="' + k.id + '">Tandai selesai</button></div></div>'; }).join('') : '<p class="kecil">Tidak ada antrean setup.</p>') + '</article>';
      ctx.aksi('segar', function () { Q('admin.ringkasan', {}, { paksa: true }).then(function () { ctx.ulang(); }); });
      ctx.aksi('buka', function (t) { App.bukaKeluarga(t.dataset.id); });
      ctx.aksi('setup', function (t) { tombolSibuk(t, function () { return T('admin.setupSelesai', { kid: t.dataset.id }, { sesudah: [['admin.ringkasan', {}]] }); }).then(function () { toast('Setup ditandai selesai', 'ok'); ctx.ulang(); }, galatKe); });
    });
  }
});

/* ============================== KELUARGA ============================== */
Router.daftar('admin-keluarga', {
  judul: 'Keluarga', peran: ['admin'], muat: function () { return [['admin.keluarga', { q: (HST['admin-keluarga'] || {}).q || '' }]]; },
  render: function (ctx) {
    var st = ctx.st; st.q = st.q || ''; st.f = st.f || '';
    return ambilSemua(this).then(function (h) {
      var rows = h[0].filter(function (k) { return !st.f || k.status === st.f || (st.f === 'setup' && k.setup !== 'selesai'); });
      ctx.el.innerHTML = kepalaHal('Keluarga Pelanggan', h[0].length + ' keluarga') +
        '<div class="kartu"><form id="fCari" class="flex"><input class="input" name="q" value="' + esc(st.q) + '" placeholder="Cari nama, nomor WA, atau ID keluarga"><button class="btn" type="submit">Cari</button></form>' +
        '<div class="chips mt12">' + [['', 'Semua'], ['aktif', 'Aktif'], ['belum', 'Belum bayar'], ['habis', 'Habis'], ['setup', 'Perlu setup']].map(function (x) { return '<button class="chip' + (st.f === x[0] ? ' aktif' : '') + '" data-aksi="f" data-f="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div></div>' +
        '<section class="kartu mt16">' + tabelAdm(['Bunda', 'WA', 'Paket', 'Status', 'Berlaku', 'Anak', 'Setup', ''], rows.map(function (k) {
          return ['<b>' + esc(k.nama) + '</b><br><span class="cap">' + esc(k.id) + '</span>', esc(k.wa), esc(k.paket || '-'), pilStatus(k.status), k.berlaku_sampai ? Tgl.indo(k.berlaku_sampai) : '-', k.anak, pilStatus(k.setup === 'selesai' ? 'selesai' : 'baru'),
            '<div class="flex"><button class="btn kecil sekunder" data-aksi="buka" data-id="' + k.id + '">Buka</button><button class="btn kecil" data-aksi="atur" data-id="' + k.id + '">Atur</button></div>'];
        }), 'Tidak ada keluarga yang cocok.') + '</section>';
      ctx.on('submit', '#fCari', function (e, f) { e.preventDefault(); st.q = f.q.value.trim(); ctx.ulang(); });
      ctx.aksi('f', function (t) { st.f = t.dataset.f; ctx.ulang(); });
      ctx.aksi('buka', function (t) { App.bukaKeluarga(t.dataset.id); });
      ctx.aksi('atur', function (t) {
        var k = h[0].filter(function (x) { return x.id === t.dataset.id; })[0];
        var l = lembar({ judul: 'Atur ' + k.nama, isi: '<form id="fAk"><p class="kecil">Status: ' + pilStatus(k.status) + ' · berlaku sampai ' + (k.berlaku_sampai ? Tgl.indo(k.berlaku_sampai, true) : '-') + '</p>' +
          '<div class="dua"><label class="field"><span>Tambah/kurangi hari</span><input class="input" name="hari" type="number" value="183"></label><label class="field"><span>Paket</span><select class="input" name="paket"><option value="">(tetap)</option><option value="semester_pendiri">Semester Pendiri</option><option value="semester_normal">Semester Normal</option><option value="bulanan">Bulanan</option></select></label></div>' +
          '<label class="field"><span>Catatan admin</span><input class="input" name="catatan" value="' + esc(k.catatan || '') + '"></label><p class="cap">Gunakan untuk aktivasi manual, kompensasi, atau koreksi. Semua perubahan tercatat di Audit.</p></form>',
          kaki: '<button class="btn sekunder" data-tutup>Batal</button><button class="btn" data-ok>Simpan</button>' });
        l.el.querySelector('[data-ok]').onclick = function () {
          var d = bacaForm(l.el.querySelector('#fAk')); d.kid = k.id; d.hari = Number(d.hari) || 0;
          tombolSibuk(this, function () { return T('admin.aktifkan', d); }).then(function () { l.tutup(); toast('Langganan diperbarui', 'ok'); ctx.ulang(); }, galatKe);
        };
      });
    });
  }
});

/* ============================== LOG KIRIM ============================== */
Router.daftar('admin-log', {
  judul: 'Log Kirim', peran: ['admin'], muat: function () { var st = HST['admin-log'] || {}; return [['admin.log', { tanggal: st.tgl || App.boot.besok }]]; },
  render: function (ctx) {
    var st = ctx.st; st.tgl = st.tgl || App.boot.besok; st.f = st.f || '';
    return ambilSemua(this).then(function (h) {
      var d = h[0], hitung = {}; d.baris.forEach(function (b) { hitung[b.status] = (hitung[b.status] || 0) + 1; });
      var rows = d.baris.filter(function (b) { return !st.f || b.status === st.f; });
      ctx.el.innerHTML = kepalaHal('Log Kirim WhatsApp', 'Checklist untuk ' + Tgl.indo(d.tanggal, true) + ' · ' + d.total + ' pesan', '<div class="flex"><button class="btn-ikon" data-aksi="geser" data-n="-1" aria-label="Sebelumnya">' + ic('back', 'sm') + '</button><input type="date" class="input" style="width:auto;min-height:40px" id="tglLog" value="' + d.tanggal + '"><button class="btn-ikon" data-aksi="geser" data-n="1" aria-label="Berikutnya">' + ic('next', 'sm') + '</button></div>') +
        '<div class="chips">' + [['', 'Semua', d.total], ['terjadwal', 'Terjadwal'], ['terkirim', 'Terkirim'], ['antri', 'Antre'], ['terlambat', 'Terlambat'], ['gagal', 'Gagal']].map(function (x) {
          return '<button class="chip' + (st.f === x[0] ? ' aktif' : '') + '" data-aksi="f" data-f="' + x[0] + '">' + x[1] + ' · ' + (x[0] ? hitung[x[0]] || 0 : d.total) + '</button>';
        }).join('') + '</div><section class="kartu mt12">' + tabelAdm(['Keluarga', 'Penerima', 'Jenis', 'Jadwal', 'Terkirim', 'Status', 'Keterangan'], rows.map(function (b) {
          return [esc(b.keluarga), esc(b.penerima), esc(b.jenis), '<span class="num">' + jam(b.dijadwalkan) + '</span>', '<span class="num">' + jam(b.terkirim) + '</span>', pilStatus(b.status), '<span class="cap">' + esc(b.ket || '') + '</span>'];
        }), 'Belum ada log untuk tanggal ini.') + '</section>';
      ctx.aksi('f', function (t) { st.f = t.dataset.f; ctx.ulang(); });
      ctx.aksi('geser', function (t) { st.tgl = Tgl.tambah(st.tgl, Number(t.dataset.n)); ctx.ulang(); });
      ctx.on('change', '#tglLog', function (e, t) { if (t.value) { st.tgl = t.value; ctx.ulang(); } });
    });
  }
});

/* ============================== PEMBAYARAN ============================== */
Router.daftar('admin-bayar', {
  judul: 'Pembayaran', peran: ['admin'], muat: function () { return [['admin.pembayaran', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.f = st.f == null ? 'menunggu_verifikasi' : st.f;
    return ambilSemua(this).then(function (h) {
      var semua = h[0], cocok = function (b, f) { return !f || (f === 'nonaktif' ? !b.kel_aktif : b.status === f || (f === 'refund' && b.refund)); }, rows = semua.filter(function (b) { return cocok(b, st.f); });
      var total = semua.filter(function (b) { return b.status === 'lunas' && String(b.dibayar).slice(0, 7) === App.boot.hariIni.slice(0, 7); }).reduce(function (s, b) { return s + b.nominal; }, 0);
      ctx.el.innerHTML = kepalaHal('Pembayaran', 'Verifikasi bukti transfer · atur QRIS & rekening di Metode Bayar', '<span class="pil mint">Bulan ini ' + rpSingkat(total) + '</span>') +
        '<div class="chips">' + [['menunggu_verifikasi', 'Perlu verifikasi'], ['lunas', 'Lunas'], ['refund', 'Refund'], ['ditolak', 'Ditolak'], ['nonaktif', 'Customer tidak aktif'], ['', 'Semua']].map(function (x) {
          var n = semua.filter(function (b) { return cocok(b, x[0]); }).length;
          return '<button class="chip' + (st.f === x[0] ? ' aktif' : '') + '" data-aksi="f" data-f="' + x[0] + '">' + x[1] + ' · ' + n + '</button>';
        }).join('') + '</div><section class="kartu mt12">' + tabelAdm(['Keluarga', 'Produk', 'Nominal', 'Dibuat', 'Status', 'Bukti', 'Aksi'], rows.map(function (b) {
          var aksi = b.status === 'menunggu_verifikasi' ? '<div class="flex"><button class="btn kecil mint" data-aksi="setuju" data-id="' + b.id + '">Setujui</button><button class="btn kecil bahaya" data-aksi="tolak" data-id="' + b.id + '">Tolak</button></div>'
            : b.refund === 'diminta' ? '<div class="flex"><button class="btn kecil" data-aksi="refund" data-s="selesai" data-id="' + b.id + '">Refund selesai</button><button class="btn kecil sekunder" data-aksi="refund" data-s="ditolak" data-id="' + b.id + '">Tolak</button></div>' : (b.refund ? '<span class="cap">Refund ' + esc(b.refund) + '</span>' : '');
          // Revisi 2: hapus pembayaran customer yang sudah tidak aktif / tidak berlangganan
          if (b.boleh_hapus && b.refund !== 'diminta') aksi += '<button class="btn kecil garis bahaya-garis" data-aksi="hapus" data-id="' + b.id + '" aria-label="Hapus pembayaran ' + esc(b.keluarga) + '">' + ic('trash', 'sm') + ' Hapus</button>';
          return ['<b>' + esc(b.keluarga) + '</b>' + (b.kel_aktif ? '' : '<br><span class="pil abu">Tidak aktif</span>'), esc(b.nama) + (b.promo ? '<br><span class="pil mint">' + ic('tag', 'sm') + ' ' + esc(b.promo) + '</span>' : '') + (b.metode_dipakai ? '<br><span class="cap">' + esc(b.metode_dipakai) + '</span>' : ''), '<span class="num">' + rp(b.nominal) + '</span>', '<span class="cap">' + esc(String(b.dibuat).slice(0, 16).replace('T', ' ')) + '</span>', pilStatus(b.status),
            b.bukti_url ? '<a href="' + esc(b.bukti_url) + '" target="_blank" rel="noopener">' + ic('eye', 'sm') + ' Lihat</a>' : '<span class="cap">—</span>', aksi];
        }), 'Tidak ada pembayaran di filter ini.') + '</section><p class="cap mt12">Nominal sudah termasuk kode unik 3 digit untuk mencocokkan mutasi rekening. Menyetujui = paket aktif + WA konfirmasi ke Bunda. Tombol Hapus hanya muncul untuk customer yang sudah tidak aktif.</p>';
      ctx.aksi('f', function (t) { st.f = t.dataset.f; ctx.ulang(); });
      ctx.aksi('hapus', function (t) {
        var b = semua.filter(function (x) { return x.id === t.dataset.id; })[0]; if (!b) return;
        var lain = semua.filter(function (x) { return x.kid === b.kid && x.boleh_hapus; }).length;
        var pendiri = b.status === 'lunas' && b.produk === 'semester_pendiri';
        var l = lembar({ judul: 'Hapus pembayaran', isi: '<p class="kecil"><b>' + esc(b.keluarga) + '</b> sudah tidak berlangganan. Catatan pembayaran yang dihapus tidak bisa dikembalikan, dan foto bukti bayarnya ikut dibuang dari Drive.</p>' +
          '<div class="kartu" style="margin:12px 0 0;background:var(--krem)"><p class="tebal" style="margin:0">' + esc(b.nama) + ' · ' + rp(b.nominal) + '</p><p class="cap" style="margin:2px 0 0">' + esc(String(b.dibuat).slice(0, 10)) + ' · ' + esc(b.status.replace('_', ' ')) + '</p></div>' +
          (pendiri ? '<div class="banner kuning mt12"><p class="kecil">Ini pembayaran lunas paket pendiri. Menghapusnya membuat 1 kursi pendiri kembali tersedia.</p></div>' : '') +
          '<span class="galat" id="gHb" hidden></span>',
          kaki: (lain > 1 ? '<button class="btn sekunder" data-semua>Hapus semua (' + lain + ')</button>' : '<button class="btn sekunder" data-tutup>Batal</button>') + '<button class="btn bahaya" data-ok>Hapus ini</button>' });
        function jalan(btn, p) {
          var g = l.el.querySelector('#gHb'); g.hidden = true;
          tombolSibuk(btn, function () { return T('admin.hapusBayar', p, { sesudah: [['admin.pembayaran', {}]] }); })
            .then(function (r) { l.tutup(); toast((r && r.dihapus > 1 ? r.dihapus + ' pembayaran' : 'Pembayaran') + ' dihapus', 'ok'); ctx.ulang(); }, function (e) { g.textContent = e.message; g.hidden = false; });
        }
        l.el.querySelector('[data-ok]').onclick = function () { jalan(this, { id: b.id }); };
        var s = l.el.querySelector('[data-semua]'); if (s) s.onclick = function () { jalan(this, { kid: b.kid }); };
      });
      ctx.aksi('setuju', function (t) {
        var b = semua.filter(function (x) { return x.id === t.dataset.id; })[0];
        konfirmasi('Setujui pembayaran?', esc(b.keluarga) + ' · ' + esc(b.nama) + ' · <b>' + rp(b.nominal) + '</b>. Pastikan dana sudah masuk ke rekening.', { ok: 'Setujui' }).then(function (y) {
          if (y) tombolSibuk(t, function () { return T('admin.verifikasiBayar', { id: b.id, setuju: true }, { sesudah: [['admin.pembayaran', {}]] }); }).then(function () { toast('Pembayaran disetujui, paket aktif', 'ok'); ctx.ulang(); }, galatKe);
        });
      });
      ctx.aksi('tolak', function (t) {
        var l = lembar({ judul: 'Tolak pembayaran', isi: '<label class="field"><span>Alasan (dikirim ke Bunda via WA)</span><input class="input" id="alasan" value="Bukti transfer tidak terbaca. Mohon unggah ulang."></label>', kaki: '<button class="btn sekunder" data-tutup>Batal</button><button class="btn bahaya" data-ok>Tolak</button>' });
        l.el.querySelector('[data-ok]').onclick = function () { tombolSibuk(this, function () { return T('admin.verifikasiBayar', { id: t.dataset.id, setuju: false, catatan: l.el.querySelector('#alasan').value }, { sesudah: [['admin.pembayaran', {}]] }); }).then(function () { l.tutup(); ctx.ulang(); }, galatKe); };
      });
      ctx.aksi('refund', function (t) {
        konfirmasi(t.dataset.s === 'selesai' ? 'Tandai refund selesai?' : 'Tolak permintaan refund?', t.dataset.s === 'selesai' ? 'Paket keluarga ini langsung dinonaktifkan.' : 'Paket tetap berjalan.', { ok: 'Ya', bahaya: t.dataset.s === 'selesai' }).then(function (y) {
          if (y) T('admin.refund', { id: t.dataset.id, status: t.dataset.s }, { sesudah: [['admin.pembayaran', {}]] }).then(function () { ctx.ulang(); }, galatKe);
        });
      });
    });
  }
});

/* ============================== METODE BAYAR (Revisi 1) ============================== */
var JENIS_METODE = [['qris', 'QRIS'], ['bank', 'Transfer bank'], ['ewallet', 'E-wallet'], ['lainnya', 'Lainnya']];
Router.daftar('admin-metode', {
  judul: 'Metode Bayar', peran: ['admin'], muat: function () { return [['admin.metode', {}]]; },
  render: function (ctx) {
    return ambilSemua(this).then(function (h) {
      var rows = h[0];
      ctx.el.innerHTML = kepalaHal('Metode Bayar', 'QRIS, rekening bank, dan e-wallet yang tampil saat Bunda membayar', '<button class="btn kecil" data-aksi="baru">' + ic('plus', 'sm') + ' Metode</button>') +
        (rows.length ? '<section class="grid2">' + rows.map(function (m, i) {
          return '<article class="kartu" style="margin:0"><div class="antara"><div><p class="tebal" style="margin:0">' + esc(m.nama) + '</p><div class="flex mt8"><span class="pil ungu">' + esc(m.jenis_label) + '</span>' + (m.aktif ? '<span class="pil mint">Tampil</span>' : '<span class="pil abu">Disembunyikan</span>') + (m.jenis === 'qris' ? (m.qris_payload ? '<span class="pil biru">QRIS dinamis</span>' : '<span class="pil kuning">QRIS statis</span>') : '') + '</div></div>' +
            '<div class="flex">' + (i > 0 ? '<button class="btn-ikon datar" data-aksi="naik" data-i="' + i + '" aria-label="Naikkan urutan">' + ic('up', 'sm') + '</button>' : '') + '<button class="btn-ikon datar" data-aksi="ubah" data-id="' + m.id + '" aria-label="Ubah ' + esc(m.nama) + '">' + ic('edit', 'sm') + '</button></div></div>' +
            (m.nomor ? '<p class="kecil mt8" style="margin-bottom:0"><span class="salin-no">' + esc(m.nomor) + '</span>' + (m.atas_nama ? ' · a.n. ' + esc(m.atas_nama) : '') + '</p>' : '') +
            (m.gambar ? '<img class="gambar-pratinjau mt8" src="' + m.gambar + '" alt="' + esc(m.nama) + '">' : '') + (m.petunjuk ? '<p class="cap mt8" style="margin-bottom:0">' + esc(m.petunjuk) + '</p>' : '') + '</article>';
        }).join('') + '</section>' : '<section class="kartu">' + kosong('Belum ada metode bayar. Tambahkan QRIS (unggah gambarnya) atau rekening bank agar Bunda bisa membayar.', '<button class="btn" data-aksi="baru">' + ic('plus', 'sm') + ' Tambah metode</button>') + '</section>') +
        '<p class="cap mt12">Gambar QRIS disimpan privat di Google Drive Anda. QRIS dinamis: isi QRIS dibaca otomatis dari gambar, lalu nominal tagihan (termasuk kode unik & promo) langsung tertanam di QR yang dilihat Bunda. Urutan di sini = urutan tampil.</p>';
      ctx.aksi('baru', function () { formMetode({}, function () { ctx.ulang(); }); });
      ctx.aksi('ubah', function (t) { formMetode(rows.filter(function (m) { return m.id === t.dataset.id; })[0], function () { ctx.ulang(); }); });
      ctx.aksi('naik', function (t) {
        var i = Number(t.dataset.i), ids = rows.map(function (m) { return m.id; }), x = ids[i]; ids[i] = ids[i - 1]; ids[i - 1] = x;
        T('admin.metodeUrut', { urutan: ids }, { sesudah: [['admin.metode', {}]] }).then(function () { ctx.ulang(); }, galatKe);
      });
    });
  }
});
function formMetode(m, selesai) {
  var gambar = '', hapusGambar = false;
  var l = lembar({ judul: m.id ? 'Ubah metode bayar' : 'Metode bayar baru', isi: '<form id="fMe">' +
    '<div class="dua"><label class="field"><span>Jenis</span><select class="input" name="jenis">' + JENIS_METODE.map(function (x) { return '<option value="' + x[0] + '"' + ((m.jenis || 'qris') === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' +
    '<label class="field"><span>Nama tampil</span><input class="input" name="nama" value="' + esc(m.nama || '') + '" placeholder="QRIS Tas Beres / BCA / DANA" maxlength="60" required></label></div>' +
    '<div class="dua" id="bNomor"><label class="field"><span>Nomor rekening / akun</span><input class="input" name="nomor" inputmode="numeric" value="' + esc(m.nomor || '') + '" maxlength="60"></label>' +
    '<label class="field"><span>Atas nama</span><input class="input" name="atas_nama" value="' + esc(m.atas_nama || '') + '" maxlength="60"></label></div>' +
    '<div class="field"><span id="lblGambar">Gambar QRIS</span><div class="flex bungkus"><label class="btn sekunder kecil" style="cursor:pointer">' + ic('upload', 'sm') + ' <span>Pilih gambar</span><input type="file" accept="image/*" id="gbr" hidden></label>' +
    (m.punya_gambar ? '<button type="button" class="btn garis kecil" id="hapusGbr">Hapus gambar</button>' : '') + '</div><img class="gambar-pratinjau mt8" id="pratinjau" alt="Pratinjau"' + (m.gambar ? ' src="' + m.gambar + '"' : ' hidden') + '></div>' +
    '<div id="bQris" class="qris-baca"><div class="banner mt8" id="stQris"></div><details class="mt8"><summary class="cap" style="cursor:pointer">Isi QRIS (terbaca otomatis dari gambar)</summary>' +
    '<textarea class="input mt8" name="qris_payload" id="qrisIsi" rows="3" spellcheck="false" style="font-family:monospace;font-size:12px;min-height:72px" placeholder="000201010211...">' + esc(m.qris_payload || '') + '</textarea></details></div>' +
    '<label class="field"><span>Petunjuk (opsional)</span><input class="input" name="petunjuk" value="' + esc(m.petunjuk || '') + '" placeholder="Scan dengan aplikasi bank atau e-wallet apa saja" maxlength="300"></label>' +
    '<label class="antara"><span class="tebal">Tampilkan ke Bunda</span><input type="checkbox" class="toggle" name="aktif"' + (m.aktif === false ? '' : ' checked') + '></label>' +
    '<span class="galat" id="gMe" hidden></span></form>',
    kaki: (m.id ? '<button class="btn bahaya" data-hapus>' + ic('trash', 'sm') + '</button>' : '<button class="btn sekunder" data-tutup>Batal</button>') + '<button class="btn" data-ok>Simpan</button>' });
  var f = l.el.querySelector('#fMe'), pr = l.el.querySelector('#pratinjau');
  var stQ = l.el.querySelector('#stQris'), isiQ = l.el.querySelector('#qrisIsi');
  function statusQris(pesan, jenis) { stQ.className = 'banner mt8 ' + (jenis || ''); stQ.innerHTML = '<p class="kecil" style="margin:0">' + pesan + '</p>'; }
  function cekIsi() {
    var v = isiQ.value.trim();
    if (!v) return statusQris(m.punya_gambar || gambar ? 'Isi QRIS belum terbaca. Bunda akan melihat gambar QRIS statis dan mengetik nominal sendiri. Unggah gambar yang lebih jelas agar QRIS dinamis aktif.' : 'Unggah gambar QRIS. Isinya dibaca otomatis agar nominal bisa tertanam di QR (QRIS dinamis).', 'kuning');
    var nm = namaQris(v);
    statusQris(nm === null ? 'Isi QRIS tidak valid. Coba unggah gambar yang lebih jelas.' : ic('checkc', 'sm') + ' QRIS dinamis aktif' + (nm ? ' · ' + esc(nm) : '') + '. Nominal tagihan otomatis tertanam saat Bunda membayar.', nm === null ? 'merah' : 'mint');
  }
  isiQ.oninput = cekIsi;
  function atur() { var j = f.jenis.value; l.el.querySelector('#bNomor').hidden = j === 'qris'; l.el.querySelector('#bQris').hidden = j !== 'qris'; l.el.querySelector('#lblGambar').textContent = j === 'qris' ? 'Gambar QRIS (wajib)' : 'Gambar / logo (opsional)'; if (j === 'qris') cekIsi(); }
  f.jenis.onchange = atur; atur();
  l.el.querySelector('#gbr').onchange = function () {
    var fl = this.files[0]; if (!fl) return;
    kompresFoto(fl, 900).then(function (url) { gambar = url; hapusGambar = false; pr.src = url; pr.hidden = false; if (f.jenis.value === 'qris') cekIsi(); }, galatKe);
    if (f.jenis.value === 'qris') {
      statusQris('Membaca isi QRIS dari gambar…');
      bacaQrDariFile(fl).then(function (teks) {
        if (teks && namaQris(teks) !== null) { isiQ.value = teks; cekIsi(); }
        else { isiQ.value = ''; statusQris('Kode QRIS tidak terbaca dari gambar ini. Gambar tetap bisa dipakai sebagai QRIS statis, atau unggah foto/tangkapan layar QRIS yang lebih tajam.', 'kuning'); }
      }, function () { isiQ.value = ''; cekIsi(); });
    }
  };
  var hg = l.el.querySelector('#hapusGbr'); if (hg) hg.onclick = function () { gambar = ''; hapusGambar = true; pr.hidden = true; pr.removeAttribute('src'); isiQ.value = ''; cekIsi(); };
  l.el.querySelector('[data-ok]').onclick = function () {
    var d = bacaForm(f), g = l.el.querySelector('#gMe'); g.hidden = true;
    d.id = m.id; if (gambar) d.gambar = gambar; if (hapusGambar) d.hapusGambar = true;
    d.qris_payload = d.jenis === 'qris' ? isiQ.value.trim() : '';
    if (d.jenis === 'qris') { d.nomor = ''; if (!gambar && (!m.punya_gambar || hapusGambar)) { g.textContent = 'Unggah gambar QRIS dulu.'; g.hidden = false; return; } }
    tombolSibuk(this, function () { return T('admin.metodeSimpan', d, { sesudah: [['admin.metode', {}]] }); }).then(function () { l.tutup(); toast('Metode bayar disimpan', 'ok'); selesai(); }, function (e) { g.textContent = e.message; g.hidden = false; });
  };
  var hp = l.el.querySelector('[data-hapus]');
  if (hp) hp.onclick = function () { konfirmasi('Hapus ' + esc(m.nama) + '?', 'Metode ini tidak lagi tampil saat Bunda membayar. Gambarnya ikut dihapus dari Drive.', { ok: 'Hapus', bahaya: true }).then(function (y) {
    if (y) T('admin.metodeHapus', { id: m.id }, { sesudah: [['admin.metode', {}]] }).then(function () { l.tutup(); toast('Metode dihapus', 'ok'); selesai(); }, galatKe);
  }); };
}

/** Revisi 2: baca isi kode QR dari berkas gambar (BarcodeDetector bila ada, selain itu jsQR dimuat saat dibutuhkan). */
function bacaQrDariFile(file) {
  return new Promise(function (ok, gagal) {
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () { URL.revokeObjectURL(url); ok(img); }; img.onerror = function () { URL.revokeObjectURL(url); gagal(new Error('Gambar tidak bisa dibaca.')); };
    img.src = url;
  }).then(function (img) {
    function kanvas(maks) {
      var s = Math.min(1, maks / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * s)); c.height = Math.max(1, Math.round(img.naturalHeight * s));
      var x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); return c;
    }
    function denganJsQR() {
      return muatJs('js/lib/jsqr.min.js?v=' + CFG.VERSI).then(function () {
        var hasil = '';
        [1600, 900, 500].some(function (m) {
          var c = kanvas(m), d = c.getContext('2d').getImageData(0, 0, c.width, c.height), r = jsQR(d.data, c.width, c.height, { inversionAttempts: 'attemptBoth' });
          if (r && r.data) { hasil = r.data; return true; } return false;
        });
        return hasil;
      });
    }
    if ('BarcodeDetector' in window) {
      return new BarcodeDetector({ formats: ['qr_code'] }).detect(kanvas(1600)).then(function (r) { return r && r[0] && r[0].rawValue ? r[0].rawValue : denganJsQR(); }, denganJsQR);
    }
    return denganJsQR();
  });
}
/** Nama merchant (tag 59) dari isi QRIS; '' bila tak ada; null bila bukan QRIS yang utuh. */
function namaQris(s) {
  s = String(s || '').trim(); if (s.indexOf('000201') !== 0) return null;
  var i = 0, nama = '';
  while (i + 4 <= s.length) {
    var id = s.substr(i, 2), n = Number(s.substr(i + 2, 2));
    if (!/^\d\d$/.test(id) || isNaN(n) || i + 4 + n > s.length) return null;
    if (id === '59') nama = s.substr(i + 4, n);
    i += 4 + n;
  }
  return i === s.length && /6304[0-9A-Fa-f]{4}$/.test(s) ? nama : null;
}

/* ============================== KODE PROMO (Revisi 1) ============================== */
var PRODUK_PROMO = [['semester_pendiri', 'Semester Pendiri'], ['semester_normal', 'Semester Normal'], ['bulanan', 'Bulanan'], ['anak_ketiga', 'Anak ke-3'], ['gadget', 'Modul Gadget'], ['setup_penuh', 'Setup Penuh']];
Router.daftar('admin-promo', {
  judul: 'Kode Promo', peran: ['admin'], muat: function () { return [['admin.promo', {}]]; },
  render: function (ctx) {
    return ambilSemua(this).then(function (h) {
      var rows = h[0], hari = App.boot.hariIni;
      function status(p) { return !p.aktif ? '<span class="pil abu">Nonaktif</span>' : (p.sampai && p.sampai < hari) ? '<span class="pil merah">Kedaluwarsa</span>' : (p.mulai && p.mulai > hari) ? '<span class="pil kuning">Terjadwal</span>' : (p.kuota && p.terpakai >= p.kuota) ? '<span class="pil merah">Kuota habis</span>' : '<span class="pil mint">Berlaku</span>'; }
      ctx.el.innerHTML = kepalaHal('Kode Promo', 'Potongan persen atau nominal saat Bunda membayar', '<button class="btn kecil" data-aksi="baru">' + ic('plus', 'sm') + ' Promo</button>') +
        '<section class="kartu">' + tabelAdm(['Kode', 'Potongan', 'Produk', 'Terpakai', 'Periode', 'Status', ''], rows.map(function (p) {
          return ['<b class="num">' + esc(p.kode) + '</b>' + (p.keterangan ? '<br><span class="cap">' + esc(p.keterangan) + '</span>' : ''), p.jenis === 'persen' ? p.nilai + '%' : rp(p.nilai),
            '<span class="cap">' + (p.produk.length ? p.produk.map(function (x) { return (PRODUK_PROMO.filter(function (y) { return y[0] === x; })[0] || [x, x])[1]; }).join(', ') : 'Semua produk') + '</span>',
            '<span class="num">' + p.terpakai + (p.kuota ? ' / ' + p.kuota : '') + '</span>', '<span class="cap">' + (p.mulai ? Tgl.indo(p.mulai, true) : 'kapan saja') + ' – ' + (p.sampai ? Tgl.indo(p.sampai, true) : 'tanpa batas') + '</span>', status(p),
            '<button class="btn-ikon datar" data-aksi="ubah" data-id="' + p.id + '" aria-label="Ubah ' + esc(p.kode) + '">' + ic('edit', 'sm') + '</button>'];
        }), 'Belum ada kode promo.') + '</section><p class="cap mt12">Satu keluarga hanya bisa memakai satu kode yang sama sekali. Kuota 0 = tanpa batas. Potongan 100% langsung mengaktifkan paket tanpa bukti bayar.</p>';
      ctx.aksi('baru', function () { formPromo({ jenis: 'persen', aktif: true, produk: [] }, function () { ctx.ulang(); }); });
      ctx.aksi('ubah', function (t) { formPromo(rows.filter(function (p) { return p.id === t.dataset.id; })[0], function () { ctx.ulang(); }); });
    });
  }
});
function formPromo(p, selesai) {
  var l = lembar({ judul: p.id ? 'Ubah kode promo' : 'Kode promo baru', isi: '<form id="fPr">' +
    '<label class="field"><span>Kode</span><input class="input" name="kode" value="' + esc(p.kode || '') + '" placeholder="TENANG25" maxlength="30" autocapitalize="characters" autocomplete="off" required style="text-transform:uppercase"></label>' +
    '<div class="dua"><label class="field"><span>Jenis potongan</span><select class="input" name="jenis"><option value="persen"' + (p.jenis === 'persen' ? ' selected' : '') + '>Persen (%)</option><option value="nominal"' + (p.jenis === 'nominal' ? ' selected' : '') + '>Nominal (Rp)</option></select></label>' +
    '<label class="field"><span>Nilai</span><input class="input" name="nilai" inputmode="numeric" value="' + (p.nilai || '') + '" placeholder="25" required></label></div>' +
    '<div class="field"><span>Berlaku untuk (kosong = semua produk)</span><div class="chips bungkus">' + PRODUK_PROMO.map(function (x) { return '<label class="chip"><input type="checkbox" name="produk" data-multi="1" value="' + x[0] + '"' + ((p.produk || []).indexOf(x[0]) > -1 ? ' checked' : '') + '>' + x[1] + '</label>'; }).join('') + '</div></div>' +
    '<div class="dua"><label class="field"><span>Mulai (opsional)</span><input class="input" type="date" name="mulai" value="' + esc(p.mulai || '') + '"></label><label class="field"><span>Berakhir (opsional)</span><input class="input" type="date" name="sampai" value="' + esc(p.sampai || '') + '"></label></div>' +
    '<div class="dua"><label class="field"><span>Kuota pemakaian (0 = tanpa batas)</span><input class="input" name="kuota" inputmode="numeric" value="' + (p.kuota || 0) + '"></label>' +
    '<label class="field"><span>Keterangan internal</span><input class="input" name="keterangan" value="' + esc(p.keterangan || '') + '" maxlength="120" placeholder="Promo grup WA sekolah"></label></div>' +
    '<label class="antara"><span class="tebal">Aktif</span><input type="checkbox" class="toggle" name="aktif"' + (p.aktif === false ? '' : ' checked') + '></label>' +
    (p.id ? '<p class="cap">Sudah dipakai ' + p.terpakai + ' kali.</p>' : '') + '<span class="galat" id="gPr" hidden></span></form>',
    kaki: (p.id ? '<button class="btn bahaya" data-hapus>' + ic('trash', 'sm') + '</button>' : '<button class="btn sekunder" data-tutup>Batal</button>') + '<button class="btn" data-ok>Simpan</button>' });
  l.el.querySelector('[data-ok]').onclick = function () {
    var d = bacaForm(l.el.querySelector('#fPr')), g = l.el.querySelector('#gPr'); g.hidden = true;
    d.id = p.id; d.kode = String(d.kode || '').trim().toUpperCase(); d.nilai = Number(String(d.nilai).replace(/[^\d.]/g, '')) || 0; d.kuota = Number(String(d.kuota).replace(/\D/g, '')) || 0;
    tombolSibuk(this, function () { return T('admin.promoSimpan', d, { sesudah: [['admin.promo', {}]] }); }).then(function () { l.tutup(); toast('Kode promo disimpan', 'ok'); selesai(); }, function (e) { g.textContent = e.message; g.hidden = false; });
  };
  var hp = l.el.querySelector('[data-hapus]');
  if (hp) hp.onclick = function () { konfirmasi('Hapus kode ' + esc(p.kode) + '?', 'Kode tidak bisa dipakai lagi. Pembayaran yang sudah memakai kode ini tidak berubah.', { ok: 'Hapus', bahaya: true }).then(function (y) {
    if (y) T('admin.promoHapus', { id: p.id }, { sesudah: [['admin.promo', {}]] }).then(function () { l.tutup(); toast('Kode promo dihapus', 'ok'); selesai(); }, galatKe);
  }); };
}

/* ============================== GARANSI ============================== */
Router.daftar('admin-garansi', {
  judul: 'Garansi', peran: ['admin'], muat: function () { return [['admin.garansi', {}]]; },
  render: function (ctx) {
    return ambilSemua(this).then(function (h) {
      var rows = h[0], total = rows.reduce(function (s, g) { return s + g.hari; }, 0);
      ctx.el.innerHTML = kepalaHal('Garansi Jam 8 Malam', 'Kredit otomatis bila checklist lewat ' + jam(App.boot.setting.GARANSI_BATAS || '20:15'), '<span class="pil pink">' + total + ' hari kredit</span>') +
        '<section class="kartu">' + tabelAdm(['Keluarga', 'Malam terlambat', 'Kredit', 'Alasan', 'Diterapkan'], rows.map(function (g) {
          return [esc(g.keluarga), Tgl.indo(g.tanggal, true), '+' + g.hari + ' hari', '<span class="cap">' + esc(g.alasan) + '</span>', '<span class="cap">' + esc(String(g.diterapkan).slice(0, 16).replace('T', ' ')) + '</span>'];
        }), 'Belum ada kredit garansi. Semua checklist tepat waktu.') + '</section>';
    });
  }
});

/* ============================== PENGATURAN ============================== */
var LABEL_SETTING = { APP_URL: 'URL app (GitHub Pages)', ADMIN_WA: 'Nomor WA admin', KURSI_PENDIRI: 'Jumlah kursi pendiri', HARGA_PENDIRI: 'Harga paket pendiri', HARGA_NORMAL: 'Harga paket normal',
  QRIS_URL: 'URL gambar QRIS', REKENING_INFO: 'Info rekening (opsional)', GATEWAY: 'Gerbang bayar', NOTIF_WA_AKTIF: 'WA aktif (1/0)', NOTIF_EMAIL_AKTIF: 'Email cadangan aktif (1/0)',
  JEDA_KIRIM_MENIT: 'Sebaran kirim (menit sebelum jam kirim)', FOTO_SIMPAN_HARI: 'Simpan foto (hari)', ARSIP_HARI: 'Arsip data lama (hari)', GARANSI_BATAS: 'Batas garansi (HH:MM)',
  GARANSI_HARI_KREDIT: 'Kredit per keterlambatan (hari)', REFUND_MALAM: 'Batas refund (malam)' };
Router.daftar('admin-atur', {
  judul: 'Pengaturan', peran: ['admin'], muat: function () { return [['admin.pengaturan', {}], ['ai.list', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.tab = st.tab || 'umum';
    return ambilSemua(this).then(function (h) {
      var d = h[0], ai = h[1].penyedia.slice().sort(function (a, b) { return Number(a.urutan) - Number(b.urutan); }), isi = '';
      var KHUSUS = ['ADMIN_WA', 'GOOGLE_CLIENT_ID', 'QRIS_URL', 'REKENING_INFO'], nilaiS = function (k) { return (d.setting.filter(function (s) { return s.kunci === k; })[0] || {}).nilai || ''; };
      if (st.tab === 'umum') isi = '<section class="kartu"><h2 class="t-md">Nomor WhatsApp Admin</h2><p class="kecil">Nomor ini menerima pemberitahuan saat Bunda mengunggah bukti bayar.</p>' +
        '<form id="fWaAdm" class="flex bungkus mt8"><input class="input" style="flex:1;min-width:200px" name="wa" type="tel" inputmode="tel" autocomplete="tel" placeholder="0812xxxxxxxx" value="' + esc(nilaiS('ADMIN_WA')) + '"><button class="btn" type="submit">Simpan nomor</button></form><span class="galat" id="gWaAdm" hidden></span></section>' +
        '<section class="kartu mt16"><h2 class="t-md">Login Google</h2><p class="kecil">Tempel OAuth Client ID (berakhiran <code>.apps.googleusercontent.com</code>). Kosongkan untuk menyembunyikan tombol "Masuk dengan Google".</p>' +
        '<form id="fGcid" class="flex bungkus mt8"><input class="input" style="flex:1;min-width:200px" name="cid" autocomplete="off" spellcheck="false" placeholder="1234567890-abc.apps.googleusercontent.com" value="' + esc(nilaiS('GOOGLE_CLIENT_ID')) + '"><button class="btn" type="submit">Simpan</button></form>' +
        '<p class="cap mt8">Login Google admin hanya untuk email admin yang terdaftar. Bunda yang baru pertama kali masuk dengan Google diminta menautkan nomor WA sekali.</p></section>' +
        '<form id="fSet" class="kartu mt16"><h2 class="t-md" style="margin-bottom:12px">Pengaturan lain</h2>' + d.setting.filter(function (s) { return KHUSUS.indexOf(s.kunci) < 0; }).map(function (s) {
        return '<label class="field"><span>' + esc(LABEL_SETTING[s.kunci] || s.kunci) + '</span><input class="input" name="' + esc(s.kunci) + '" value="' + esc(s.nilai) + '"' + (s.kunci === 'GATEWAY' ? ' readonly' : '') + '>' + (s.keterangan ? '<span class="cap">' + esc(s.keterangan) + '</span>' : '') + '</label>';
      }).join('') + '<button class="btn" type="submit">Simpan pengaturan</button></form>';
      if (st.tab === 'wa') isi = '<section class="kartu"><h2 class="t-md">Token Fonnte</h2><p class="kecil">Disimpan di Script Properties server, tidak pernah dikirim balik utuh. Kosongkan kolom untuk tidak mengubah.</p>' +
        d.rahasia.map(function (r) {
          return '<form class="fRah mt12" data-kunci="' + r.kunci + '"><label class="field"><span>' + (r.kunci === 'FONNTE_TOKEN' ? 'Token utama' : 'Token cadangan (failover)') + ' · ' + (r.ada ? '<span class="pil mint">' + esc(r.samar) + '</span>' : '<span class="pil merah">belum diisi</span>') + '</span>' +
            '<input class="input" name="nilai" type="password" autocomplete="off" placeholder="Tempel token baru"></label><div class="flex"><button class="btn kecil" type="submit">Simpan</button>' + (r.ada ? '<button class="btn kecil bahaya" type="button" data-aksi="hapusRah" data-k="' + r.kunci + '">Hapus</button>' : '') + '</div></form>';
        }).join('') + '</section><section class="kartu mt16"><h2 class="t-md">Uji kirim WA</h2><form id="fUji" class="flex mt8"><input class="input" name="wa" type="tel" placeholder="08xxxxxxxxxx" required><button class="btn" type="submit">' + ic('send', 'sm') + ' Kirim tes</button></form></section>' +
        '<section class="kartu mt16"><h2 class="t-md">Webhook Fonnte (pesan masuk &amp; STOP)</h2><p class="kecil">Di dashboard Fonnte → Device → Webhook, isi:<br><code>&lt;URL /exec&gt;' + esc(d.webhook) + '</code><br>Nilai rahasia lengkap ada di Script Properties <code>WEBHOOK_SECRET</code>.</p></section>';
      if (st.tab === 'ai') isi = '<p class="kecil">Urutan = prioritas failover. Bila penyedia pertama gagal/kuota habis, otomatis pindah ke berikutnya (jeda 10 menit untuk yang kehabisan kuota). Kunci API disimpan di Script Properties.</p>' +
        ai.map(function (p, i) {
          return '<article class="kartu mt12"><div class="antara bungkus"><div class="flex"><span class="nomor">' + (i + 1) + '</span><div><p class="tebal" style="margin:0">' + esc(p.penyedia) + '</p><span class="cap">' + esc(p.model) + '</span></div></div><div class="flex">' +
            (p.dingin ? '<span class="pil kuning">Jeda kuota</span>' : '') + (p.punyaKunci ? '<span class="pil mint">' + esc(p.kunci) + '</span>' : '<span class="pil abu">Tanpa kunci</span>') +
            '<input type="checkbox" class="toggle" data-aktif="' + p.id + '"' + (p.aktif ? ' checked' : '') + ' aria-label="Aktifkan ' + esc(p.penyedia) + '"></div></div>' +
            '<p class="cap mt8">Hari ini ' + p.hariIni + ' panggilan · berhasil ' + p.berhasil + ' · gagal ' + p.gagal + (p.rataMs ? ' · rata-rata ' + p.rataMs + ' ms' : '') + (p.errTerakhir ? ' · galat terakhir: ' + esc(p.errTerakhir) : '') + '</p>' +
            '<form class="fKunci flex mt8" data-id="' + p.id + '"><input class="input" name="nilai" type="password" autocomplete="off" placeholder="Tempel API key baru"><button class="btn kecil" type="submit">Simpan</button></form>' +
            (p.kunciUrl ? '<p class="cap mt8">Ambil kunci gratis: <a href="' + esc(p.kunciUrl) + '" target="_blank" rel="noopener">' + esc(p.kunciUrl.replace(/^https?:\/\//, '')) + '</a></p>' : '') +
            '<div class="flex bungkus mt8"><select class="input" style="flex:1;min-width:180px" data-model="' + p.id + '">' + uniq([p.model].concat(p.rekomendasi)).map(function (m) { return '<option' + (m === p.model ? ' selected' : '') + '>' + esc(m) + '</option>'; }).join('') + '</select>' +
            '<button class="btn kecil sekunder" data-aksi="muatModel" data-id="' + p.id + '">Muat daftar model</button><button class="btn kecil garis" data-aksi="uji" data-id="' + p.id + '">Uji</button>' +
            (i > 0 ? '<button class="btn-ikon datar" data-aksi="naik" data-i="' + i + '" aria-label="Naikkan prioritas">' + ic('up', 'sm') + '</button>' : '') + '</div></article>';
        }).join('');
      if (st.tab === 'tugas') isi = '<section class="kartu"><h2 class="t-md">Jalankan tugas sekarang</h2><p class="kecil">Biasanya berjalan otomatis lewat pemicu tiap 5 menit. Pakai untuk uji atau pemulihan.</p>' +
        [['checklist', 'Susun checklist malam ini'], ['antrean', 'Proses antrean kirim WA'], ['garansi', 'Cek garansi malam ini'], ['tagihan', 'Kirim pengingat tagihan H-3/H-0'], ['salinan', 'Perbarui salinan Google Sheet keluarga']].map(function (x) {
          return '<div class="baris"><span>' + x[1] + '</span><button class="btn kecil sekunder" data-aksi="tugas" data-t="' + x[0] + '">Jalankan</button></div>';
        }).join('') + '</section><section class="kartu mt16"><h2 class="t-md">Ekspor CSV</h2><div class="flex bungkus mt8">' + ['Keluarga', 'Pembayaran', 'LogKirim', 'KreditGaransi', 'Agenda', 'Tagihan', 'PesanMasuk'].map(function (t) {
          return '<button class="btn kecil garis" data-aksi="ekspor" data-t="' + t + '">' + ic('download', 'sm') + ' ' + t + '</button>';
        }).join('') + '</div></section><section class="kartu mt16"><h2 class="t-md">Migrasi dari spreadsheet lama</h2><p class="kecil">Upsert berdasarkan kolom ID dan nama header. Pindai dulu (tidak menulis), lalu jalankan.</p>' +
        '<form id="fMig"><label class="field"><span>URL atau ID spreadsheet lama</span><input class="input" name="sumber" required></label><div class="flex"><button class="btn sekunder" type="submit" data-mode="pindai">Pindai</button><button class="btn bahaya" type="button" data-aksi="migJalan">Jalankan migrasi</button></div></form><pre id="hasilMig" class="kode mt12" hidden></pre></section>';
      ctx.el.innerHTML = kepalaHal('Pengaturan', 'Versi server ' + esc(d.versi)) + '<div class="seg">' + [['umum', 'Umum'], ['wa', 'WhatsApp'], ['ai', 'AI'], ['tugas', 'Tugas & Data']].map(function (x) {
        return '<button class="' + (st.tab === x[0] ? 'aktif' : '') + '" data-aksi="tab" data-t="' + x[0] + '">' + x[1] + '</button>';
      }).join('') + '</div><div class="mt16">' + isi + '</div>';

      ctx.aksi('tab', function (t) { st.tab = t.dataset.t; ctx.ulang(); });
      ctx.on('submit', '#fSet', function (e, f) {
        e.preventDefault(); var o = bacaForm(f), arr = Object.keys(o).map(function (k) { return { kunci: k, nilai: o[k] }; });
        tombolSibuk(f.querySelector('[type=submit]'), function () { return T('admin.simpanPengaturan', { setting: arr }, { sesudah: [['admin.pengaturan', {}]] }); }).then(function (r) { toast(r.diubah + ' pengaturan diubah', 'ok'); ctx.ulang(); }, galatKe);
      });
      ctx.on('submit', '#fWaAdm', function (e, f) {
        e.preventDefault(); var g = ctx.el.querySelector('#gWaAdm'); g.hidden = true;
        tombolSibuk(f.querySelector('[type=submit]'), function () { return T('admin.simpanWaAdmin', { wa: f.wa.value }, { sesudah: [['admin.pengaturan', {}]] }); }).then(function (r) { toast(r.wa ? 'Nomor WA admin disimpan: ' + r.wa : 'Nomor WA admin dikosongkan', 'ok'); ctx.ulang(); }, function (er) { g.textContent = er.message; g.hidden = false; });
      });
      ctx.on('submit', '#fGcid', function (e, f) {
        e.preventDefault(); var v = f.cid.value.trim();
        if (v && !/\.apps\.googleusercontent\.com$/.test(v)) return toast('Client ID harus berakhiran .apps.googleusercontent.com', 'galat');
        tombolSibuk(f.querySelector('[type=submit]'), function () { return T('admin.simpanPengaturan', { setting: [{ kunci: 'GOOGLE_CLIENT_ID', nilai: v }] }, { sesudah: [['admin.pengaturan', {}]] }); }).then(function () {
          try { if (v) localStorage.setItem('tb_gcid', v); else localStorage.removeItem('tb_gcid'); } catch (er) { }
          toast(v ? 'Login Google aktif' : 'Login Google dimatikan', 'ok'); ctx.ulang();
        }, galatKe);
      });
      ctx.on('submit', '.fRah', function (e, f) {
        e.preventDefault(); var v = f.nilai.value.trim(); if (!v) return toast('Tempel token dulu', 'galat');
        tombolSibuk(f.querySelector('[type=submit]'), function () { return T('admin.simpanRahasia', { kunci: f.dataset.kunci, nilai: v }); }).then(function () { toast('Token disimpan', 'ok'); Q('admin.pengaturan', {}, { paksa: true }).then(function () { ctx.ulang(); }); }, galatKe);
      });
      ctx.aksi('hapusRah', function (t) { konfirmasi('Hapus token?', 'WA berhenti terkirim bila token utama dihapus.', { ok: 'Hapus', bahaya: true }).then(function (y) { if (y) T('admin.simpanRahasia', { kunci: t.dataset.k, nilai: '__HAPUS__' }).then(function () { Q('admin.pengaturan', {}, { paksa: true }).then(function () { ctx.ulang(); }); }, galatKe); }); });
      ctx.on('submit', '#fUji', function (e, f) { e.preventDefault(); tombolSibuk(f.querySelector('button'), function () { return T('admin.ujiWA', { wa: f.wa.value }); }).then(function (r) { toast('Tes diproses: ' + (r.dikirim || 0) + ' terkirim, ' + (r.gagal || 0) + ' gagal', r.gagal ? 'galat' : 'ok'); }, galatKe); });
      ctx.on('submit', '.fKunci', function (e, f) {
        e.preventDefault(); var v = f.nilai.value.trim(); if (!v) return toast('Tempel API key dulu', 'galat');
        tombolSibuk(f.querySelector('button'), function () { return T('ai.kunci', { id: f.dataset.id, nilai: v }); }).then(function () { toast('Kunci disimpan', 'ok'); Q('ai.list', {}, { paksa: true }).then(function () { ctx.ulang(); }); }, galatKe);
      });
      ctx.on('change', '[data-aktif]', function (e, t) { T('ai.simpan', { id: t.dataset.aktif, aktif: t.checked }, { sesudah: [['ai.list', {}]] }).then(function () { toast('Disimpan', 'ok'); }, galatKe); });
      ctx.on('change', '[data-model]', function (e, t) { T('ai.simpan', { id: t.dataset.model, model: t.value }, { sesudah: [['ai.list', {}]] }).then(function () { toast('Model diganti ke ' + t.value, 'ok'); ctx.ulang(); }, galatKe); });
      ctx.aksi('muatModel', function (t) {
        tombolSibuk(t, function () { return T('ai.model', { id: t.dataset.id, segar: true }); }).then(function (r) {
          var sel = ctx.el.querySelector('[data-model="' + t.dataset.id + '"]'), kini = sel.value;
          sel.innerHTML = uniq([kini].concat(r.model)).map(function (m) { return '<option' + (m === kini ? ' selected' : '') + '>' + esc(m) + '</option>'; }).join('');
          toast(r.model.length + ' model dimuat', 'ok');
        }, galatKe);
      });
      ctx.aksi('uji', function (t) { tombolSibuk(t, function () { return T('ai.uji', { id: t.dataset.id }); }).then(function (r) { toast(r.pesan, 'ok'); Q('ai.list', {}, { paksa: true }).then(function () { ctx.ulang(); }); }, galatKe); });
      ctx.aksi('naik', function (t) {
        var i = Number(t.dataset.i), ids = ai.map(function (p) { return p.id; }), x = ids[i]; ids[i] = ids[i - 1]; ids[i - 1] = x;
        T('ai.simpan', { urutan: ids }, { sesudah: [['ai.list', {}]] }).then(function () { ctx.ulang(); }, galatKe);
      });
      ctx.aksi('tugas', function (t) { tombolSibuk(t, function () { return T('admin.jalankan', { tugas: t.dataset.t }, { batasMs: 330000 }); }).then(function (r) { toast('Selesai: ' + JSON.stringify(r).slice(0, 120), 'ok'); }, galatKe); });
      ctx.aksi('ekspor', function (t) {
        tombolSibuk(t, function () { return Q('admin.ekspor', { tabel: t.dataset.t }, { paksa: true }); }).then(function (r) {
          var sel = function (v) { v = v == null ? '' : String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
          var csv = '﻿' + [r.kolom].concat(r.baris).map(function (b) { return b.map(sel).join(','); }).join('\n');
          var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = r.nama; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
        }, galatKe);
      });
      function mig(jalan, btn) {
        var f = ctx.el.querySelector('#fMig'), out = ctx.el.querySelector('#hasilMig');
        if (!f.sumber.value.trim()) return toast('Isi URL spreadsheet lama', 'galat');
        tombolSibuk(btn, function () { return T('admin.migrasi', { sumber: f.sumber.value.trim(), jalankan: jalan }, { batasMs: 330000 }); }).then(function (r) { out.hidden = false; out.textContent = JSON.stringify(r, null, 2); toast(jalan ? 'Migrasi selesai' : 'Pindai selesai', 'ok'); }, galatKe);
      }
      ctx.on('submit', '#fMig', function (e, f) { e.preventDefault(); mig(false, f.querySelector('[data-mode]')); });
      ctx.aksi('migJalan', function (t) { konfirmasi('Jalankan migrasi?', 'Data dari spreadsheet lama akan ditambahkan/diperbarui. Disarankan pindai dulu.', { ok: 'Jalankan', bahaya: true }).then(function (y) { if (y) mig(true, t); }); });
    });
  }
});
function uniq(a) { var o = []; a.forEach(function (x) { if (x && o.indexOf(x) < 0) o.push(x); }); return o; }
