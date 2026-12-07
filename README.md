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
  Kalau perubahan saldo tidak cocok dengan transaksi yang tertangkap, muncul kartu **Saldo asli**
  dengan selisihnya. Ketuk **Catat** atau ✕ (top up / transfer sendiri).
- **Tagihan berulang.** Pola kos, langganan, cicilan dideteksi dari riwayat. Yang diaktifkan dikunci
  dari pagu beberapa hari sebelum jatuh tempo, lunas sendiri saat pembayarannya tercatat.
- **Backup dan sinkron terenkripsi.** AES-256-GCM, kunci dari kata sandi (PBKDF2). Folder pilihan
  (penyimpanan HP atau Google Drive), backup otomatis saat app dibuka, sinkron beberapa HP, dan foto
  struk ikut (maks sekitar 8 MB). **Lainnya → Backup & Sinkron**.
- **Impor mutasi.** CSV dari app / internet banking, dengan pratinjau dan deteksi dobel.
- **Prediksi.** Kapan uang operasional habis, sisa akhir minggu, proyeksi belanja bulan ini.

### Baru di v1.4
- **Widget layar depan** "Pagu hari ini". Tekan lama layar depan → Widget → SanguTracker.
- **Ringkasan malam.** Notifikasi harian (jam bisa diatur) berisi belanja hari ini terhadap pagu,
  usulan yang belum dicatat, selisih saldo. Kalau app belum dibuka hari itu, yang dikirim hanya
  pengingat mencatat. **Lainnya → Widget & Ringkasan Malam**.
- **Kunci aplikasi.** PIN (disimpan sebagai hash) atau kunci layar HP (PIN/pola/sidik jari). Isi app
  disembunyikan dari tangkapan layar dan daftar aplikasi terakhir. Lupa PIN: buka dengan kunci layar HP.
- **Bisa beli ini?** Masukkan harga, app menjawab muat di pagu atau tidak, dan uang habis hari apa.
- **Laporan bulanan.** Belanja, sangu, tabungan, perbandingan dengan bulan lalu, kategori terbesar.
  Bisa dibagikan sebagai gambar. Kartu pengingat muncul di 10 hari pertama bulan.
- **Bagi tagihan (patungan).** Bagianmu jadi pengeluaran, bagian teman jadi Talangan.
- **Perkiraan goal tercapai** di tiap goal, dari laju alokasi 8 minggu terakhir.
- **Streak hemat.** Hari berturut-turut belanja di bawah jatah harian, dengan lencana.
- **Sangu terjadwal.** App menebak kapan sangu berikutnya masuk dari pola lama, dan memberi tahu kalau terlambat.
- **Foto struk.** Lampirkan foto ke pengeluaran (tombol Foto di riwayat). Disimpan di HP, ikut backup.
- **Panduan awal** 3 langkah untuk pengguna baru.
- **UI:** sembunyikan angka (ikon mata di header), geser riwayat (kiri hapus, kanan ubah), tahan tombol
  + untuk langsung catat pengeluaran, dialog naik dari bawah.

## Struktur
- `www/index.html` — kerangka halaman
- `www/style.css` — tampilan dasar; `www/ui.css` — tampilan sederhana (menimpa style.css)
- `www/js/core.js` — helper, ikon, penyimpanan lokal, hitungan keuangan
- `www/js/dialogs.js` — form/dialog (pengeluaran, sangu, talangan, tagihan, dst.)
- `www/js/extras.js` — batas kategori, template cepat, notifikasi lokal
- `www/js/predict.js` — pola belanja dan prediksi
- `www/js/capture.js` — urai notifikasi/SMS, usulan, mode otomatis, pemasukan usaha
- `www/js/reconcile.js` — rekonsiliasi saldo
- `www/js/recur.js` — tagihan berulang
- `www/js/backup.js` — backup / sinkron terenkripsi
- `www/js/daily.js` — streak, jadwal sangu, perkiraan goal, bisa beli ini, widget dan ringkasan malam
- `www/js/tools.js` — bagi tagihan, laporan bulanan, foto struk, panduan awal
- `www/js/lock.js` — kunci aplikasi
- `www/js/mutasi.js` — impor mutasi CSV
- `www/js/ui2.js` — sembunyikan angka, geser, tahan tombol +
- `www/js/views.js` — tampilan tab, grafik, ekspor/impor, `init()`
- `native/android/*.java` — kode native: pembaca notifikasi/SMS, plugin Capacitor (notifikasi, folder
  backup, widget + ringkasan malam, kunci layar), widget, receiver ringkasan malam
- `native/res/` — resource widget (layout, latar, definisi provider)
- `scripts/native-notif.js` — memasang kode native, resource, receiver, dan izin ke folder `android/`
- `scripts/android-version.js` — versionCode naik otomatis tiap build
- `scripts/signing.js` — memasang kunci tanda tangan tetap (`debug.keystore.b64`)

## Update tanpa uninstall
Android hanya mau menimpa app kalau (1) tanda tangannya sama dan (2) `versionCode` lebih besar.
- `scripts/signing.js` memasang `debug.keystore.b64` sebagai kunci debug, jadi tanda tangan selalu sama.
- `scripts/android-version.js` mengisi `versionCode` = menit sejak 1970, selalu naik.
Keduanya dijalankan otomatis oleh `npm run sync`. Data (localStorage) ikut terbawa saat update.
`debug.keystore.b64` adalah kunci debug untuk pemakaian pribadi. Jangan dipakai untuk Play Store.

## Build lokal (Android Studio + JDK 21)
```bash
npm install
npx cap add android
npm run assets      # ikon + splash (opsional, butuh folder assets/)
npm run sync        # pasang kode native, resource, kunci tanda tangan, versionCode
npm run open        # buka Android Studio → Run
# atau APK debug: npm run apk  → android/app/build/outputs/apk/debug/app-debug.apk
```

## Build otomatis via GitHub Actions
Jalankan workflow **Build Android APK**. APK ada di Artifacts.

## Izin
- Notifikasi: **Lainnya → Catat Otomatis → Beri Izin**, lalu aktifkan SanguTracker.
- SMS: tombol **Beri Izin** di bagian SMS bank.
- Folder backup: pemilih folder Android muncul saat menekan **Pilih** di Backup & Sinkron.
- Ringkasan malam: Android 13+ meminta izin notifikasi saat kamu mengaktifkannya.
- Kalau tombol izin abu-abu (APK dipasang manual, Android 13+): **Info Aplikasi → ⋮ → Izinkan
  setelan terbatas**, lalu ulangi.

## Batasan
- Backup otomatis dan ringkasan harian di widget diperbarui saat app dibuka atau mencatat. Android tidak
  mengizinkan app berjalan sendiri di latar belakang tanpa izin khusus. Ringkasan malam dijadwalkan
  lewat AlarmManager (tidak tepat ke detik, bisa bergeser beberapa menit).
- Lupa kata sandi backup = backup tidak bisa dibuka. Lupa PIN tanpa kunci layar HP = hanya bisa
  menghapus data app lalu memulihkan dari backup.
- Sinkron dua HP memakai aturan "yang paling baru menang" per catatan.
- Rekonsiliasi hanya bekerja untuk app yang memuat "Sisa saldo" di notifikasinya.
- Pengingat harian lama (**Pengingat**) dan ringkasan malam bisa sama-sama menyala. Matikan salah satunya
  kalau terasa dobel.
- Foto struk memakai pemilih file sistem (kamera atau galeri sesuai HP).
- Script Chart.js dimuat dari CDN, jadi grafik butuh internet.
