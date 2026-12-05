# SanguTracker — Android (Capacitor)

Web app `www/index.html` dibungkus jadi aplikasi Android. Tanpa login: semua data tersimpan
otomatis di perangkat (localStorage), terpisah di tiap HP. Ekspor/impor memakai Filesystem + Share.
Pengingat memakai `@capacitor/local-notifications`.

## Fitur baru (v1.2)
- **Catat dari notifikasi bank / e-wallet.** Android membaca notifikasi yang memuat "Rp" dari app
  terdaftar, lalu app mengusulkan transaksi (jumlah, toko, kategori, wadah). Ketuk **Catat** untuk
  simpan, **Ubah** untuk koreksi, ✕ untuk abaikan. Kategori belajar dari pilihanmu per toko.
  Aktifkan di **Lainnya → Catat dari Notifikasi**. Semua diproses di HP, tidak ada data dikirim.
- **Prediksi.** Dari pola belanja 8 minggu: kapan uang operasional habis, sisa akhir minggu,
  proyeksi belanja bulan ini, kategori yang diprediksi lewat batas. Tampil di Beranda (satu kalimat)
  dan tab **Analisa**. Butuh minimal 3 hari data; makin banyak data makin akurat.
- **UI lebih simpel.** Beranda = satu angka besar (pagu hari ini). Tombol **+** untuk tambah
  Keluar / Masuk / Tukar / Talangan. Menu Talangan, Paylater, Template, dll pindah ke **Lainnya**.
  Tab: Beranda · Minggu · Tabungan · Analisa · Lainnya.

## Struktur
- `www/index.html` — kerangka halaman
- `www/style.css` — tampilan dasar
- `www/ui.css` — tampilan sederhana (menimpa style.css)
- `www/js/core.js` — helper, ikon, penyimpanan lokal, hitungan keuangan
- `www/js/dialogs.js` — semua form/dialog (pengeluaran, sangu, talangan, tagihan, dst.)
- `www/js/extras.js` — batas kategori, template cepat, notifikasi lokal
- `www/js/predict.js` — pola belanja dan prediksi
- `www/js/capture.js` — urai notifikasi, usulan transaksi, pengaturan tangkap notifikasi
- `www/js/views.js` — tampilan tab, grafik, ekspor/impor, `init()`
- `native/android/*.java` — kode native (pembaca notifikasi + plugin Capacitor)
- `scripts/native-notif.js` — memasang kode native ke folder `android/` saat `npm run sync`

## Build lokal (Android Studio + JDK 21)
```bash
npm install
npx cap add android
npm run assets      # ikon + splash (opsional, butuh folder assets/)
npm run sync        # juga memasang kode native notifikasi
npm run open        # buka Android Studio → Run
# atau APK debug: npm run apk  → android/app/build/outputs/apk/debug/app-debug.apk
```

## Build otomatis via GitHub Actions
Jalankan workflow **Build Android APK**. APK ada di Artifacts.
(Langkah `google-services.json` di workflow sudah tidak dipakai; aman dibiarkan atau dihapus.)

## Izin baca notifikasi
Setelah memasang APK: **Lainnya → Catat dari Notifikasi → Beri Izin**, lalu aktifkan SanguTracker.
Kalau tombol izin abu-abu (APK dipasang manual di Android 13+): **Info Aplikasi → ⋮ → Izinkan
setelan terbatas**, lalu ulangi. Daftar app terdaftar ada di `SanguListenerService.java` dan
`CAP_APPS` di `capture.js`. Nama paket bisa beda antar versi app; kalau app tidak tertangkap, pakai
cakupan **luas** atau tambah nama paketnya di pengaturan.

## Catatan
- Data tidak ada di cloud. Pindah HP atau hapus data aplikasi = data hilang, jadi rutin pakai
  **Lainnya → Export JSON** lalu **Import JSON** di perangkat baru.
- Data lama dari versi login Google yang masih tersimpan di perangkat digabung otomatis saat pertama dibuka.
- Notifikasi dan tangkap notifikasi hanya jalan di aplikasi Android (bukan di browser). Android 13+ akan minta izin notifikasi.
- Script Chart.js dimuat dari CDN, jadi tampilan grafik butuh internet. Untuk 100% offline,
  simpan file-nya ke `www/lib/` dan ubah tag `<script>` di `index.html`.
