# SanguTracker — Android (Capacitor)

Web app `www/index.html` dibungkus jadi aplikasi Android. Tanpa login: semua data tersimpan
otomatis di perangkat (localStorage), terpisah di tiap HP. Ekspor/impor memakai Filesystem + Share.
Pengingat memakai `@capacitor/local-notifications`.

## Struktur
- `www/index.html` — kerangka halaman
- `www/style.css` — tampilan
- `www/js/core.js` — helper, ikon, penyimpanan lokal, hitungan keuangan
- `www/js/dialogs.js` — semua form/dialog (pengeluaran, sangu, talangan, tagihan, dst.)
- `www/js/extras.js` — batas kategori, template cepat, notifikasi lokal
- `www/js/views.js` — tampilan tab, grafik, ekspor/impor, `init()`

## Build lokal (Android Studio + JDK 21)
```bash
npm install
npx cap add android
npm run assets      # ikon + splash (opsional, butuh folder assets/)
npm run sync
npm run open        # buka Android Studio → Run
# atau APK debug: npm run apk  → android/app/build/outputs/apk/debug/app-debug.apk
```

## Build otomatis via GitHub Actions
Jalankan workflow **Build Android APK**. APK ada di Artifacts.
(Langkah `google-services.json` di workflow sudah tidak dipakai; aman dibiarkan atau dihapus.)

## Catatan
- Data tidak ada di cloud. Pindah HP atau hapus data aplikasi = data hilang, jadi rutin pakai
  **Lainnya → Export JSON** lalu **Import JSON** di perangkat baru.
- Data lama dari versi login Google yang masih tersimpan di perangkat digabung otomatis saat pertama dibuka.
- Notifikasi hanya jalan di aplikasi Android (bukan di browser). Android 13+ akan minta izin notifikasi.
- Script Chart.js dimuat dari CDN, jadi tampilan grafik butuh internet. Untuk 100% offline,
  simpan file-nya ke `www/lib/` dan ubah tag `<script>` di `index.html`.
