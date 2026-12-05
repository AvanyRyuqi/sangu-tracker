// Pakai kunci tanda tangan tetap (debug.keystore.b64) supaya APK baru bisa menimpa
// APK lama tanpa uninstall. Android menolak update kalau tanda tangannya beda,
// dan tanpa ini tiap build di GitHub Actions membuat kunci acak baru.
// Di CI (GitHub Actions) selalu dipasang. Di komputer sendiri tidak menimpa
// kunci debug yang sudah ada.
const fs = require('fs');
const os = require('os');
const path = require('path');

const src = 'debug.keystore.b64';
if (!fs.existsSync(src)) {
  console.log('signing: ' + src + ' tidak ada, dilewati.');
  process.exit(0);
}
const dir = path.join(os.homedir(), '.android');
const dst = path.join(dir, 'debug.keystore');
if (fs.existsSync(dst) && !process.env.CI) {
  console.log('signing: ' + dst + ' sudah ada, tidak ditimpa (bukan CI).');
  process.exit(0);
}
fs.mkdirSync(dir, { recursive: true });
const bin = Buffer.from(fs.readFileSync(src, 'utf8').replace(/\s+/g, ''), 'base64');
if (bin.length < 500) {
  console.error('signing: isi ' + src + ' tidak valid.');
  process.exit(1);
}
fs.writeFileSync(dst, bin);
console.log('signing: kunci tetap dipasang di ' + dst + ' (' + bin.length + ' byte)');
