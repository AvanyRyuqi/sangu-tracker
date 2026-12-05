// Isi versionCode / versionName di android/app/build.gradle.
// Android hanya mau meng-update app kalau versionCode lebih besar dan tanda tangan sama.
// versionCode = menit sejak 1970, jadi selalu naik tiap build (tanpa perlu diurus manual).
const fs = require('fs');
const gradle = 'android/app/build.gradle';
if (!fs.existsSync(gradle)) {
  console.log('android-version: build.gradle belum ada, dilewati.');
  process.exit(0);
}
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const code = Math.floor(Date.now() / 60000);
let g = fs.readFileSync(gradle, 'utf8');
const before = g;
g = g.replace(/versionCode\s+\d+/, 'versionCode ' + code).replace(/versionName\s+"[^"]*"/, 'versionName "' + pkg.version + '"');
if (g === before) {
  console.warn('android-version: versionCode/versionName tidak ditemukan di build.gradle (format berubah?).');
} else {
  fs.writeFileSync(gradle, g);
  console.log('android-version: versionCode=' + code + ' versionName=' + pkg.version);
}
