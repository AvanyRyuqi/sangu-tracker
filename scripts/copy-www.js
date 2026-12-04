// Pastikan folder www/ berisi index.html terbaru (sumber utama: www/index.html)
const fs = require('fs');
if (!fs.existsSync('www/index.html')) {
  console.error('www/index.html tidak ditemukan');
  process.exit(1);
}
console.log('www/index.html OK (' + fs.statSync('www/index.html').size + ' bytes)');
