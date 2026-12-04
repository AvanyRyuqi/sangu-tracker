# SanguTracker — Android (Capacitor)

Web app `www/index.html` dibungkus jadi aplikasi Android. Login Google memakai plugin native
(`@capacitor-firebase/authentication`), ekspor file memakai Filesystem + Share.

## 1. Setup Firebase (wajib, sekali saja)
Firebase Console → project **trekermani** → Project settings → Add app → **Android**:
- Package name: `com.sangutracker.app`
- SHA-1: dari `cd android && ./gradlew signingReport` (debug keystore), tambahkan juga SHA-1 keystore rilis nanti
- Unduh `google-services.json` → taruh di `android/app/google-services.json`
- Authentication → Sign-in method → pastikan **Google** aktif

## 2. Build lokal (Android Studio + JDK 21)
```bash
npm install
npx cap add android
# taruh google-services.json di android/app/
npm run assets      # ikon + splash
npm run sync
npm run open        # buka Android Studio → Run
# atau APK debug: npm run apk  → android/app/build/outputs/apk/debug/app-debug.apk
```

## 3. Build otomatis via GitHub Actions
Isi secret `GOOGLE_SERVICES_JSON_B64` (hasil `base64 -w0 google-services.json`), lalu jalankan
workflow **Build Android APK**. APK ada di Artifacts.

## Catatan
- Scripts Chart.js dan Firebase dimuat dari CDN, jadi peluncuran pertama butuh internet.
  Untuk 100% offline, simpan file-nya ke `www/lib/` dan ubah tag `<script>`.
- Firestore Rules tetap berlaku sama seperti versi web.
- File `index .html` dan `.github/workflows/main.yml` di repo lama hanya salinan versi lama `index.html`; tidak dipakai.
