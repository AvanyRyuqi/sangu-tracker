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
- **Impor mutasi.** Impor CSV mutasi dari app / internet banking (kolom dikenali otomatis:
  Tanggal, Keterangan, Debit/Kredit atau Jumlah dengan DB/CR). Ada pratinjau dan deteksi dobel.
  **Lainnya → Data → Impor Mutasi**.
- **Prediksi.** Dari pola belanja 8 minggu: kapan uang operasional habis, sisa akhir minggu,
  proyeksi belanja bulan ini. Butuh minimal 3 hari data.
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
- `www/js/mutasi.js` — impor mutasi CSV
- `www/js/views.js` — tampilan tab, grafik, ekspor/impor, `init()`
- `native/android/*.java` — kode native (pembaca notifikasi, pembaca SMS, plugin Capacitor)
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
**pertama** dengan kunci tetap masih perlu uninstall (Export JSON dulu). Setelah itu aman.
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
- Kalau tombol izin abu-abu (APK dipasang manual, Android 13+): **Info Aplikasi → ⋮ → Izinkan
  setelan terbatas**, lalu ulangi.
- Daftar app terdaftar ada di `SanguListenerService.java` dan `CAP_APPS` di `capture.js`. Nama paket
  bisa beda antar versi. Cara mencari nama paket: nyalakan cakupan **luas** sebentar, lalu pilih
  app yang terdeteksi (Tambah / Usaha) di pengaturan.

## Catatan
- Data tidak ada di cloud. Pindah HP atau hapus data aplikasi = data hilang, jadi rutin pakai
  **Lainnya → Export JSON** lalu **Import JSON** di perangkat baru.
- Notifikasi/SMS hanya jalan di aplikasi Android (bukan di browser). Android 13+ akan minta izin notifikasi.
- Script Chart.js dimuat dari CDN, jadi grafik butuh internet. Untuk 100% offline,
  simpan file-nya ke `www/lib/` dan ubah tag `<script>` di `index.html`.
