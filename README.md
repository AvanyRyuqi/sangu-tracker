# SanguTracker — Android (Capacitor)

Web app `www/index.html` dibungkus jadi aplikasi Android. Tanpa login: semua data tersimpan
otomatis di perangkat (localStorage), terpisah di tiap HP. Ekspor/impor memakai Filesystem + Share.
Pengingat memakai `@capacitor/local-notifications`.

## Fitur
- **Catat otomatis dari notifikasi dan SMS bank / e-wallet.** Android membaca notifikasi (dan SMS
  transaksi) yang memuat "Rp", lalu app mengusulkan transaksi (jumlah, toko, kategori, wadah).
  Ketuk **Catat**, **Ubah**, atau ✕. Kategori belajar dari pilihanmu per toko.
  Aktifkan di **Lainnya → Catat Otomatis**. Semua diproses di HP, tidak ada data dikirim.
- **QRIS.** Pembayaran QRIS dikenali (nama merchant dibersihkan dari NMID/ID teknis).
- **Pemasukan usaha (penerima QRIS).** Uang masuk dari QRIS / app merchant dicatat terpisah dari
  sangu dan pagu, dengan status **belum cair / cair** (QRIS sering cair H+1). Notifikasi "dana cair"
  menandai pemasukan tertua otomatis. Kelola di **Lainnya → Pemasukan Usaha**.
- **Mode otomatis penuh.** Pengeluaran dari toko yang pernah kamu pilih kategorinya (di bawah batas
  nominal) dan pemasukan usaha dicatat sendiri. Ada kartu **Dicatat otomatis** di Beranda dengan
  tombol Urungkan. Uang masuk sangu dan transaksi baru tetap minta konfirmasi.
- **Rekonsiliasi saldo.** Notifikasi yang memuat "Sisa saldo Rp..." dipakai sebagai saldo asli.
  App membandingkan perubahan saldo antar notifikasi dengan transaksi yang tertangkap. Kalau tidak
  cocok, muncul kartu **Saldo asli** dengan selisihnya: "Saldo turun Rp15.000 tanpa catatan". Ketuk
  **Catat** untuk menjadikannya pengeluaran / sangu, atau ✕ kalau itu top up atau transfer sendiri.
  Tidak membandingkan dengan wadah di app (wadah app per minggu dan akun asli bisa berisi uang lain).
- **Tagihan berulang.** App mendeteksi pola kos, langganan, cicilan (mingguan / 2 mingguan /
  bulanan, nominal mirip) dari riwayat. Yang kamu aktifkan dibuatkan tagihan beberapa hari sebelum
  jatuh tempo, sehingga dana terkunci dan pagu harian mengecil. Lunas sendiri saat pembayarannya
  tercatat, lalu maju ke siklus berikutnya. Kelola di **Lainnya → Tagihan Berulang**.
- **Backup dan sinkron terenkripsi.** Data dienkripsi di HP (AES-256-GCM, kunci dari kata sandi
  lewat PBKDF2 200.000 putaran) sebelum disimpan. Pilih folder (penyimpanan HP atau Google Drive)
  sekali, lalu backup berjalan otomatis saat app dibuka dan sudah lewat jadwal. Beberapa HP dengan
  kata sandi sama bisa sinkron lewat folder yang sama (catatan yang lebih baru menang). Bisa juga
  dibagikan manual atau dipulihkan dari file. **Lainnya → Backup & Sinkron**.
- **Impor mutasi.** Impor CSV mutasi dari app / internet banking (kolom dikenali otomatis).
  Ada pratinjau dan deteksi dobel. **Lainnya → Data → Impor Mutasi**.
- **Prediksi.** Dari pola belanja 8 minggu: kapan uang operasional habis, sisa akhir minggu,
  proyeksi belanja bulan ini. Tagihan berulang tidak dihitung sebagai kebiasaan harian.
- **UI simpel.** Beranda = satu angka besar (pagu hari ini). Tombol **+** untuk Keluar / Masuk /
  Tukar / Talangan. Tab: Beranda · Minggu · Tabungan · Analisa · Lainnya.

## Struktur
- `www/index.html` — kerangka halaman
- `www/style.css` — tampilan dasar; `www/ui.css` — tampilan sederhana (menimpa style.css)
- `www/js/core.js` — helper, ikon, penyimpanan lokal, hitungan keuangan
- `www/js/dialogs.js` — form/dialog (pengeluaran, sangu, talangan, tagihan, dst.)
- `www/js/extras.js` — batas kategori, template cepat, notifikasi lokal
- `www/js/predict.js` — pola belanja dan prediksi
- `www/js/capture.js` — urai notifikasi/SMS, usulan, mode otomatis, pemasukan usaha, pengaturan
- `www/js/reconcile.js` — rekonsiliasi saldo dari "sisa saldo" di notifikasi
- `www/js/recur.js` — tagihan berulang (deteksi, kunci dana, lunas otomatis)
- `www/js/backup.js` — backup / sinkron terenkripsi
- `www/js/mutasi.js` — impor mutasi CSV
- `www/js/views.js` — tampilan tab, grafik, ekspor/impor, `init()`
- `native/android/*.java` — kode native: pembaca notifikasi, pembaca SMS, plugin Capacitor,
  plugin folder backup (Storage Access Framework)
- `scripts/native-notif.js` — memasang kode native + izin ke folder `android/`
- `scripts/android-version.js` — versionCode naik otomatis tiap build
- `scripts/signing.js` — memasang kunci tanda tangan tetap (`debug.keystore.b64`)

## Update tanpa uninstall
Android hanya mau menimpa app kalau (1) tanda tangannya sama dan (2) `versionCode` lebih besar.
- `scripts/signing.js` memasang `debug.keystore.b64` sebagai kunci debug di GitHub Actions, jadi
  tanda tangan selalu sama.
- `scripts/android-version.js` mengisi `versionCode` = menit sejak 1970, selalu naik.
Keduanya dijalankan otomatis oleh `npm run sync`. Data (localStorage) ikut terbawa saat update.
Catatan: APK lama yang dibuat sebelum kunci tetap ini tanda tangannya acak, jadi pemasangan
**pertama** dengan kunci tetap masih perlu uninstall (Export JSON atau Backup dulu). Setelah itu aman.
`debug.keystore.b64` adalah kunci debug untuk pemakaian pribadi. Jangan dipakai untuk Play Store.

## Build lokal (Android Studio + JDK 21)
```bash
npm install
npx cap add android
npm run assets      # ikon + splash (opsional, butuh folder assets/)
npm run sync        # pasang kode native, kunci tanda tangan, versionCode
npm run open        # buka Android Studio → Run
# atau APK debug: npm run apk  → android/app/build/outputs/apk/debug/app-debug.apk
```

## Build otomatis via GitHub Actions
Jalankan workflow **Build Android APK**. APK ada di Artifacts.
(Langkah `google-services.json` di workflow sudah tidak dipakai; aman dibiarkan atau dihapus.)

## Izin
- Notifikasi: **Lainnya → Catat Otomatis → Beri Izin**, lalu aktifkan SanguTracker.
- SMS: tombol **Beri Izin** di bagian SMS bank.
- Folder backup: pemilih folder Android muncul saat menekan **Pilih** di Backup & Sinkron.
- Kalau tombol izin abu-abu (APK dipasang manual, Android 13+): **Info Aplikasi → ⋮ → Izinkan
  setelan terbatas**, lalu ulangi.
- Daftar app terdaftar ada di `SanguListenerService.java` dan `CAP_APPS` di `capture.js`. Nama paket
  bisa beda antar versi. Cara mencari nama paket: nyalakan cakupan **luas** sebentar, lalu pilih
  app yang terdeteksi (Tambah / Usaha) di pengaturan.

## Batasan
- Backup otomatis berjalan saat app dibuka dan sudah lewat jadwal. Android tidak mengizinkan app
  berjalan sendiri di latar belakang tanpa izin khusus.
- Lupa kata sandi backup = backup tidak bisa dibuka. Tidak ada cara pemulihan.
- Sinkron dua HP memakai aturan "yang paling baru menang" per catatan. Catatan yang dihapus di satu
  HP bisa muncul lagi dari HP lain yang belum sinkron lebih dari 30 hari.
- Dua HP yang menerima notifikasi dari akun bank yang sama masing-masing mencatat transaksinya
  sendiri. Setelah sinkron bisa dobel; usulan dan pengaturan notifikasi sengaja tidak digabung.
- Rekonsiliasi hanya bekerja untuk app yang memuat "Sisa saldo" di notifikasinya.

## Catatan
- Data tidak ada di cloud kecuali backup terenkripsi yang kamu pilih sendiri.
- Notifikasi/SMS/folder backup hanya jalan di aplikasi Android (bukan di browser).
- Script Chart.js dimuat dari CDN, jadi grafik butuh internet. Untuk 100% offline,
  simpan file-nya ke `www/lib/` dan ubah tag `<script>` di `index.html`.
